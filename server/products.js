/**
 * Product data layer.
 *
 * Storage model
 *   products          one narrow row per product (no image bytes, no option lists)
 *   product_options   one row per priced option  (fabric / size / mattress / lift)
 *   media             uploaded photos, served from /api/img/<id>
 *
 * The storefront list only reads the summary columns it renders, a page at a
 * time, so cost is flat no matter how many SKUs exist. Full detail (gallery,
 * options, dimensions) is loaded per product when it is opened.
 */
import { HttpError, cleanText } from './http.js';
import { planImages, orphanOwnerMedia, reviveOwnerMedia } from './media.js';
import { OPTION_GROUPS, isFacingChoice, toPence, fromPence, resolveAssemblyFeePence } from '../shared/pricing.js';
import { cleanStockNumber, cleanColorStock } from '../shared/stock.js';
import { isFinishLabel } from '../shared/colours.js';

const SUMMARY_COLUMNS = `id, name, price, previous_price, substr(description, 1, 240) AS description,
    category, subcategory, badge, stock, is_popular, is_trending, delivery, colors_json,
    image, image_count, fabric_count, size_count, option_count, dim_summary, delivery_fee_pence,
    is_hidden, color_images_json, color_stock_json, is_starred, admin_ref,
    json_extract(variations_json, '$.priceNeedsReview') AS price_needs_review,
    (SELECT AVG(rating) FROM reviews WHERE reviews.product_id = products.id AND reviews.verified = 1) AS rating_avg,
    (SELECT COUNT(*) FROM reviews WHERE reviews.product_id = products.id AND reviews.verified = 1) AS rating_count`;

// Customers only ever see products that are live and not hidden.
const PUBLIC_FILTER = 'deleted_at IS NULL AND is_hidden = 0';

const DISCOUNT = 'CASE WHEN previous_price > price AND previous_price > 0 THEN (previous_price - price) * 1.0 / previous_price ELSE 0 END';

const SORTS = {
    // Recommended (the shop's default): sold-out products last, then products with the most
    // going for them (on sale, popular, trending, a badge), biggest saving and most reviews first.
    recommended: `CASE WHEN stock = 0 THEN 1 ELSE 0 END,
        (is_popular + is_trending + CASE WHEN previous_price > price THEN 1 ELSE 0 END
           + CASE WHEN badge != '' THEN 1 ELSE 0 END) DESC,
        ${DISCOUNT} DESC, rating_count DESC, created_at DESC, id`,
    featured: 'created_at DESC, id', // newest first
    low: 'price ASC, id',
    high: 'price DESC, id',
    discount: `${DISCOUNT} DESC, price ASC, id`,
    rating: 'rating_avg IS NULL, rating_avg DESC, rating_count DESC, created_at DESC, id',
    name: 'name COLLATE NOCASE ASC, id',
};
// Best sellers: units sold in the last 12 months, then the Recommended order.
SORTS.bestsellers = `COALESCE(sales.sold, 0) DESC, ${SORTS.recommended}`;

/** Units sold per product (paid and pay-later orders that were not cancelled), joined for Best sellers. */
const SALES_JOIN = `LEFT JOIN (
    SELECT json_extract(li.value, '$.id') AS pid, SUM(CAST(json_extract(li.value, '$.qty') AS INTEGER)) AS sold
    FROM orders AS o, json_each(o.items_json) AS li
    WHERE o.status != 'CANCELLED' AND o.payment_status IN ('paid', 'unpaid')
      AND o.created_at >= datetime('now', '-365 days')
    GROUP BY pid
  ) AS sales ON sales.pid = products.id`;

function parseJson(text, fallback) {
    try {
        const value = text ? JSON.parse(text) : fallback;
        return value ?? fallback;
    } catch {
        return fallback;
    }
}

function displayImage(url) {
    // Legacy rows that have not been migrated yet still hold inline data; never ship those in a list.
    return typeof url === 'string' && !url.startsWith('data:') ? url : '';
}

