/**
 * Order creation and payment fulfilment.
 *
 * Every price is recomputed here from D1 - nothing the browser says about
 * prices or totals is trusted. Stock is committed exactly once per order:
 * immediately for pay-later orders, and when Stripe confirms payment for
 * card / Klarna orders.
 */
import { HttpError, cleanText, randomCode } from './http.js';
import { loadOptions } from './products.js';
import {
    priceSelection,
    resolveAssemblyFeePence,
    fromPence,
} from '../shared/pricing.js';
import { cleanColorStock, colourJsonPath, isSelectionSoldOut } from '../shared/stock.js';

export const ONLINE_METHODS = ['card', 'klarna'];
export const OFFLINE_METHODS = ['cod', 'showroom', 'bacs'];
// An order only needs the shop's attention once it is real: paid online, or placed as pay-later.
export const NEW_ORDER_FILTER = `admin_seen = 0 AND payment_status IN ('paid', 'unpaid')`;

export const ORDER_STATUSES = [
    'AWAITING_PAYMENT',
    'PENDING_DISPATCH',
    'DISPATCHED',
    'COMPLETED',
    'CANCELLED',
];

const MAX_LINES = 30;
const MAX_QTY = 20;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const UK_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;

export function validateCustomer(raw, deliveryMethod) {
    const c = raw && typeof raw === 'object' ? raw : {};
    const customer = {
        fullName: cleanText(c.fullName, 100),
        email: cleanText(c.email, 254).toLowerCase(),
        phone: cleanText(c.phone, 30),
        address: cleanText(c.address, 200),
        city: cleanText(c.city, 60),
        postcode: cleanText(c.postcode, 10).toUpperCase(),
    };

    if (customer.fullName.length < 2) throw new HttpError(400, 'Please enter your full name.');
    if (!EMAIL.test(customer.email)) throw new HttpError(400, 'Please enter a valid email address.');
    if (customer.phone.replace(/\D/g, '').length < 7) {
        throw new HttpError(400, 'Please enter a valid contact telephone number.');
    }

    if (deliveryMethod === 'collection') {
        customer.address = 'Maltby Showroom Collection';
        customer.city = 'Maltby';
        customer.postcode = 'S66 8JE';
    } else {
        if (!customer.address || !customer.city) {
            throw new HttpError(400, 'Please enter your delivery address and town or city.');
        }
        if (!UK_POSTCODE.test(customer.postcode)) {
            throw new HttpError(400, 'Please enter a valid UK postcode.');
        }
    }
    return customer;
}

function normaliseItems(rawItems) {
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
        throw new HttpError(400, 'Your basket is empty.');
    }
    if (rawItems.length > MAX_LINES) throw new HttpError(400, 'Too many items in one order.');

    return rawItems.map((raw) => {
        const id = cleanText(raw?.id, 100);
        const qty = Math.floor(Number(raw?.qty));
        if (!id || !Number.isFinite(qty) || qty < 1 || qty > MAX_QTY) {
            throw new HttpError(400, `Quantities must be between 1 and ${MAX_QTY} per item.`);
        }
        const s = raw?.selections && typeof raw.selections === 'object' ? raw.selections : {};
        return {
            id,
            qty,
            selections: {
                color: cleanText(s.color, 80),
                fabric: cleanText(s.fabric, 80),
                size: cleanText(s.size, 80),
                mattress: cleanText(s.mattress, 80),
                lift: cleanText(s.lift, 80),
            },
        };
    });
}

