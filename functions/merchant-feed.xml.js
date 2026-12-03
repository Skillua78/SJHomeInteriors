/**
 * GET /merchant-feed.xml - Google Merchant Center product feed (RSS 2.0 + g: namespace).
 * Lists every live, visible product with a confirmed price. Add this URL in
 * Merchant Center → Products → Add products → Add from a file → "Enter a link to your file",
 * with a daily fetch, so prices and stock stay in sync with the website.
 *
 * Price = the cheapest way to buy the product: base price plus the cheapest option in each
 * option group the customer has to pick from (fabric, size, mattress, lift).
 */
const xmlEscape = (s) =>
    String(s ?? '')
        // Drop control characters that are not allowed in XML.
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
        .replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]);

const money = (pence) => `${(Math.max(0, Math.round(pence)) / 100).toFixed(2)} GBP`;

function parseJson(text, fallback) {
    try {
        const v = text ? JSON.parse(text) : fallback;
        return v ?? fallback;
    } catch {
        return fallback;
    }
}

function absolute(origin, url) {
    if (typeof url !== 'string' || !url || url.startsWith('data:')) return '';
    if (/^https?:\/\//i.test(url)) return url;
    return `${origin}${url.startsWith('/') ? '' : '/'}${url}`;
}

function imageUrl(img) {
    if (typeof img === 'string') return img;
    if (img && typeof img === 'object') return img.url || img.src || '';
    return '';
}

/**
 * Google allows product ids of at most 50 characters. Longer ids are shortened to their first
 * 41 characters plus a hash of the full id, so each product keeps the same Merchant Center id.
 */
function feedId(id) {
    const s = String(id);
    if (s.length <= 50) return s;
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i += 1) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
    }
    return `${s.slice(0, 41)}-${h.toString(16).padStart(8, '0')}`;
}

const tag = (name, value) => (value === '' || value === null || value === undefined ? '' : `<g:${name}>${xmlEscape(value)}</g:${name}>`);

export async function onRequestGet({ request, env }) {
    const origin = new URL(request.url).origin;
    const items = [];

    try {
        const [products, options] = await env.DB.batch([
            env.DB.prepare(
                `SELECT id, name, price, previous_price, description, category, subcategory, stock,
                        image, images_json, colors_json
                 FROM products
                 WHERE deleted_at IS NULL AND is_hidden = 0 AND price > 0
                   AND COALESCE(json_extract(variations_json, '$.priceNeedsReview'), 0) = 0
                 ORDER BY created_at DESC LIMIT 5000`
            ),
            // Cheapest option per group, per product.
            env.DB.prepare(
                `SELECT o.product_id, o.grp, MIN(o.price_delta_pence) AS min_delta
                 FROM product_options o
                 JOIN products p ON p.id = o.product_id
                 WHERE p.deleted_at IS NULL AND p.is_hidden = 0
                 GROUP BY o.product_id, o.grp`
            ),
        ]);

        const extraByProduct = new Map();
        for (const row of options.results || []) {
            extraByProduct.set(row.product_id, (extraByProduct.get(row.product_id) || 0) + (Number(row.min_delta) || 0));
        }

        for (const p of products.results || []) {
            const extra = extraByProduct.get(p.id) || 0;
            const salePence = Math.round(Number(p.price) * 100) + extra;
            if (!(salePence > 0)) continue;
            const wasPence =
                p.previous_price !== null && Number(p.previous_price) > Number(p.price)
                    ? Math.round(Number(p.previous_price) * 100) + extra
                    : null;

            const gallery = parseJson(p.images_json, []).map(imageUrl).map((u) => absolute(origin, u)).filter(Boolean);
            const main = absolute(origin, p.image) || gallery[0];
            if (!main) continue; // Google rejects products without an image.
            const extras = gallery.filter((u) => u !== main).slice(0, 10);

            const colors = parseJson(p.colors_json, [])
                .map((c) => (typeof c === 'string' ? c : c?.name || ''))
                .filter(Boolean);
            const stock = p.stock === null || p.stock === undefined ? null : Number(p.stock);
            const description = String(p.description || p.name).replace(/\s+/g, ' ').trim().slice(0, 5000);

            items.push(
                [
                    '<item>',
                    tag('id', feedId(p.id)),
                    `<title>${xmlEscape(String(p.name).slice(0, 150))}</title>`,
                    `<description>${xmlEscape(description)}</description>`,
                    `<link>${xmlEscape(`${origin}/?product=${encodeURIComponent(p.id)}`)}</link>`,
                    tag('image_link', main),
                    ...extras.map((u) => tag('additional_image_link', u)),
                    tag('availability', stock === 0 ? 'out_of_stock' : 'in_stock'),
                    tag('price', money(wasPence ?? salePence)),
                    wasPence ? tag('sale_price', money(salePence)) : '',
                    tag('condition', 'new'),
                    tag('brand', 'S&J Home Interiors'),
                    tag('identifier_exists', 'no'),
                    tag('product_type', [p.category, p.subcategory].filter(Boolean).join(' > ')),
                    colors.length ? tag('color', colors.slice(0, 3).join('/').slice(0, 100)) : '',
                    '</item>',
                ]
                    .filter(Boolean)
                    .join('')
            );
        }
    } catch (err) {
        return new Response(`Feed unavailable: ${err?.message || err}`, { status: 503 });
    }

    const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>S&amp;J Home Interiors</title>
<link>${xmlEscape(origin)}/</link>
<description>S&amp;J Home Interiors product feed</description>
${items.join('\n')}
</channel>
</rss>
`;
    return new Response(body, {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
    });
}
