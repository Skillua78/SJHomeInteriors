import { describe, it, expect, beforeAll } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { ensureSchema } from '../server/schema.js';
import { listProducts, colourFacets } from '../server/products.js';
import { localListProducts } from '../src/utils/catalogModel.js';
import { DEFAULT_SHOP_SORTS, normaliseShopSorts, shopSortOptions } from '../shared/sorts.js';

/**
 * node:sqlite cannot reuse a numbered parameter (?1 twice) the way D1 can, so expand
 * them into plain ? placeholders with the values repeated, following SQLite's numbering.
 */
function positional(sql, args) {
    if (!/\?\d/.test(sql)) return [sql, args];
    const out = [];
    let highest = 0;
    const text = sql.replace(/\?(\d*)/g, (_, n) => {
        const index = n ? Number(n) : highest + 1;
        highest = Math.max(highest, index);
        out.push(args[index - 1]);
        return '?';
    });
    return [text, out];
}

/** Just enough of D1 on top of an in-memory SQLite database. */
function fakeD1(db) {
    const prepare = (sql) => {
        let args = [];
        const exec = (method) => {
            const [text, values] = positional(sql, args);
            return db.prepare(text)[method](...values);
        };
        const statement = {
            sql,
            bind: (...values) => ((args = values), statement),
            all: async () => ({ results: exec('all') }),
            first: async () => exec('get') ?? null,
            run: async () => exec('run'),
        };
        return statement;
    };
    const reads = /^\s*(SELECT|PRAGMA)/i;
    return { prepare, batch: (list) => Promise.all(list.map((s) => (reads.test(s.sql) ? s.all() : s.run()))) };
}

const PRODUCTS = [
    // id, name, category, subcategory, colours, colour stock, hidden
    ['azzuro', 'Azzuro U-Shape', 'Sofas', 'Corner Sofas', ['Grey', 'Cream', 'Black Feet'], { Cream: 0 }, 0],
    ['jupiter', 'Jupiter Corner', 'Sofas', 'Corner Sofas', ['grey', 'Beige'], {}, 0],
    ['venice', 'Venice 3 Seater', 'Sofas', '3 Seaters', ['Navy', 'High Gloss'], {}, 0],
    ['oslo', 'Oslo Bed', 'Beds', 'Ottoman Beds', ['White', 'Grey'], {}, 0],
    ['secret', 'Hidden Sofa', 'Sofas', 'Corner Sofas', ['Pink'], {}, 1],
];

let env;
let rawDb;
beforeAll(async () => {
    const db = new DatabaseSync(':memory:');
    rawDb = db;
    env = { DB: fakeD1(db) };
    await ensureSchema(env);
    for (const [id, name, category, subcategory, colours, colourStock, hidden] of PRODUCTS) {
        db.prepare(
            `INSERT INTO products (id, name, price, category, subcategory, colors_json, color_stock_json, is_hidden)
             VALUES (?, ?, 999, ?, ?, ?, ?, ?)`
        ).run(id, name, category, subcategory, JSON.stringify(colours), JSON.stringify(colourStock), hidden);
    }
    // Venice is on sale and popular; Jupiter is popular; Azzuro is sold out.
    db.exec(`UPDATE products SET previous_price = 1299, is_popular = 1 WHERE id = 'venice';
             UPDATE products SET is_popular = 1 WHERE id = 'jupiter';
             UPDATE products SET stock = 0 WHERE id = 'azzuro';`);
});

const list = (params) => listProducts(env, { limit: 24, offset: 0, ...params }, 5000);
const names = (colours) => colours.map((c) => `${c.name} ${c.count}`);

describe('sort options setting', () => {
    it('offers every sort except best sellers until the admin switches it on', () => {
        expect(DEFAULT_SHOP_SORTS).not.toContain('bestsellers');
        expect(shopSortOptions({}).map((o) => o.value)).toEqual(DEFAULT_SHOP_SORTS);
        expect(shopSortOptions({ shopSorts: ['name', 'bestsellers', 'nonsense', 'name'] }).map((o) => o.value)).toEqual([
            'bestsellers',
            'name',
        ]);
        // Never empty.
        expect(normaliseShopSorts([])).toEqual(DEFAULT_SHOP_SORTS);
    });
});

