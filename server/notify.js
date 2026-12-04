/**
 * Email notifications sent through Bird (https://bird.com/docs).
 *
 * Configuration (Cloudflare Pages > Settings > Variables and secrets):
 *   BIRD_API_KEY  secret, "bk_eu1_..." or "bk_us1_..." (the prefix picks Bird's region)
 *   NOTIFY_FROM   optional sender, default "S&J Home Interiors <orders@sjhomeinteriors.co.uk>".
 *                 Its domain must be verified in Bird.
 *   NOTIFY_TO     optional, where shop alerts go. Default: the email address in the shop settings.
 *
 * Nothing here ever throws: an email that cannot be sent is logged and skipped, so Bird being
 * down or not set up can never stop an order, a status change or an enquiry from saving.
 */
import { formatGBP } from '../shared/pricing.js';
import { SITE_ORIGIN } from '../shared/site.js';
import { loadSettings, bankDetails } from './settings.js';

const DEFAULT_FROM = 'S&J Home Interiors <orders@sjhomeinteriors.co.uk>';
const SHOP = 'S&J Home Interiors';

/** Bird API host for a key: "bk_eu1_..." uses eu1, everything else us1. */
export function birdHost(apiKey) {
    const region = /^bk_(eu1|us1)_/.exec(String(apiKey || ''))?.[1] || 'us1';
    return `https://${region}.platform.bird.com`;
}

/**
 * Send one transactional email. Returns { ok, id?, skipped?, error? }.
 * `key` makes retries safe: Bird sends a message with the same key only once.
 */
