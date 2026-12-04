import { describe, it, expect, beforeEach } from 'vitest';

// Just enough browser for utils/analytics.js; the gtag.js script is never fetched.
const store = new Map();
globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
};
globalThis.window = globalThis;
globalThis.document = { createElement: () => ({}), head: { appendChild: () => {} }, cookie: '' };

const analytics = await import('../src/utils/analytics.js');

const events = () =>
    (window.dataLayer || []).map((args) => [...args]).filter((args) => args[0] === 'event');

const line = { id: 'venice', name: 'Venice 3 Seater', label: 'Grey', unitPrice: 499.5, qty: 2 };

beforeEach(() => {
    window.dataLayer = [];
    store.clear();
});

describe('shopping journey events', () => {
    it('sends nothing without analytics consent', () => {
        analytics.trackViewItem({ id: 'venice', name: 'Venice', price: 499 });
        analytics.trackAddToCart(line);
        analytics.trackBeginCheckout([line]);
        expect(events()).toEqual([]);
    });

    it('sends view, add to basket, checkout and payment events with feed ids', () => {
        store.set('sj_cookie_consent', analytics.CONSENT_ALL);
        analytics.trackViewItem({ id: 'venice', name: 'Venice', price: 499, category: 'Sofas', subcategory: '3 Seaters' });
        analytics.trackAddToCart({ ...line, qty: 1 });
        analytics.trackBeginCheckout([line]);
        analytics.trackAddPaymentInfo([line], 'card');

        const sent = events();
        expect(sent.map((e) => e[1])).toEqual(['view_item', 'add_to_cart', 'begin_checkout', 'add_payment_info']);
        expect(sent[0][2]).toMatchObject({
            currency: 'GBP',
            value: 499,
            items: [{ item_id: 'venice', item_category: 'Sofas', item_category2: '3 Seaters' }],
        });
        expect(sent[1][2]).toMatchObject({ value: 499.5, items: [{ item_variant: 'Grey', quantity: 1, price: 499.5 }] });
        expect(sent[2][2].value).toBe(999);
        expect(sent[3][2]).toMatchObject({ payment_type: 'card', value: 999 });
    });

    it('ignores empty baskets', () => {
        store.set('sj_cookie_consent', analytics.CONSENT_ALL);
        analytics.trackBeginCheckout([]);
        analytics.trackAddToCart(null);
        expect(events()).toEqual([]);
    });
});