/** Re-price a basket from the database. Returns the priced lines. */
export async function quoteBasket(env, rawItems, defaultFeePence) {
    const items = normaliseItems(rawItems);
    const ids = [...new Set(items.map((i) => i.id))];

    const [{ results: products }, optionsByProduct] = await Promise.all([
        env.DB.prepare(
            `SELECT id, name, price, delivery_fee_pence, stock, color_stock_json FROM products
             WHERE deleted_at IS NULL AND is_hidden = 0 AND id IN (${ids.map(() => '?').join(',')})`
        )
            .bind(...ids)
            .all(),
        loadOptions(env, ids),
    ]);
    const byId = new Map((products || []).map((p) => [p.id, p]));

    const lines = items.map((item) => {
        const product = byId.get(item.id);
        if (!product) {
            throw new HttpError(409, 'An item in your basket is no longer available. Please remove it and try again.', {
                code: 'ITEM_UNAVAILABLE',
                productId: item.id,
            });
        }
        let colorStock = {};
        try {
            colorStock = cleanColorStock(JSON.parse(product.color_stock_json || '{}'));
        } catch {
            colorStock = {};
        }
        const stockView = { stock: product.stock === null ? null : Number(product.stock), colorStock };
        if (isSelectionSoldOut(stockView, item.selections.color)) {
            const which = colorStock[item.selections.color] === 0 ? ` in ${item.selections.color}` : '';
            throw new HttpError(
                409,
                `${product.name}${which} is sold out. Please remove it from your basket, or contact us about it.`,
                { code: 'ITEM_UNAVAILABLE', productId: item.id }
            );
        }
        const priced = priceSelection(
            Math.round(Number(product.price) * 100),
            optionsByProduct.get(item.id) || [],
            item.selections
        );
        if (!priced.ok) {
            throw new HttpError(409, `${product.name}: ${priced.error}`, {
                code: 'ITEM_UNAVAILABLE',
                productId: item.id,
            });
        }
        return {
            id: product.id,
            name: product.name,
            qty: item.qty,
            selections: priced.selections,
            label: priced.label,
            unitPence: priced.unitPence,
            assemblyUnitPence: resolveAssemblyFeePence(product.delivery_fee_pence, defaultFeePence),
        };
    });

    return lines;
}

/**
 * Move tracked counts by `sign * qty` (-1 takes stock, +1 puts it back), never below 0.
 * The product count changes once per product; a colour count only when that colour is tracked.
 */
export function stockStatements(env, lines, guardSql = '', guardBinds = [], sign = -1) {
    const qtyById = new Map();
    const qtyByColour = new Map(); // "id\u0000colour" -> qty
    for (const line of lines) {
        const qty = Math.max(0, Math.floor(Number(line.qty) || 0));
        if (!line.id || !qty) continue;
        qtyById.set(line.id, (qtyById.get(line.id) || 0) + qty);
        const colour = line.selections?.color;
        if (colour && colourJsonPath(colour)) {
            const key = `${line.id}\u0000${colour}`;
            qtyByColour.set(key, (qtyByColour.get(key) || 0) + qty);
        }
    }

    const statements = [...qtyById.entries()].map(([id, qty]) =>
        env.DB.prepare(
            `UPDATE products SET stock = MAX(0, stock + ?), updated_at = CURRENT_TIMESTAMP
             WHERE id = ? AND stock IS NOT NULL ${guardSql}`
        ).bind(sign * qty, id, ...guardBinds)
    );
    for (const [key, qty] of qtyByColour) {
        const [id, colour] = key.split('\u0000');
        const path = colourJsonPath(colour);
        statements.push(
            env.DB.prepare(
                `UPDATE products SET color_stock_json = json_set(color_stock_json, ?,
                   MAX(0, json_extract(color_stock_json, ?) + ?))
                 WHERE id = ? AND json_type(color_stock_json, ?) = 'integer' ${guardSql}`
            ).bind(path, path, sign * qty, id, path, ...guardBinds)
        );
    }
    return statements;
}