/** @param admin include admin-only fields (star, reference); never for customers. */
export function mapSummary(row, defaultFeePence, { admin = false } = {}) {
    const summary = {
        id: row.id,
        name: row.name,
        price: Number(row.price),
        previousPrice: row.previous_price === null ? null : Number(row.previous_price),
        description: row.description || '',
        category: row.category,
        subcategory: row.subcategory || '',
        badge: row.badge || '',
        stock: row.stock === null ? null : Number(row.stock),
        colorStock: cleanColorStock(parseJson(row.color_stock_json, {})),
        isPopular: Boolean(row.is_popular),
        isTrending: Boolean(row.is_trending),
        delivery: row.delivery || '',
        colors: parseJson(row.colors_json, []),
        image: displayImage(row.image),
        imageCount: Number(row.image_count) || 0,
        fabricCount: Number(row.fabric_count) || 0,
        sizeCount: Number(row.size_count) || 0,
        hasOptions: Number(row.option_count) > 0,
        dimSummary: row.dim_summary || '',
        assemblyFee: fromPence(resolveAssemblyFeePence(row.delivery_fee_pence, defaultFeePence)),
        colorImages: parseJson(row.color_images_json, {}),
        isHidden: Boolean(row.is_hidden),
        // Set when the price was estimated (e.g. by the AI import) and still needs checking.
        priceNeedsReview: Boolean(row.price_needs_review),
        rating: row.rating_count
            ? { average: Math.round(Number(row.rating_avg) * 10) / 10, count: Number(row.rating_count) }
            : null,
    };
    if (admin) {
        summary.starred = Boolean(row.is_starred);
        summary.adminRef = row.admin_ref || '';
    }
    return summary;
}

/* ---------- reads ---------- */

/**
 * Paginated, filtered listing.
 * params: { category, subcategory, q, sort, stock, limit, offset,
 *           includeHidden (admins only), visibility: 'visible' | 'hidden' (admins only) }
 */
