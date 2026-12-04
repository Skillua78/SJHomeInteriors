/**
 * /api/products
 *   GET     public   paginated summaries: ?category=&subcategory=&color=a,b&q=&sort=&stock=&limit=&offset=
 *                    (the first page also lists the colours on offer for those filters)
 *   POST    admin    create            (?action=restore&id= undoes a delete)
 *   PUT     admin    replace a product, or { id, stockOnly, stock },
 *                    or { id, colorStockOnly, colorStock: { colour: count | null } }
 *   DELETE  admin    soft delete ?id=
 */
import { HttpError, json, readJson, cleanText, intParam } from '../../server/http.js';
import { requireAdmin, isAdmin } from '../../server/auth.js';
import { loadSettings, assemblyFeePence } from '../../server/settings.js';
import {
    exportProducts,
    listProducts,
    migrateLegacyProducts,
    validateProduct,
    saveProduct,
    softDeleteProduct,
    restoreProduct,
    slugId,
} from '../../server/products.js';
import { cleanStockNumber, cleanColorStock } from '../../shared/stock.js';

// Product payloads may carry up to 10 freshly uploaded (client-compressed) photos.
const MAX_PRODUCT_BODY = 16 * 1024 * 1024;

export async function onRequestGet({ request, env }) {
    const q = new URL(request.url).searchParams;

    // Admin export: every product in full, ready to edit and import again.
    if (q.get('export') === '1') {
        await requireAdmin(request, env);
        await migrateLegacyProducts(env, 50);
        const settings = await loadSettings(env);
        const products = await exportProducts(env, assemblyFeePence(settings));
        return json({ products }, 200, { 'Cache-Control': 'private, no-store' });
    }

    await migrateLegacyProducts(env);
    const settings = await loadSettings(env);
    // The admin inventory asks for hidden products too; that answer must never be cached.
    const admin = q.get('includeHidden') === '1' && (await isAdmin(request, env));

    const result = await listProducts(
        env,
        {
            category: cleanText(q.get('category'), 60),
            subcategory: cleanText(q.get('subcategory'), 60),
            // ?color=Grey,Navy (any of them)
            colors: String(q.get('color') || '')
                .split(',')
                .map((c) => cleanText(c, 60))
                .filter(Boolean),
            q: cleanText(q.get('q'), 80),
            sort: cleanText(q.get('sort'), 12),
            stock: cleanText(q.get('stock'), 16),
            limit: intParam(q.get('limit'), 24, 1, 60),
            offset: intParam(q.get('offset'), 0, 0, 100000),
            includeHidden: admin,
            visibility: cleanText(q.get('visibility'), 10),
        },
        assemblyFeePence(settings)
    );
    return json(result, 200, {
        'Cache-Control': admin ? 'private, no-store' : 'public, max-age=20',
    });
}

const IMPORT_ID = /^[a-z0-9][a-z0-9-]{2,99}$/;

/**
 * A new product keeps the id from an import file when it is a plain slug that has never
 * been used (deleted products included), so running the same import again updates the
 * products it already added instead of creating copies. Otherwise a fresh id is made.
 */
async function newProductId(env, requested, name) {
    const wanted = typeof requested === 'string' ? requested.trim().toLowerCase() : '';
    if (IMPORT_ID.test(wanted)) {
        const taken = await env.DB.prepare('SELECT 1 FROM products WHERE id = ?').bind(wanted).first();
        if (!taken) return wanted;
    }
    return slugId(name);
}

export async function onRequestPost({ request, env }) {
    await requireAdmin(request, env);
    const url = new URL(request.url);

    if (url.searchParams.get('action') === 'restore') {
        const id = cleanText(url.searchParams.get('id'), 100);
        if (!(await restoreProduct(env, id))) throw new HttpError(404, 'Nothing to restore.');
        return json({ success: true, id });
    }

    const body = await readJson(request, MAX_PRODUCT_BODY);
    const product = validateProduct(body);
    const id = await newProductId(env, body.id, product.name);
    await saveProduct(env, id, product, { create: true });
    return json({ success: true, id }, 201);
}

const BULK_FIELDS = new Map([
    ['hidden', 'is_hidden'],
    ['starred', 'is_starred'],
    ['delivery', 'delivery'],
]);
const MAX_BULK = 1000;
const CHUNK = 90; // D1 allows 100 bound values per statement

/**
 * Hide/show, star/unstar or set the delivery time of many products in one request.
 * body: { bulk: 'hidden' | 'starred', ids: string[], value: boolean }
 *    or { bulk: 'delivery', ids: string[], value: string }
 * Showing skips products whose price still needs checking (same rule as one at a time).
 * Returns the products changed with their previous value, so the admin can undo.
 */