export async function sendEmail(env, { to, subject, html, text, replyTo, key, reference }) {
    if (!env.BIRD_API_KEY) return { ok: false, skipped: 'not configured' };
    if (!to) return { ok: false, skipped: 'no recipient' };
    try {
        const res = await fetch(`${birdHost(env.BIRD_API_KEY)}/v1/email/messages`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${env.BIRD_API_KEY}`,
                'Content-Type': 'application/json',
                ...(key ? { 'Idempotency-Key': key } : {}),
            },
            body: JSON.stringify({
                from: env.NOTIFY_FROM || DEFAULT_FROM,
                to: [to],
                subject,
                html,
                text,
                category: 'transactional',
                // No tracking pixels or rewritten links in order emails.
                track_opens: false,
                track_clicks: false,
                ...(replyTo ? { reply_to: [replyTo] } : {}),
                ...(reference ? { reference } : {}),
            }),
        });
        if (!res.ok) {
            const detail = (await res.text().catch(() => '')).slice(0, 300);
            console.error(`Bird email "${subject}" failed: HTTP ${res.status} ${detail}`);
            return { ok: false, error: `HTTP ${res.status}` };
        }
        const data = await res.json().catch(() => ({}));
        return { ok: true, id: data.id };
    } catch (err) {
        console.error(`Bird email "${subject}" failed: ${err?.message || err}`);
        return { ok: false, error: 'network' };
    }
}

/** Run a send after the response has gone back, so the customer never waits for it. */
export function later(waitUntil, promise) {
    const safe = Promise.resolve(promise).catch((err) => {
        console.error(`Notification failed: ${err?.message || err}`);
    });
    if (typeof waitUntil === 'function') waitUntil(safe);
    return safe;
}

/* ---------- content ---------- */

const escape = (value) =>
    String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const PAYMENT_LABELS = {
    card: 'Card (paid online)',
    klarna: 'Klarna (paid online)',
    cod: 'Pay on delivery',
    showroom: 'Pay in showroom',
    bacs: 'Bank transfer',
};

function orderLines(order) {
    let lines = [];
    try {
        lines = JSON.parse(order.items_json || '[]');
    } catch {
        lines = [];
    }
    return lines.map((l) => ({
        name: l.name || 'Item',
        label: l.label && l.label !== 'Standard' ? l.label : '',
        qty: Number(l.qty) || 1,
        totalPence: (l.unitPence ?? Math.round(Number(l.price || 0) * 100)) * (Number(l.qty) || 1),
    }));
}

const money = (pence) => formatGBP((Number(pence) || 0) / 100);

function summary(order) {
    const lines = orderLines(order);
    const rows = [
        ...lines.map((l) => [`${l.qty} × ${l.name}${l.label ? ` (${l.label})` : ''}`, money(l.totalPence)]),
        ...(order.delivery_pence > 0 ? [['Delivery', money(order.delivery_pence)]] : []),
        ...(order.assembly_pence > 0 ? [['Assembly', money(order.assembly_pence)]] : []),
    ];
    const total = money(order.total_pence ?? Math.round(Number(order.total || 0) * 100));
    const html = `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:14px">
${rows.map(([a, b]) => `<tr><td style="padding:6px 0;border-bottom:1px solid #eee">${escape(a)}</td><td style="padding:6px 0;border-bottom:1px solid #eee;text-align:right;white-space:nowrap">${escape(b)}</td></tr>`).join('\n')}
<tr><td style="padding:10px 0;font-weight:bold">Total</td><td style="padding:10px 0;text-align:right;font-weight:bold">${escape(total)}</td></tr>
</table>`;
    const text = [...rows.map(([a, b]) => `${a}: ${b}`), `Total: ${total}`].join('\n');
    return { html, text, total };
}

const fulfilment = (order) =>
    order.delivery_method === 'collection'
        ? 'Collection from our Maltby showroom'
        : `Delivery to ${[order.delivery_address, order.city, order.postcode].filter(Boolean).join(', ')}`;

function layout(title, bodyHtml, contact) {
    return `<!doctype html><html><body style="margin:0;background:#f5f2ec;font-family:Arial,Helvetica,sans-serif;color:#1c1b18">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
<p style="font-size:13px;letter-spacing:1px;text-transform:uppercase;color:#8a6a43;margin:0 0 8px">${SHOP}</p>
<div style="background:#fff;border-radius:12px;padding:24px">
<h1 style="font-size:20px;margin:0 0 16px">${escape(title)}</h1>
${bodyHtml}
</div>
<p style="font-size:12px;color:#6b6760;margin:16px 0 0">${escape(SHOP)} · ${escape(contact.address || '')}<br>${escape(contact.phone || '')} · <a href="${SITE_ORIGIN}" style="color:#6b6760">sjhomeinteriors.co.uk</a></p>
</div></body></html>`;
}

const para = (text) => `<p style="font-size:14px;line-height:1.5;margin:0 0 12px">${text}</p>`;

function bankHtml(bank) {
    if (!bank || !(bank.accountNumber || bank.payLink || bank.note)) {
        return { html: para('We will send you our bank details shortly.'), text: 'We will send you our bank details shortly.' };
    }
    const rows = [
        ['Account name', bank.accountName],
        ['Sort code', bank.sortCode],
        ['Account number', bank.accountNumber],
    ].filter(([, v]) => v);
    return {
        html:
            `<div style="background:#f5f2ec;border-radius:8px;padding:12px 16px;margin:0 0 12px;font-size:14px">
<strong>How to pay by bank transfer</strong><br>
${rows.map(([k, v]) => `${escape(k)}: <strong>${escape(v)}</strong>`).join('<br>')}
${bank.payLink ? `<br><a href="${escape(bank.payLink)}">Pay online by bank transfer</a>` : ''}
${bank.note ? `<br>${escape(bank.note)}` : ''}
</div>`,
        text: ['How to pay by bank transfer:', ...rows.map(([k, v]) => `${k}: ${v}`), bank.payLink, bank.note]
            .filter(Boolean)
            .join('\n'),
    };
}

/** Receipt for the customer once the order is placed (pay later) or paid (card / Klarna). */
export function customerConfirmationEmail(order, { contact = {}, bank = null } = {}) {
    const first = String(order.customer_name || '').split(' ')[0] || 'there';
    const s = summary(order);
    const paidOnline = order.payment_status === 'paid';
    const payment = PAYMENT_LABELS[order.payment_method] || order.payment_method;
    const bankPart = order.payment_method === 'bacs' ? bankHtml(bank) : null;
    const next =
        order.delivery_method === 'collection'
            ? 'We will let you know when it is ready to collect.'
            : 'We will be in touch to arrange a delivery day, and let you know when it is on its way.';
    const html = layout(
        `Thank you for your order, ${first}`,
        [
            para(`Your order number is <strong>${escape(order.id)}</strong>.`),
            s.html,
            para(`<strong>${escape(fulfilment(order))}</strong><br>Payment: ${escape(payment)}${paidOnline ? ' – received, thank you.' : ''}`),
            bankPart ? bankPart.html : '',
            para(escape(next)),
            para(`Questions? Reply to this email or call us on ${escape(contact.phone || '')}.`),
        ].join('\n'),
        contact
    );
    const text = [
        `Thank you for your order, ${first}.`,
        `Order number: ${order.id}`,
        '',
        s.text,
        '',
        fulfilment(order),
        `Payment: ${payment}${paidOnline ? ' (received)' : ''}`,
        bankPart ? `\n${bankPart.text}` : '',
        '',
        next,
        `Questions? Reply to this email or call us on ${contact.phone || ''}.`,
    ].join('\n');
    return { subject: `Your S&J Home Interiors order ${order.id}`, html, text };
}

/** Alert for the shop when a new order needs attention. */
export function shopOrderAlertEmail(order) {
    const s = summary(order);
    const payment = PAYMENT_LABELS[order.payment_method] || order.payment_method;
    const status = order.payment_status === 'paid' ? 'Paid online' : 'To be paid';
    const customer = [
        ['Name', order.customer_name],
        ['Phone', order.customer_phone],
        ['Email', order.customer_email],
    ];
    const html = layout(
        `New order ${order.id} – ${s.total}`,
        [
            s.html,
            para(`<strong>${escape(fulfilment(order))}</strong><br>${escape(payment)} · ${escape(status)}`),
            para(customer.map(([k, v]) => `${escape(k)}: ${escape(v)}`).join('<br>')),
            para(`Manage it in the Orders tab of your <a href="${SITE_ORIGIN}">admin dashboard</a>.`),
        ].join('\n'),
        {}
    );
    const text = [
        `New order ${order.id} – ${s.total}`,
        '',
        s.text,
        '',
        fulfilment(order),
        `${payment} · ${status}`,
        '',
        ...customer.map(([k, v]) => `${k}: ${v}`),
    ].join('\n');
    return { subject: `New order ${order.id} – ${s.total} (${payment})`, html, text };
}

/** Status changes the customer hears about. Other statuses send nothing. */
export function statusUpdateEmail(order, status, { contact = {} } = {}) {
    const collection = order.delivery_method === 'collection';
    const first = String(order.customer_name || '').split(' ')[0] || 'there';
    const copy = {
        DISPATCHED: collection
            ? {
                  subject: `Your order ${order.id} is ready to collect`,
                  title: `Your order is ready, ${first}`,
                  body: `Your order <strong>${escape(order.id)}</strong> is ready to collect from our showroom at ${escape(contact.address || '')}. Please bring your order number with you.`,
              }
            : {
                  subject: `Your order ${order.id} is on its way`,
                  title: `Your order is on its way, ${first}`,
                  body: `Your order <strong>${escape(order.id)}</strong> has left our showroom and is on its way to you.`,
              },
        COMPLETED: {
            subject: `Thank you for shopping with S&J Home Interiors`,
            title: `Enjoy your new furniture, ${first}`,
            body: `Your order <strong>${escape(order.id)}</strong> is complete. We hope you love it. If you have a moment, we would be grateful for a review on our website.`,
        },
    }[status];
    if (!copy) return null;
    const html = layout(
        copy.title,
        [para(copy.body), para(`Questions? Reply to this email or call us on ${escape(contact.phone || '')}.`)].join('\n'),
        contact
    );
    const text = `${copy.title}\n\n${copy.body.replace(/<[^>]+>/g, '')}\n\nQuestions? Reply to this email or call us on ${contact.phone || ''}.`;
    return { subject: copy.subject, html, text };
}

/** Alert for the shop when someone sends a message through the website. */
export function shopEnquiryAlertEmail(message) {
    const kind = message.kind === 'feedback' ? 'Website feedback' : 'New enquiry';
    const who = [message.name, message.email, message.phone].filter(Boolean);
    const html = layout(
        `${kind}${message.name ? ` from ${message.name}` : ''}`,
        [
            message.subject ? para(`<strong>${escape(message.subject)}</strong>`) : '',
            para(escape(message.body).replace(/\n/g, '<br>')),
            para(who.map(escape).join('<br>')),
            message.email ? para('Reply to this email to answer them directly.') : '',
        ].join('\n'),
        {}
    );
    const text = [`${kind}`, message.subject || '', '', message.body, '', ...who].join('\n');
    return { subject: `${kind}${message.name ? ` from ${message.name}` : ''}${message.subject ? `: ${message.subject}` : ''}`.slice(0, 200), html, text };
}

/* ---------- triggers ---------- */

const shopAddress = (env, settings) => env.NOTIFY_TO || settings?.email || '';
const contactOf = (settings) => ({ phone: settings?.phone || '', address: settings?.address || '' });

/** A new order is real: placed as pay-later, or just paid online. Emails the customer and the shop. */
export async function notifyOrderPlaced(env, order, settings, { bank = null } = {}) {
    if (!order) return [];
    const contact = contactOf(settings);
    const receipt = customerConfirmationEmail(order, { contact, bank });
    const alert = shopOrderAlertEmail(order);
    return Promise.all([
        sendEmail(env, {
            to: order.customer_email,
            ...receipt,
            replyTo: settings?.email,
            key: `order-${order.id}-confirmation`,
            reference: order.id,
        }),
        sendEmail(env, {
            to: shopAddress(env, settings),
            ...alert,
            replyTo: order.customer_email,
            key: `order-${order.id}-shop-alert`,
            reference: order.id,
        }),
    ]);
}

/** Card / Klarna: email once Stripe has confirmed payment (from the webhook or the return page). */
export async function notifyOrderPaid(env, orderId) {
    const order = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first().catch(() => null);
    if (!order || order.payment_status !== 'paid') return [];
    return notifyOrderPlaced(env, order, await loadSettings(env));
}

export async function notifyStatusChange(env, order, status, settings) {
    const email = order && statusUpdateEmail(order, status, { contact: contactOf(settings) });
    if (!email) return { ok: false, skipped: 'no email for this status' };
    return sendEmail(env, {
        to: order.customer_email,
        ...email,
        replyTo: settings?.email,
        key: `order-${order.id}-${status.toLowerCase()}`,
        reference: order.id,
    });
}

export async function notifyEnquiry(env, message, settings) {
    return sendEmail(env, {
        to: shopAddress(env, settings),
        ...shopEnquiryAlertEmail(message),
        replyTo: message.email || undefined,
        key: `message-${message.id}`,
        reference: message.id,
    });
}