export async function listProducts(env, params, defaultFeePence) {
    const where = [params.includeHidden ? 'deleted_at IS NULL' : PUBLIC_FILTER];
    if (params.includeHidden && params.visibility === 'hidden') where.push('is_hidden = 1');
    if (params.includeHidden && params.visibility === 'visible') where.push('is_hidden = 0');
    const binds = [];

    if (params.category === 'Popular') where.push('is_popular = 1');
    else if (params.category === 'Trending') where.push('is_trending = 1');
    else if (params.category && params.category !== 'All') {
        where.push('category = ?');
        binds.push(params.category);
    }

    if (params.subcategory && params.subcategory !== 'All') {
        where.push('subcategory = ?');
        binds.push(params.subcategory);
    }

    if (params.stock === 'hidden') where.push('stock IS NULL');
    else if (params.stock === 'in_stock') where.push('stock > 0');
    else if (params.stock === 'out_of_stock') where.push('stock = 0');
    // Some colours sold out (but the product itself is not at 0).
    else if (params.stock === 'colour_sold_out') {
        where.push(
            "(stock IS NULL OR stock > 0) AND EXISTS (SELECT 1 FROM json_each(products.color_stock_json) WHERE json_each.value = 0)"
        );
    }

    // Which numbered parameter holds the search pattern, so "best match" ordering can reuse it.
    let searchParam = 0;
    if (params.q) {
        searchParam = binds.length + 1;
        const like = `%${params.q.replace(/[\\%_]/g, '\\$&')}%`;
        where.push(
            `(name LIKE ?1 ESCAPE '\\' OR category LIKE ?1 ESCAPE '\\' OR subcategory LIKE ?1 ESCAPE '\\'
              OR id LIKE ?1 ESCAPE '\\' OR description LIKE ?1 ESCAPE '\\'${
                  params.includeHidden ? " OR admin_ref LIKE ?1 ESCAPE '\\'" : ''
              })`.replaceAll(
                '?1',
                `?${binds.length + 1}`
            )
        );
        binds.push(like);
    }

    // Colour facets cover everything the other filters allow, so choosing a colour never
    // hides the other colours on offer.
    const baseWhereSql = where.join(' AND ');
    const baseBinds = [...binds];

    // One or more colours: a product matches if it comes in any of them (and that colour is not sold out).
    const colours = (Array.isArray(params.colors) ? params.colors : params.color ? [params.color] : [])
        .map((c) => String(c || '').trim())
        .filter(Boolean)
        .slice(0, MAX_COLOUR_FILTERS);
    if (colours.length) {
        const slots = colours.map((_, i) => `lower(?${binds.length + 1 + i})`).join(', ');
        where.push(`EXISTS (SELECT 1 FROM json_each(products.colors_json) AS c
                     WHERE c.type = 'text' AND lower(trim(c.value)) IN (${slots}) AND ${NOT_SOLD_OUT_COLOUR})`);
        binds.push(...colours);
    }

    // "Best match" for a search: names starting with it, then names containing it,
    // then category matches, then the rest (description / code), newest first within each.
    const relevance =
        params.sort === 'relevance' && searchParam
            ? `CASE WHEN name LIKE substr(?${searchParam}, 2) ESCAPE '\\' THEN 0
                    WHEN name LIKE ?${searchParam} ESCAPE '\\' THEN 1
                    WHEN category LIKE ?${searchParam} ESCAPE '\\' OR subcategory LIKE ?${searchParam} ESCAPE '\\' THEN 2
                    ELSE 3 END, ${SORTS.featured}`
            : '';

    // Admins see their starred products first.
    const order = `${params.includeHidden ? 'is_starred DESC, ' : ''}${relevance || SORTS[params.sort] || SORTS.featured}`;
    const whereSql = where.join(' AND ');
    const limit = params.limit;
    const offset = params.offset;

    const statements = [
        env.DB.prepare(
            `SELECT ${SUMMARY_COLUMNS} FROM products ${order.includes('sales.sold') ? SALES_JOIN : ''}
             WHERE ${whereSql} ORDER BY ${order} LIMIT ? OFFSET ?`
        ).bind(...binds, limit + 1, offset),
    ];
    // The total is only needed for the first page.
    if (offset === 0) {
        statements.push(
            env.DB.prepare(`SELECT COUNT(*) AS n FROM products WHERE ${whereSql}`).bind(...binds),
            // json_each has its own "id" column, so the product filter runs in a subquery first.
            env.DB.prepare(
                `SELECT MIN(trim(c.value)) AS name, COUNT(DISTINCT p.pid) AS n
                 FROM (SELECT id AS pid, colors_json, color_stock_json FROM products WHERE ${baseWhereSql}) AS p,
                      json_each(p.colors_json) AS c
                 WHERE c.type = 'text' AND trim(c.value) != ''
                   AND NOT EXISTS (SELECT 1 FROM json_each(p.color_stock_json) AS cs
                                   WHERE cs.key = c.value AND cs.value = 0)
                 GROUP BY lower(trim(c.value))`
            ).bind(...baseBinds)
        );
    }

    const [page, count, colourRows] = await env.DB.batch(statements);
    const rows = page.results || [];
    const hasMore = rows.length > limit;

    return {
        items: rows.slice(0, limit).map((r) => mapSummary(r, defaultFeePence, { admin: Boolean(params.includeHidden) })),
        nextOffset: hasMore ? offset + limit : null,
        total: count ? Number(count.results?.[0]?.n) || 0 : undefined,
        colours: colourRows ? colourFacets(colourRows.results || []) : undefined,
    };
}

export const MAX_COLOUR_FILTERS = 12;

/** A colour of the product that is not marked sold out (used inside json_each AS c). */
const NOT_SOLD_OUT_COLOUR = `NOT EXISTS (SELECT 1 FROM json_each(products.color_stock_json) AS cs
                               WHERE cs.key = c.value AND cs.value = 0)`;

