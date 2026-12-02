/**
 * GET / - the shop page. For a product link (/?product=<id>) the HTML is sent with that
 * product's own title, description, canonical link, preview picture and Product data, so
 * Google and link previews do not see every product as a copy of the home page.
 * Anything unexpected (unknown product, database problem) serves the normal page.
 */
import { productPageMeta, scriptJson } from '../server/productPage.js';
import { loadOptions, mapSummary } from '../server/products.js';

async function loadMeta(env, id) {
    const row = await env.DB.prepare(
        `SELECT *, json_extract(variations_json, '$.priceNeedsReview') AS price_needs_review,
                (SELECT AVG(rating) FROM reviews WHERE reviews.product_id = products.id AND reviews.verified = 1) AS rating_avg,
                (SELECT COUNT(*) FROM reviews WHERE reviews.product_id = products.id AND reviews.verified = 1) AS rating_count
         FROM products WHERE id = ? AND deleted_at IS NULL AND is_hidden = 0`
    )
        .bind(id)
        .first();
    if (!row) return null;

    const summary = mapSummary(row, 0);
    let gallery = [];
    try {
        gallery = JSON.parse(row.images_json || '[]');
    } catch {
        gallery = [];
    }
    const options = (await loadOptions(env, [id])).get(id) || [];
    return productPageMeta(
        {
            ...summary,
            pricePence: Math.round(summary.price * 100),
            images: [summary.image, ...(Array.isArray(gallery) ? gallery : [])],
        },
        options
    );
}

export async function onRequestGet({ request, env, next }) {
    const id = (new URL(request.url).searchParams.get('product') || '').slice(0, 100);
    if (!id) return next();

    let meta = null;
    try {
        meta = await loadMeta(env, id);
    } catch {
        meta = null;
    }
    if (!meta) return next();

    // The file's ETag does not change when a product does, so never answer "not modified" here.
    const headers = new Headers(request.headers);
    headers.delete('If-None-Match');
    headers.delete('If-Modified-Since');
    const page = await next(new Request(request.url, { headers }));
    if (!(page.headers.get('Content-Type') || '').includes('text/html')) return page;

    const set = (attribute, value) => ({ element: (el) => void el.setAttribute(attribute, value) });
    const html = new HTMLRewriter()
        .on('title', { element: (el) => void el.setInnerContent(meta.title) })
        .on('meta[name="description"]', set('content', meta.description))
        .on('link[rel="canonical"]', set('href', meta.url))
        .on('meta[property="og:type"]', set('content', 'product'))
        .on('meta[property="og:title"]', set('content', meta.name))
        .on('meta[property="og:description"]', set('content', meta.description))
        .on('meta[property="og:url"]', set('content', meta.url))
        .on('meta[property="og:image"]', { element: (el) => void (meta.image && el.setAttribute('content', meta.image)) })
        .on('head', {
            element: (el) =>
                void el.append(`<script type="application/ld+json" id="product-data">${scriptJson(meta.data)}</script>`, {
                    html: true,
                }),
        })
        .transform(page);

    const response = new Response(html.body, html);
    response.headers.delete('ETag');
    response.headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
    return response;
}