describe('colour filter', () => {
    it('only offers colours from the chosen category, without finishes or sold-out colours', async () => {
        const sofas = await list({ category: 'Sofas' });
        // Grey twice (any case), never Cream (sold out), Black Feet / High Gloss (finishes),
        // White (a bed) or Pink (hidden product).
        expect(names(sofas.colours)).toEqual(['Grey 2', 'Beige 1', 'Navy 1']);

        const corners = await list({ category: 'Sofas', subcategory: 'Corner Sofas' });
        expect(names(corners.colours)).toEqual(['Grey 2', 'Beige 1']);
    });

    it('filters by colour, ignoring case, and keeps the full colour list', async () => {
        const grey = await list({ category: 'Sofas', color: 'GREY' });
        expect(grey.items.map((p) => p.id).sort()).toEqual(['azzuro', 'jupiter']);
        expect(grey.total).toBe(2);
        expect(names(grey.colours)).toEqual(['Grey 2', 'Beige 1', 'Navy 1']);

        const everywhere = await list({ color: 'Grey' });
        expect(everywhere.items.map((p) => p.id).sort()).toEqual(['azzuro', 'jupiter', 'oslo']);
    });

    it('matches any of several colours', async () => {
        const result = await list({ category: 'Sofas', colors: ['Beige', 'navy'] });
        expect(result.items.map((p) => p.id).sort()).toEqual(['jupiter', 'venice']);
        const withSearch = await list({ q: 'corner', sort: 'relevance', colors: ['Beige', 'Grey'] });
        expect(withSearch.items.map((p) => p.id)).toEqual(['jupiter', 'azzuro']);
    });

    it('sorts by recommended, biggest savings and name', async () => {
        const ids = async (sort) => (await list({ category: 'Sofas', sort })).items.map((p) => p.id);
        expect(await ids('recommended')).toEqual(['venice', 'jupiter', 'azzuro']);
        expect(await ids('discount')).toEqual(['venice', 'azzuro', 'jupiter']);
        expect(await ids('name')).toEqual(['azzuro', 'jupiter', 'venice']);
        expect(await ids('rating')).toHaveLength(3);
    });

    it('does not match a colour that is sold out on that product', async () => {
        const cream = await list({ category: 'Sofas', color: 'Cream' });
        expect(cream.items).toEqual([]);
    });

    it('follows a search too', async () => {
        const result = await list({ q: 'oslo' });
        expect(names(result.colours)).toEqual(['Grey 1', 'White 1']);
    });

    it('puts name matches first for live search results', async () => {
        // Both are corner sofas, but only Jupiter has "Corner" in its name.
        const newest = await list({ q: 'corner' });
        expect(newest.items.map((p) => p.id)).toEqual(['azzuro', 'jupiter']);
        const best = await list({ q: 'corner', sort: 'relevance' });
        expect(best.items.map((p) => p.id)).toEqual(['jupiter', 'azzuro']);
        // With a colour filter too (its parameter follows the search one).
        const grey = await list({ q: 'corner', sort: 'relevance', color: 'grey' });
        expect(grey.items.map((p) => p.id)).toEqual(['jupiter', 'azzuro']);
        expect(names(grey.colours)).toEqual(['Grey 2', 'Beige 1']);
    });

    it('sorts best sellers by units sold in real orders', async () => {
        const order = (id, items, status, payment) =>
            `INSERT INTO orders (id, customer_name, customer_email, customer_phone, delivery_address, city, postcode,
               items_json, total, status, payment_status)
             VALUES ('${id}', 'A', 'a@b.co.uk', '1', '1 St', 'Maltby', 'S66 8JE', '${JSON.stringify(items)}', 1,
               '${status}', '${payment}')`;
        rawDb.exec(
            [
                order('o1', [{ id: 'venice', qty: 1 }], 'DISPATCHED', 'paid'),
                order('o2', [{ id: 'jupiter', qty: 2 }, { id: 'venice', qty: 1 }], 'PENDING_DISPATCH', 'unpaid'),
                order('o3', [{ id: 'jupiter', qty: 1 }], 'COMPLETED', 'paid'),
                // Not counted: cancelled, and an online payment that never went through.
                order('o4', [{ id: 'azzuro', qty: 9 }], 'CANCELLED', 'paid'),
                order('o5', [{ id: 'azzuro', qty: 9 }], 'AWAITING_PAYMENT', 'pending'),
            ].join(';')
        );
        const best = await list({ category: 'Sofas', sort: 'bestsellers' });
        expect(best.items.map((p) => p.id)).toEqual(['jupiter', 'venice', 'azzuro']);
        // Works with a search and colours too.
        const grey = await list({ q: 'o', sort: 'bestsellers', colors: ['Grey'] });
        expect(grey.items.map((p) => p.id)).toEqual(['jupiter', 'oslo', 'azzuro']);
    });

    it('only sends the colours with the first page', async () => {
        const next = await listProducts(env, { limit: 1, offset: 1, category: 'Sofas' }, 5000);
        expect(next.colours).toBeUndefined();
    });

    it('sorts the most common colours first', () => {
        expect(colourFacets([{ name: 'Navy', n: 1 }, { name: 'Grey', n: 3 }, { name: 'Chrome Legs', n: 9 }])).toEqual([
            { name: 'Grey', count: 3 },
            { name: 'Navy', count: 1 },
        ]);
    });

    it('works the same in the offline demo catalogue', () => {
        const products = PRODUCTS.filter((p) => !p[6]).map(([id, name, category, subcategory, colors, colorStock]) => ({
            id,
            name,
            category,
            subcategory,
            colors,
            colorStock,
            price: 999,
        }));
        const sofas = localListProducts(products, { category: 'Sofas' });
        expect(names(sofas.colours)).toEqual(['Grey 2', 'Beige 1', 'Navy 1']);
        const grey = localListProducts(products, { category: 'Sofas', color: 'grey' });
        expect(grey.items.map((p) => p.id).sort()).toEqual(['azzuro', 'jupiter']);
    });
});