/** Real colours only (no "Chrome Legs" or "High Gloss"), most common first. */
export function colourFacets(rows) {
    return rows
        .map((r) => ({ name: String(r.name || '').trim(), count: Number(r.n) || 0 }))
        .filter((c) => c.name && c.count > 0 && !isFinishLabel(c.name))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** Category / subcategory counts for navigation (one grouped index scan). */
export async function loadFacets(env) {
    const [groups, covers, discount] = await env.DB.batch([
        env.DB.prepare(
            `SELECT category, subcategory, COUNT(*) AS n,
                    SUM(is_popular) AS popular, SUM(is_trending) AS trending
             FROM products WHERE ${PUBLIC_FILTER}
             GROUP BY category, subcategory`
        ),
        env.DB.prepare(
            `SELECT category, image, MAX(created_at) AS newest
             FROM products
             WHERE ${PUBLIC_FILTER} AND image != '' AND substr(image, 1, 5) != 'data:'
             GROUP BY category`
        ),
        // Biggest genuine "Was" price reduction, so the promotion banner never claims more.
        env.DB.prepare(
            `SELECT MAX(CAST((previous_price - price) * 100.0 / previous_price AS INTEGER)) AS max_off
             FROM products WHERE ${PUBLIC_FILTER} AND previous_price > price AND price > 0`
        ),
    ]);

    const coverByCategory = new Map((covers.results || []).map((r) => [r.category, r.image]));
    const byCategory = new Map();
    let total = 0;
    let popular = 0;
    let trending = 0;

    for (const row of groups.results || []) {
        const name = (row.category || '').trim();
        if (!name) continue;
        const entry = byCategory.get(name) || {
            name,
            count: 0,
            image: coverByCategory.get(row.category) || '',
            subcategories: [],
        };
        entry.count += Number(row.n);
        if (row.subcategory) entry.subcategories.push({ name: row.subcategory, count: Number(row.n) });
        byCategory.set(name, entry);
        total += Number(row.n);
        popular += Number(row.popular) || 0;
        trending += Number(row.trending) || 0;
    }

    const maxDiscountPercent = Number(discount.results?.[0]?.max_off) || 0;
    return { total, popular, trending, maxDiscountPercent, categories: [...byCategory.values()] };
}

export async function loadOptions(env, productIds) {
    if (productIds.length === 0) return new Map();
    const { results } = await env.DB.prepare(
        `SELECT product_id, grp, name, price_delta_pence FROM product_options
         WHERE product_id IN (${productIds.map(() => '?').join(',')})
         ORDER BY product_id, grp, position`
    )
        .bind(...productIds)
        .all();

    const map = new Map();
    for (const row of results || []) {
        const list = map.get(row.product_id) || [];
        list.push({ grp: row.grp, name: row.name, deltaPence: Number(row.price_delta_pence) });
        map.set(row.product_id, list);
    }
    return map;
}

/** Full product for the detail modal / admin editor. */
export async function getProduct(env, id, defaultFeePence, { includeHidden = false } = {}) {
    const [productRes, optionRes] = await env.DB.batch([
        env.DB.prepare(
            `SELECT * FROM products WHERE id = ? AND ${includeHidden ? 'deleted_at IS NULL' : PUBLIC_FILTER}`
        ).bind(id),
        env.DB.prepare(
            'SELECT grp, name, price_delta_pence FROM product_options WHERE product_id = ? ORDER BY grp, position'
        ).bind(id),
    ]);
    const row = productRes.results?.[0];
    if (!row) return null;
    return buildFullProduct(row, optionRes.results || [], defaultFeePence, { admin: includeHidden });
}

/** Every live product (hidden ones included) in full, for the admin JSON export. */
export async function exportProducts(env, defaultFeePence, { limit = 2000 } = {}) {
    const [productRes, optionRes] = await env.DB.batch([
        env.DB.prepare(
            'SELECT * FROM products WHERE deleted_at IS NULL ORDER BY category, name LIMIT ?'
        ).bind(limit),
        env.DB.prepare(
            `SELECT product_id, grp, name, price_delta_pence FROM product_options
             WHERE product_id IN (SELECT id FROM products WHERE deleted_at IS NULL)
             ORDER BY product_id, grp, position`
        ),
    ]);
    const optionsById = new Map();
    for (const opt of optionRes.results || []) {
        const rows = optionsById.get(opt.product_id) || [];
        rows.push(opt);
        optionsById.set(opt.product_id, rows);
    }
    return (productRes.results || []).map((row) =>
        buildFullProduct(row, optionsById.get(row.id) || [], defaultFeePence, { admin: true })
    );
}

function buildFullProduct(row, optionRows, defaultFeePence, { admin = false } = {}) {
    const extras = parseJson(row.variations_json, {});
    const variations = {
        fabrics: [],
        sizes: [],
        mattresses: [],
        liftOptions: [],
        priceDeltas: { fabrics: {}, sizes: {}, mattresses: {}, liftOptions: {} },
        structuredDimensions: extras.structuredDimensions || undefined,
    };
    if (extras.assemblyText !== undefined) variations.assemblyText = extras.assemblyText;

    for (const opt of optionRows) {
        const group = OPTION_GROUPS.find((g) => g.key === opt.grp);
        if (!group) continue;
        variations[group.field].push(opt.name);
        if (opt.price_delta_pence) {
            variations.priceDeltas[group.field][opt.name] = fromPence(opt.price_delta_pence);
        }
    }

    const rawImages = parseJson(row.images_json, []);
    const rawColours = Array.isArray(extras.photoColors) ? extras.photoColors : [];
    const images = [];
    const photoColors = [];
    rawImages.forEach((url, i) => {
        const shown = displayImage(url);
        if (!shown) return;
        images.push(shown);
        photoColors.push(typeof rawColours[i] === 'string' ? rawColours[i] : '');
    });
    variations.photoColors = photoColors;
    const summary = mapSummary(
        { ...row, description: row.description, price_needs_review: extras.priceNeedsReview },
        defaultFeePence,
        { admin }
    );

    return {
        ...summary,
        description: row.description || '',
        images: images.length ? images : summary.image ? [summary.image] : [],
        dimensions: parseJson(row.dimensions_json, []),
        features: parseJson(row.features_json, []),
        assemblyFeeOverride:
            row.delivery_fee_pence === null ? null : fromPence(row.delivery_fee_pence),
        variations,
    };
}

/* ---------- validation ---------- */

function optionalStock(raw) {
    return cleanStockNumber(raw);
}

function optionalMoney(raw, max = 1_000_000) {
    if (raw === null || raw === undefined || raw === '') return null;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 100) / 100 : null;
}