async function bulkUpdate(env, body) {
    const field = BULK_FIELDS.get(body.bulk);
    if (!field) throw new HttpError(400, 'Unknown bulk change.');
    const ids = [...new Set((Array.isArray(body.ids) ? body.ids : []).map((x) => cleanText(x, 100)).filter(Boolean))];
    if (ids.length === 0) throw new HttpError(400, 'No products selected.');
    if (ids.length > MAX_BULK) throw new HttpError(400, `Select at most ${MAX_BULK} products at a time.`);
    const isText = field === 'delivery';
    const value = isText ? cleanText(body.value, 60) : body.value ? 1 : 0;
    const currentOf = (row) => (isText ? row.delivery || '' : row[field] ? 1 : 0);

    const rows = [];
    for (let i = 0; i < ids.length; i += CHUNK) {
        const part = ids.slice(i, i + CHUNK);
        // eslint-disable-next-line no-await-in-loop
        const { results } = await env.DB.prepare(
            `SELECT id, name, price, is_hidden, is_starred, delivery,
                    json_extract(variations_json, '$.priceNeedsReview') AS review
             FROM products WHERE deleted_at IS NULL AND id IN (${part.map(() => '?').join(',')})`
        )
            .bind(...part)
            .all();
        rows.push(...results);
    }

    const skipped = [];
    const changed = [];
    for (const row of rows) {
        if (currentOf(row) === value) continue;
        if (field === 'is_hidden' && !value && (row.review || !(Number(row.price) > 0))) {
            skipped.push(row.name);
            continue;
        }
        changed.push({ id: row.id, previous: isText ? currentOf(row) : Boolean(row[field]) });
    }

    const touch = field !== 'is_starred' ? ', updated_at = CURRENT_TIMESTAMP' : '';
    const statements = [];
    for (let i = 0; i < changed.length; i += CHUNK) {
        const part = changed.slice(i, i + CHUNK).map((c) => c.id);
        statements.push(
            env.DB.prepare(`UPDATE products SET ${field} = ?${touch} WHERE id IN (${part.map(() => '?').join(',')})`).bind(
                value,
                ...part
            )
        );
    }
    if (statements.length) await env.DB.batch(statements);

    return json({ success: true, changed, skipped, unchanged: ids.length - changed.length - skipped.length });
}

export async function onRequestPut({ request, env }) {
    await requireAdmin(request, env);
    const body = await readJson(request, MAX_PRODUCT_BODY);
    if (body.bulk) return bulkUpdate(env, body);
    const id = cleanText(body.id, 100);
    if (!id) throw new HttpError(400, 'Product ID required.');

    const exists = await env.DB.prepare('SELECT 1 FROM products WHERE id = ? AND deleted_at IS NULL')
        .bind(id)
        .first();
    if (!exists) throw new HttpError(404, 'Product not found.');

    if (body.hiddenOnly) {
        const hidden = body.hidden ? 1 : 0;
        if (!hidden) {
            const row = await env.DB.prepare(
                `SELECT price, json_extract(variations_json, '$.priceNeedsReview') AS review
                 FROM products WHERE id = ?`
            )
                .bind(id)
                .first();
            if (row?.review || !(Number(row?.price) > 0)) {
                throw new HttpError(
                    400,
                    'Check and confirm this product’s price in the editor before showing it on the website.'
                );
            }
        }
        await env.DB.prepare('UPDATE products SET is_hidden = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .bind(hidden, id)
            .run();
        return json({ success: true, id, hidden: Boolean(hidden) });
    }

    if (body.starOnly) {
        const starred = body.starred ? 1 : 0;
        await env.DB.prepare('UPDATE products SET is_starred = ? WHERE id = ?').bind(starred, id).run();
        return json({ success: true, id, starred: Boolean(starred) });
    }

    if (body.stockOnly) {
        let stock = null;
        if (body.stock !== null && body.stock !== undefined && body.stock !== '') {
            const n = parseInt(body.stock, 10);
            if (Number.isNaN(n) || n < 0) throw new HttpError(400, 'Stock must be zero or more.');
            stock = Math.min(1_000_000, n);
        }
        await env.DB.prepare('UPDATE products SET stock = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .bind(stock, id)
            .run();
        return json({ success: true, id, stock });
    }

    // { id, colorStockOnly: true, colorStock: { colour: count | null } }
    // Sets or clears (null / '') the count for each colour named; other colours are left alone.
    if (body.colorStockOnly) {
        const row = await env.DB.prepare(
            'SELECT colors_json, color_stock_json FROM products WHERE id = ? AND deleted_at IS NULL'
        )
            .bind(id)
            .first();
        if (!row) throw new HttpError(404, 'Product not found.');
        const colours = parseJsonSafe(row.colors_json, []);
        const current = cleanColorStock(parseJsonSafe(row.color_stock_json, {}), colours);
        const changes = body.colorStock && typeof body.colorStock === 'object' ? body.colorStock : {};
        for (const [colour, value] of Object.entries(changes)) {
            if (!colours.includes(colour)) {
                throw new HttpError(400, `"${cleanText(colour, 60)}" is not one of this product's colours.`);
            }
            const n = cleanStockNumber(value);
            if (n === null) delete current[colour];
            else current[colour] = n;
        }
        await env.DB.prepare(
            'UPDATE products SET color_stock_json = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
        )
            .bind(JSON.stringify(current), id)
            .run();
        return json({ success: true, id, colorStock: current });
    }

    await saveProduct(env, id, validateProduct(body), { create: false });
    return json({ success: true, id });
}

export async function onRequestDelete({ request, env }) {
    await requireAdmin(request, env);
    const id = cleanText(new URL(request.url).searchParams.get('id'), 100);
    if (!id) throw new HttpError(400, 'Missing id query parameter.');
    await softDeleteProduct(env, id);
    return json({ success: true, deleted: id });
}

function parseJsonSafe(text, fallback) {
    try {
        const value = text ? JSON.parse(text) : fallback;
        return value ?? fallback;
    } catch {
        return fallback;
    }
}
