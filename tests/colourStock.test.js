import { describe, it, expect } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { onRequestPut } from '../functions/api/products.js';
import { signJwt } from '../server/auth.js';
import { quoteBasket, stockStatements } from '../server/orders.js';
import { mapSummary, validateProduct } from '../server/products.js';
import {
    cleanColorStock,
    firstAvailableChoice,
    isEntirelySoldOut,
    isListingSoldOut,
    isSelectionSoldOut,
} from '../shared/stock.js';
import { buildCartLine } from '../src/utils/catalogModel.js';
import { formToPayload, productToForm } from '../src/components/admin/products/productFormModel.js';
import { prepareImport } from '../src/components/admin/products/importModel.js';

/** Just enough of D1 on top of an in-memory SQLite database. */
function fakeD1(db) {
    const prepare = (sql) => {
        let args = [];
        const statement = {
            bind: (...values) => ((args = values), statement),
            all: async () => ({ results: db.prepare(sql).all(...args) }),
            first: async () => db.prepare(sql).get(...args) ?? null,
            run: async () => db.prepare(sql).run(...args),
        };
        return statement;
    };
    return { prepare, batch: (list) => Promise.all(list.map((s) => s.run())) };
}

function setupDb() {
    const db = new DatabaseSync(':memory:');
    db.exec(`CREATE TABLE products (id TEXT PRIMARY KEY, name TEXT, price REAL, delivery_fee_pence INT, stock INT,
               colors_json TEXT, color_stock_json TEXT NOT NULL DEFAULT '{}', is_hidden INT DEFAULT 0,
               deleted_at INT, updated_at TEXT);
             CREATE TABLE product_options (product_id TEXT, grp TEXT, name TEXT, price_delta_pence INT, position INT);
             INSERT INTO products (id, name, price, stock, colors_json, color_stock_json) VALUES
               ('azzuro', 'Azzuro U-Shape', 1699, NULL, '["Cream","Grey","Mocha","Black Feet"]', '{"Cream":0,"Mocha":0,"Grey":2}'),
               ('jupiter', 'Jupiter Corner', 1499, 0, '["Beige","Grey"]', '{}'),
               ('venice', 'Venice 3 Seater', 699, 4, '["Grey"]', '{}');`);
    return db;
}

const colourStockOf = (db, id) => JSON.parse(db.prepare('SELECT color_stock_json AS j FROM products WHERE id = ?').get(id).j);

describe('stock rules', () => {
    const azzuro = { stock: null, colorStock: { Cream: 0, Mocha: 0, Grey: 2 }, colors: ['Cream', 'Grey', 'Mocha', 'Black Feet'] };

    it('treats 0 as sold out for a colour or the whole product', () => {
        expect(isSelectionSoldOut(azzuro, 'Cream')).toBe(true);
        expect(isSelectionSoldOut(azzuro, 'Grey')).toBe(false);
        expect(isSelectionSoldOut({ stock: 0 }, 'Grey')).toBe(true);
        expect(isSelectionSoldOut({ stock: null }, 'Grey')).toBe(false);
    });

    it('is only sold out as a whole when every choice is at 0 (finishes are not choices)', () => {
        expect(isListingSoldOut(azzuro)).toBe(false);
        expect(isListingSoldOut({ ...azzuro, colorStock: { Cream: 0, Mocha: 0, Grey: 0 } })).toBe(true);
        expect(isEntirelySoldOut({ stock: 0 }, [])).toBe(true);
        expect(isEntirelySoldOut({ stock: 3, colorStock: {} }, ['Grey'])).toBe(false);
    });

    it('starts customers on a colour that can be ordered', () => {
        expect(firstAvailableChoice(azzuro, ['Cream', 'Grey', 'Mocha'])).toBe('Grey');
        expect(firstAvailableChoice({ colorStock: { A: 0 } }, ['A'])).toBe('A');
    });

    it('keeps only whole, non-negative counts for real colours', () => {
        expect(cleanColorStock({ Grey: '3', Cream: 0, Pink: 4, Mocha: -2, Teal: 'x' }, ['Grey', 'Cream', 'Mocha', 'Teal'])).toEqual({
            Grey: 3,
            Cream: 0,
            Mocha: 0,
        });
        expect(cleanColorStock(['nope'])).toEqual({});
    });

    it('will not put a sold-out colour in the basket', () => {
        const product = { id: 'azzuro', name: 'Azzuro', price: 1699, ...azzuro };
        expect(buildCartLine(product, { color: 'Cream' })).toMatchObject({ ok: false });
        expect(buildCartLine(product, { color: 'Grey' })).toMatchObject({ ok: true });
        expect(buildCartLine({ ...product, stock: 0 }, { color: 'Grey' })).toMatchObject({ ok: false });
    });
});