function stringArray(value, maxItems, maxLen) {
    if (!Array.isArray(value)) return [];
    const out = [];
    for (const item of value) {
        const clean = cleanText(item, maxLen);
        if (clean && !out.includes(clean)) out.push(clean);
        if (out.length >= maxItems) break;
    }
    return out;
}

function cleanDimension(raw) {
    const d = raw && typeof raw === 'object' ? raw : {};
    return {
        length: cleanText(d.length, 60),
        width: cleanText(d.width, 60),
        depth: cleanText(d.depth, 60),
        height: cleanText(d.height, 60),
        custom: cleanText(d.custom, 200),
    };
}

export function slugId(name) {
    const slug = String(name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60);
    const suffix = Math.floor(Math.random() * 46656)
        .toString(36)
        .padStart(3, '0');
    return `${slug || 'item'}-${suffix}`;
}

/** Validate an admin product payload into storable values. Throws HttpError(400). */
export function validateProduct(body) {
    const name = cleanText(body.name, 120);
    const price = Number(body.price);
    if (!name) throw new HttpError(400, 'A product title is required.');
    if (!Number.isFinite(price) || price < 0 || price > 1_000_000) {
        throw new HttpError(400, 'A valid base price is required.');
    }
    const category = cleanText(body.category, 60);
    if (!category) throw new HttpError(400, 'A category is required.');

    const v = body.variations && typeof body.variations === 'object' ? body.variations : {};
    const deltas = v.priceDeltas && typeof v.priceDeltas === 'object' ? v.priceDeltas : {};

    const options = [];
    for (const group of OPTION_GROUPS) {
        const groupDeltas =
            deltas[group.field] && typeof deltas[group.field] === 'object' ? deltas[group.field] : {};
        stringArray(v[group.field], 60, 80).forEach((optionName, position) => {
            const delta = Number(groupDeltas[optionName]);
            options.push({
                grp: group.key,
                name: optionName,
                deltaPence:
                    Number.isFinite(delta) && Math.abs(delta) <= 100_000 ? toPence(delta) : 0,
                position,
            });
        });
    }

    const rawDims = v.structuredDimensions && typeof v.structuredDimensions === 'object'
        ? v.structuredDimensions
        : {};
    const sizeNames = options.filter((o) => o.grp === 'size').map((o) => o.name);
    const bySize = {};
    for (const [sizeName, dim] of Object.entries(
        rawDims.bySize && typeof rawDims.bySize === 'object' ? rawDims.bySize : {}
    )) {
        if (sizeNames.includes(sizeName)) bySize[sizeName] = cleanDimension(dim);
    }
    const structuredDimensions = { default: cleanDimension(rawDims.default), bySize };

    const extras = { structuredDimensions };
    if (typeof v.assemblyText === 'string') extras.assemblyText = cleanText(v.assemblyText, 120);

    // A guessed price must be checked before the product can go on the website.
    const priceNeedsReview = Boolean(body.priceNeedsReview);
    if (priceNeedsReview) extras.priceNeedsReview = true;
    if (!body.isHidden && (priceNeedsReview || price <= 0)) {
        throw new HttpError(
            400,
            price <= 0
                ? 'Set a price before showing this product on the website (or keep it hidden).'
                : 'This price was estimated. Confirm it before showing the product on the website (or keep it hidden).'
        );
    }

    // Which colour each photo shows, in the same order as body.images ('' = not tagged).
    const photoColorsInput = Array.isArray(v.photoColors)
        ? v.photoColors.slice(0, 20).map((c) => cleanText(c, 60))
        : [];

    const dimensions = stringArray(body.dimensions, 10, 300);
    const def = structuredDimensions.default;
    const dimSummary =
        [
            def.length ? `L: ${def.length}` : '',
            def.width ? `W: ${def.width}` : '',
            def.depth ? `D: ${def.depth}` : '',
        ]
            .filter(Boolean)
            .join(' × ') ||
        dimensions[0] ||
        '';

    const assemblyFee = optionalMoney(body.assemblyFeeOverride, 2000);

    return {
        name,
        price: Math.round(price * 100) / 100,
        previousPrice: optionalMoney(body.previousPrice) || null,
        description: cleanText(body.description, 4000),
        category,
        subcategory: cleanText(body.subcategory, 60),
        badge: cleanText(body.badge, 40),
        stock: optionalStock(body.stock),
        // Only changed when the request includes it, so imports without it keep the old counts.
        colorStock: body.colorStock === undefined ? undefined : body.colorStock,
        isPopular: body.isPopular ? 1 : 0,
        isTrending: body.isTrending ? 1 : 0,
        isHidden: body.isHidden ? 1 : 0,
        // Only changed when the request includes it, so imports without it keep the old value.
        adminRef: body.adminRef === undefined ? undefined : cleanText(body.adminRef, 500),
        photoColorsInput,
        delivery: cleanText(body.delivery, 60),
        colors: stringArray(body.colors, 60, 60),
        dimensions,
        features: stringArray(body.features, 30, 160),
        assemblyFeePence: assemblyFee === null ? null : toPence(assemblyFee),
        options,
        extras,
        dimSummary: dimSummary.slice(0, 200),
        imagesInput: Array.isArray(body.images) && body.images.length ? body.images : [body.image],
    };
}