/** Persist a new order. Pay-later orders reserve stock in the same transaction. */
export async function createOrder(
    env,
    { customer, deliveryMethod, paymentMethod, lines, totals, userId, distanceMiles = null }
) {
    const online = ONLINE_METHODS.includes(paymentMethod);
    const id = `SJH-${randomCode(8)}`;

    const insert = env.DB.prepare(
        `INSERT INTO orders (
           id, customer_name, customer_email, customer_phone, delivery_address, city, postcode,
           delivery_method, items_json, total, status, user_id, subtotal_pence, delivery_pence,
           total_pence, payment_method, payment_status, stock_committed, updated_at,
           assembly_pence, distance_miles, admin_seen
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
    ).bind(
        id,
        customer.fullName,
        customer.email,
        customer.phone,
        customer.address,
        customer.city,
        customer.postcode,
        deliveryMethod,
        JSON.stringify(lines),
        fromPence(totals.totalPence),
        online ? 'AWAITING_PAYMENT' : 'PENDING_DISPATCH',
        userId || null,
        totals.subtotalPence,
        totals.deliveryPence,
        totals.totalPence,
        paymentMethod,
        online ? 'pending' : 'unpaid',
        online ? 0 : 1,
        new Date().toISOString(),
        totals.assemblyPence || 0,
        distanceMiles
    );

    await env.DB.batch(online ? [insert] : [insert, ...stockStatements(env, lines)]);
    return id;
}

export function attachStripeSession(env, orderId, sessionId) {
    return env.DB.prepare('UPDATE orders SET stripe_session_id = ? WHERE id = ?')
        .bind(sessionId, orderId)
        .run();
}

export function loadOrderBySession(env, sessionId) {
    return env.DB.prepare('SELECT * FROM orders WHERE stripe_session_id = ?').bind(sessionId).first();
}

/**
 * Mark an order paid and commit its stock - atomically and idempotently, so
 * the Stripe webhook and the customer's return to the site can both call it.
 * The amount Stripe collected must equal the order total.
 */
export async function markOrderPaid(env, orderId, { amountTotal, paymentIntent }) {
    const order = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
    if (!order) return { ok: false, reason: 'not_found' };
    if (order.payment_status === 'paid') return { ok: true, already: true };
    if (Number(amountTotal) !== Number(order.total_pence)) {
        console.error(`Payment amount mismatch for ${orderId}: got ${amountTotal}, expected ${order.total_pence}`);
        return { ok: false, reason: 'amount_mismatch' };
    }

    let lines = [];
    try {
        lines = JSON.parse(order.items_json);
    } catch {
        lines = [];
    }

    const guard = `AND EXISTS (SELECT 1 FROM orders WHERE id = ? AND payment_status = 'paid' AND stock_committed = 0)`;
    await env.DB.batch([
        env.DB.prepare(
            `UPDATE orders SET payment_status = 'paid', status = 'PENDING_DISPATCH',
                    stripe_payment_intent = ?, updated_at = ?
             WHERE id = ? AND payment_status != 'paid'`
        ).bind(paymentIntent || null, new Date().toISOString(), orderId),
        ...stockStatements(env, lines, guard, [orderId]),
        env.DB.prepare(
            `UPDATE orders SET stock_committed = 1 WHERE id = ? AND payment_status = 'paid'`
        ).bind(orderId),
    ]);
    return { ok: true };
}

/** A checkout session expired or its (delayed) payment failed. */
export function markOrderUnpaid(env, orderId, outcome) {
    return env.DB.prepare(
        `UPDATE orders SET payment_status = ?, status = 'CANCELLED', updated_at = ?
         WHERE id = ? AND payment_status = 'pending'`
    )
        .bind(outcome === 'expired' ? 'expired' : 'failed', new Date().toISOString(), orderId)
        .run();
}

// Orders that count as sales: placed (pay-later) or paid, and not cancelled.
const SALE_FILTER = `status NOT IN ('AWAITING_PAYMENT', 'CANCELLED')`;
const PERIODS = { 7: '-7 days', 30: '-30 days', 90: '-90 days', 365: '-365 days' };

/**
 * Sales totals and best sellers for the admin Orders tab.
 * @param days 7 | 30 | 90 | 365, or 0 for all time
 */
export async function salesSummary(env, days) {
    const since = PERIODS[days];
    const where = since ? `${SALE_FILTER} AND created_at >= datetime('now', ?)` : SALE_FILTER;
    const binds = since ? [since] : [];
    const totalPence = `COALESCE(total_pence, CAST(ROUND(total * 100) AS INTEGER))`;

    const [totals, items] = await env.DB.batch([
        env.DB.prepare(
            `SELECT COUNT(*) AS orders, COALESCE(SUM(${totalPence}), 0) AS revenue,
                    COALESCE(SUM(subtotal_pence), 0) AS goods
             FROM orders WHERE ${where}`
        ).bind(...binds),
        // One row per product across every order line (items_json is an array of lines).
        env.DB.prepare(
            `SELECT json_extract(line.value, '$.id') AS id,
                    MAX(json_extract(line.value, '$.name')) AS name,
                    SUM(json_extract(line.value, '$.qty')) AS qty,
                    SUM(json_extract(line.value, '$.qty') *
                        COALESCE(json_extract(line.value, '$.unitPence'),
                                 ROUND(json_extract(line.value, '$.price') * 100))) AS revenue
             FROM orders, json_each(orders.items_json) AS line
             WHERE ${where}
             GROUP BY json_extract(line.value, '$.id')
             ORDER BY revenue DESC
             LIMIT 10`
        ).bind(...binds),
    ]);

    const t = totals.results?.[0] || {};
    const products = (items.results || []).map((r) => ({
        id: r.id,
        name: r.name || r.id,
        qty: Number(r.qty) || 0,
        revenue: fromPence(r.revenue),
    }));
    const orders = Number(t.orders) || 0;
    return {
        days: since ? days : 0,
        orders,
        revenue: fromPence(t.revenue),
        itemsSold: products.reduce((sum, p) => sum + p.qty, 0),
        averageOrder: orders ? fromPence(Math.round(Number(t.revenue) / orders)) : 0,
        topProducts: products,
    };
}

/**
 * Permanently delete an order. With restock, items are put back into stock
 * if this order had taken them (and it has not been dispatched or completed).
 */
export async function deleteOrder(env, id, { restock = false } = {}) {
    const order = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
    if (!order) return { ok: false };

    const statements = [env.DB.prepare('DELETE FROM orders WHERE id = ?').bind(id)];
    let restocked = 0;
    const canRestock =
        restock && order.stock_committed && !['DISPATCHED', 'COMPLETED'].includes(order.status);
    if (canRestock) {
        let lines = [];
        try {
            lines = JSON.parse(order.items_json);
        } catch {
            lines = [];
        }
        statements.push(...stockStatements(env, lines, '', [], +1));
        for (const line of lines) restocked += Math.max(0, Math.floor(Number(line.qty) || 0));
    }
    await env.DB.batch(statements);
    return { ok: true, restocked };
}

/** Customer-facing view of an order (confirmation page). */
export function publicOrder(order) {
    let lines = [];
    try {
        lines = JSON.parse(order.items_json);
    } catch {
        lines = [];
    }
    return {
        id: order.id,
        status: order.status,
        paymentStatus: order.payment_status,
        paymentMethod: order.payment_method,
        deliveryMethod: order.delivery_method,
        customerName: order.customer_name,
        phone: order.customer_phone,
        email: order.customer_email,
        subtotal: fromPence(order.subtotal_pence),
        delivery: fromPence(order.delivery_pence),
        assembly: fromPence(order.assembly_pence),
        distanceMiles: order.distance_miles ?? null,
        total: order.total_pence === null ? Number(order.total) : fromPence(order.total_pence),
        items: lines.map((l) => ({
            productId: l.id || '',
            name: l.name,
            label: l.label || l.selectedColor || '',
            qty: l.qty,
            lineTotal: fromPence((l.unitPence ?? Math.round(Number(l.price || 0) * 100)) * l.qty),
        })),
    };
}