describe('checkout and orders', () => {
    it('refuses sold-out colours and sold-out products', async () => {
        const db = setupDb();
        const env = { DB: fakeD1(db) };
        await expect(quoteBasket(env, [{ id: 'azzuro', qty: 1, selections: { color: 'Mocha' } }], 5000)).rejects.toMatchObject({
            status: 409,
        });
        await expect(quoteBasket(env, [{ id: 'jupiter', qty: 1, selections: { color: 'Grey' } }], 5000)).rejects.toMatchObject({
            status: 409,
        });
        const lines = await quoteBasket(env, [{ id: 'azzuro', qty: 1, selections: { color: 'Grey' } }], 5000);
        expect(lines[0]).toMatchObject({ id: 'azzuro', qty: 1 });
    });

    it('takes and returns colour stock with an order, never below 0', async () => {
        const db = setupDb();
        const env = { DB: fakeD1(db) };
        const lines = [
            { id: 'azzuro', qty: 3, selections: { color: 'Grey' } },
            { id: 'venice', qty: 1, selections: { color: 'Grey' } },
        ];
        await env.DB.batch(stockStatements(env, lines));
        expect(colourStockOf(db, 'azzuro')).toEqual({ Cream: 0, Mocha: 0, Grey: 0 });
        expect(db.prepare("SELECT stock FROM products WHERE id = 'venice'").get().stock).toBe(3);
        // Venice does not track colours, so no colour count appears.
        expect(colourStockOf(db, 'venice')).toEqual({});

        await env.DB.batch(stockStatements(env, lines, '', [], +1));
        expect(colourStockOf(db, 'azzuro').Grey).toBe(3);
        expect(db.prepare("SELECT stock FROM products WHERE id = 'venice'").get().stock).toBe(4);
    });
});

describe('admin colour stock', () => {
    async function put(env, body) {
        const token = await signJwt({ sub: 'admin', email: 'admin@example.com', role: 'admin', mfa: true }, env.JWT_SECRET, 600);
        return onRequestPut({
            env,
            request: new Request('https://shop.test/api/products', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', Cookie: `__Host-sj_session=${token}; sj_session=${token}` },
                body: JSON.stringify(body),
            }),
        });
    }

    it('sets and clears single colours without touching the others', async () => {
        const db = setupDb();
        const env = { DB: fakeD1(db), JWT_SECRET: 'x'.repeat(48), ADMIN_EMAIL: 'admin@example.com' };
        const res = await put(env, { id: 'azzuro', colorStockOnly: true, colorStock: { Cream: null, Grey: 0 } });
        expect(res.status).toBe(200);
        expect(colourStockOf(db, 'azzuro')).toEqual({ Mocha: 0, Grey: 0 });

        // HttpErrors become responses in functions/api/_middleware.js.
        await expect(put(env, { id: 'azzuro', colorStockOnly: true, colorStock: { Pink: 0 } })).rejects.toMatchObject({
            status: 400,
        });
    });

    it('round-trips through the editor form and the summary', () => {
        const summary = mapSummary(
            { id: 'a', name: 'A', price: 10, colors_json: '["Grey","Cream"]', color_stock_json: '{"Cream":0}' },
            5000
        );
        expect(summary.colorStock).toEqual({ Cream: 0 });
        const form = productToForm({ ...summary, colors: ['Grey', 'Cream'], category: 'Sofas' });
        expect(form.colorStock).toEqual({ Cream: '0' });
        form.colorStock.Grey = '5';
        const { payload } = formToPayload(form);
        expect(payload.colorStock).toEqual({ Grey: 5, Cream: 0 });
        expect(validateProduct(payload).colorStock).toEqual({ Grey: 5, Cream: 0 });
    });

    it('imports colorStock from JSON only when the file has it', () => {
        const base = { name: 'Azzuro', price: 1699, category: 'Sofas', colors: ['Cream', 'Grey'] };
        const withStock = prepareImport(JSON.stringify([{ ...base, colorStock: { Cream: 0, Grey: '2', Pink: 1 } }]));
        expect(withStock.products[0].colorStock).toEqual({ Cream: 0, Grey: 2 });
        const without = prepareImport(JSON.stringify([base]));
        expect(without.products[0]).not.toHaveProperty('colorStock');
    });
});