/* ---------- writes ---------- */

/** Number shown as "3 sizes" on product cards. Left/right-hand facing is a choice, not a size. */
function countSizes(options) {
    const sizes = options.filter((o) => o.grp === 'size').map((o) => o.name);
    return isFacingChoice(sizes) ? 0 : sizes.length;
}

function optionStatements(env, productId, options) {
    const statements = [
        env.DB.prepare('DELETE FROM product_options WHERE product_id = ?').bind(productId),
    ];
    for (const opt of options) {
        statements.push(
            env.DB.prepare(
                `INSERT INTO product_options (product_id, grp, name, price_delta_pence, position)
                 VALUES (?, ?, ?, ?, ?)`
            ).bind(productId, opt.grp, opt.name, opt.deltaPence, opt.position)
        );
    }
    return statements;
}

/** Insert or fully replace a product (one atomic batch). */
export async function saveProduct(env, id, p, { create }) {
    const { urls, statements, sources } = await planImages(env, 'product', id, p.imagesInput, 10);

    // Keep colour tags lined up with the photos that were actually stored.
    const photoColors = sources.map((inputIndex) => {
        const colour = (p.photoColorsInput || [])[inputIndex] || '';
        return p.colors.includes(colour) ? colour : '';
    });
    const colorImages = {};
    photoColors.forEach((colour, i) => {
        if (colour && !colorImages[colour]) colorImages[colour] = urls[i];
    });
    const extras = photoColors.some(Boolean) ? { ...p.extras, photoColors } : p.extras;

    const values = [
        p.name,
        p.price,
        p.previousPrice,
        p.description,
        p.category,
        p.subcategory,
        p.badge,
        p.stock,
        p.isPopular,
        p.isTrending,
        p.delivery,
        JSON.stringify(p.colors),
        urls[0] || '',
        JSON.stringify(urls),
        urls.length,
        JSON.stringify(p.dimensions),
        JSON.stringify(p.features),
        JSON.stringify(extras),
        p.assemblyFeePence,
        p.options.filter((o) => o.grp === 'fabric').length,
        countSizes(p.options),
        p.options.length,
        p.dimSummary,
        p.isHidden ? 1 : 0,
        JSON.stringify(colorImages),
    ];

    const upsert = create
        ? env.DB.prepare(
              `INSERT INTO products (
                 name, price, previous_price, description, category, subcategory, badge, stock,
                 is_popular, is_trending, delivery, colors_json, image, images_json, image_count,
                 dimensions_json, features_json, variations_json, delivery_fee_pence,
                 fabric_count, size_count, option_count, dim_summary, is_hidden, color_images_json,
                 schema_v, id
               ) VALUES (${values.map(() => '?').join(',')}, 1, ?)`
          ).bind(...values, id)
        : env.DB.prepare(
              `UPDATE products SET
                 name = ?, price = ?, previous_price = ?, description = ?, category = ?,
                 subcategory = ?, badge = ?, stock = ?, is_popular = ?, is_trending = ?,
                 delivery = ?, colors_json = ?, image = ?, images_json = ?, image_count = ?,
                 dimensions_json = ?, features_json = ?, variations_json = ?, delivery_fee_pence = ?,
                 fabric_count = ?, size_count = ?, option_count = ?, dim_summary = ?,
                 is_hidden = ?, color_images_json = ?, schema_v = 1, deleted_at = NULL, updated_at = CURRENT_TIMESTAMP
               WHERE id = ?`
          ).bind(...values, id);

    const refUpdate =
        p.adminRef === undefined
            ? []
            : [env.DB.prepare('UPDATE products SET admin_ref = ? WHERE id = ?').bind(p.adminRef, id)];
    // Colour counts: replaced when sent; otherwise only counts for colours that were removed are dropped.
    const colourStockUpdate =
        p.colorStock === undefined
            ? env.DB.prepare(
                  `UPDATE products SET color_stock_json = COALESCE((
                     SELECT json_group_object(key, value) FROM json_each(products.color_stock_json)
                     WHERE key IN (SELECT value FROM json_each(?))
                   ), '{}') WHERE id = ?`
              ).bind(JSON.stringify(p.colors), id)
            : env.DB.prepare('UPDATE products SET color_stock_json = ? WHERE id = ?').bind(
                  JSON.stringify(cleanColorStock(p.colorStock, p.colors)),
                  id
              );
    await env.DB.batch([
        ...statements,
        upsert,
        ...optionStatements(env, id, p.options),
        ...refUpdate,
        colourStockUpdate,
    ]);
}

