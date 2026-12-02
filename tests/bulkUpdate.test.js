import { describe, it, expect } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { onRequestPut } from '../functions/api/products.js';
import { signJwt } from '../server/auth.js';
import { STANDARD_DELIVERY } from '../shared/delivery.js';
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

async function setup() {
    const db = new DatabaseSync(':memory:');
    db.exec(`CREATE TABLE products (id TEXT, name TEXT, price REAL, is_hidden INT, is_starred INT, delivery TEXT,
             variations_json TEXT, deleted_at TEXT, updated_at TEXT);
             INSERT INTO products VALUES ('a','A',10,0,0,'7–14 days','{}',NULL,NULL), ('b','B',10,0,0,NULL,'{}',NULL,NULL),
                                         ('c','C',10,1,0,'2–14 days','{}',NULL,NULL);`);
    const env = { DB: fakeD1(db), JWT_SECRET: 'x'.repeat(48), ADMIN_EMAIL: 'admin@example.com' };
    const token = await signJwt({ sub: 'admin', email: 'admin@example.com', role: 'admin', mfa: true }, env.JWT_SECRET, 600);
    const put = async (body, cookie = `__Host-sj_session=${token}; sj_session=${token}`) =>
        onRequestPut({
            env,
            request: new Request('https://shop.test/api/products', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', Cookie: cookie },
                body: JSON.stringify(body),
            }),
        });
    return { db, put };
}

describe('bulk delivery time', () => {
    it('updates only products that differ and returns what they had before', async () => {
        const { db, put } = await setup();
        const result = await (await put({ bulk: 'delivery', ids: ['a', 'b', 'c'], value: STANDARD_DELIVERY })).json();
        expect(result.changed).toEqual([
            { id: 'a', previous: '7–14 days' },
            { id: 'b', previous: '' },
        ]);
        expect(db.prepare('SELECT DISTINCT delivery FROM products').all()).toHaveLength(1);
    });

    it('still hides products, and rejects unknown fields and visitors', async () => {
        const { db, put } = await setup();
        const hidden = await (await put({ bulk: 'hidden', ids: ['a', 'c'], value: true })).json();
        expect(hidden.changed).toEqual([{ id: 'a', previous: false }]);
        expect(db.prepare("SELECT is_hidden FROM products WHERE id = 'a'").get().is_hidden).toBe(1);
        await expect(put({ bulk: 'price', ids: ['a'], value: 1 })).rejects.toThrow(/Unknown bulk/);
        await expect(put({ bulk: 'constructor', ids: ['a'], value: 1 })).rejects.toThrow(/Unknown bulk/);
        await expect(put({ bulk: 'delivery', ids: ['a'], value: 'x' }, '')).rejects.toThrow(/sign in/);
    });
});

describe('imported delivery time', () => {
    const load = (extra) =>
        prepareImport(JSON.stringify({ name: 'Sofa', category: 'Sofas', price: 10, ...extra }), { taxonomy: {}, colorNames: [] })
            .products[0].delivery;

    it('is the standard one unless the file says otherwise', () => {
        expect(load({})).toBe('2–14 days');
        expect(load({ delivery: '6 weeks' })).toBe('6 weeks');
        expect(load({ delivery: '' })).toBe('');
    });
});