/** Soft delete so the admin "undo" can restore the product with its photos and options. */
export async function softDeleteProduct(env, id) {
    const now = Math.floor(Date.now() / 1000);
    await env.DB.batch([
        env.DB.prepare('UPDATE products SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL').bind(now, id),
        orphanOwnerMedia(env, 'product', id),
        // Permanently remove anything deleted more than a day ago.
        env.DB.prepare(
            `DELETE FROM product_options WHERE product_id IN
               (SELECT id FROM products WHERE deleted_at < ?)`
        ).bind(now - 86400),
        env.DB.prepare('DELETE FROM products WHERE deleted_at < ?').bind(now - 86400),
        env.DB.prepare('DELETE FROM media WHERE orphaned_at < ?').bind(now - 86400),
    ]);
}

export async function restoreProduct(env, id) {
    const [res] = await env.DB.batch([
        env.DB.prepare('UPDATE products SET deleted_at = NULL WHERE id = ? AND deleted_at IS NOT NULL').bind(id),
        reviveOwnerMedia(env, 'product', id),
    ]);
    return (res.meta?.changes || 0) > 0;
}

/* ---------- one-off migration of rows written by the old code ---------- */

let legacyDone = false;

/**
 * Old rows keep their gallery (often megabytes of base64) and option lists in
 * JSON columns. Convert a few per request until none are left; each product
 * is converted in a single atomic batch, so this is safe to re-run.
 */
export async function migrateLegacyProducts(env, maxProducts = 6) {
    if (legacyDone) return;

    const { results: pending } = await env.DB.prepare(
        'SELECT id FROM products WHERE schema_v = 0 LIMIT ?'
    )
        .bind(maxProducts)
        .all();

    if (!pending || pending.length === 0) {
        legacyDone = true;
        return;
    }

    for (const { id } of pending) {
        const row = await env.DB.prepare(
            'SELECT image, images_json, variations_json, dimensions_json FROM products WHERE id = ?'
        )
            .bind(id)
            .first();
        if (!row) continue;

        const gallery = parseJson(row.images_json, []);
        const inputs = Array.isArray(gallery) && gallery.length ? gallery : [row.image];
        const { urls, statements } = await planImages(env, 'product', id, inputs, 10);

        const legacy = parseJson(row.variations_json, {});
        const parsed = validateProduct({
            name: 'x',
            price: 0,
            category: 'x',
            // Only the options/dimensions are wanted here; skip the publish checks.
            isHidden: true,
            variations: legacy,
            dimensions: parseJson(row.dimensions_json, []),
        });

        statements.push(
            env.DB.prepare(
                `UPDATE products SET image = ?, images_json = ?, image_count = ?, variations_json = ?,
                   fabric_count = ?, size_count = ?, option_count = ?, dim_summary = ?, schema_v = 1
                 WHERE id = ?`
            ).bind(
                urls[0] || '',
                JSON.stringify(urls),
                urls.length,
                JSON.stringify(parsed.extras),
                parsed.options.filter((o) => o.grp === 'fabric').length,
                countSizes(parsed.options),
                parsed.options.length,
                parsed.dimSummary,
                id
            ),
            ...optionStatements(env, id, parsed.options)
        );
        await env.DB.batch(statements);
    }
}
