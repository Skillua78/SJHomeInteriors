/**
 * Category pages (/sofas, /sofas/corner-sofas): the normal shop page, sent with that
 * category's own title, description, canonical link and breadcrumb, plus a small data
 * block that tells the app which category to open. Anything that is not a category
 * (unknown name, files, database problem) is passed on unchanged.
 */
import { SITE_ORIGIN } from '../shared/site.js';
import { categoryPageText, categoryUrl, findCategoryPage, pathSlugs } from '../shared/categoryPages.js';
import { scriptJson } from './productPage.js';

/** Visible categories with their subcategories and counts (the same shape as the catalogue facets). */
export async function loadCategoryTree(env) {
    const { results } = await env.DB.prepare(
        `SELECT category, subcategory, COUNT(*) AS n FROM products
         WHERE deleted_at IS NULL AND is_hidden = 0
         GROUP BY category, subcategory`
    ).all();
    const byName = new Map();
    for (const row of results || []) {
        const name = String(row.category || '').trim();
        if (!name) continue;
        const entry = byName.get(name) || { name, count: 0, subcategories: [] };
        entry.count += Number(row.n) || 0;
        const sub = String(row.subcategory || '').trim();
        if (sub) entry.subcategories.push({ name: sub, count: Number(row.n) || 0 });
        byName.set(name, entry);
    }
    return [...byName.values()];
}

async function freeDeliveryMiles(env) {
    try {
        const row = await env.DB.prepare('SELECT settings_json FROM site_settings WHERE id = 1').first();
        const miles = Number(JSON.parse(row?.settings_json || '{}').freeDeliveryMiles);
        return Number.isFinite(miles) && miles >= 0 ? miles : 10;
    } catch {
        return 10;
    }
}

/** Title, description, links and structured data for a matched category page. */
export function categoryPageMeta(page, miles) {
    const text = categoryPageText(page, { freeDeliveryMiles: miles });
    const url = categoryUrl(page.category, page.subcategory);
    const crumbs = [
        { name: 'Home', url: `${SITE_ORIGIN}/` },
        { name: page.category, url: categoryUrl(page.category) },
    ];
    if (page.subcategory !== 'All') crumbs.push({ name: page.subcategory, url });
    return {
        ...text,
        url,
        route: { category: page.category, subcategory: page.subcategory },
        breadcrumb: {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })),
        },
    };
}

export async function serveCategoryPage({ request, env, next }) {
    const url = new URL(request.url);
    if (!pathSlugs(url.pathname)) return next();

    let meta = null;
    try {
        const page = findCategoryPage(url.pathname, await loadCategoryTree(env));
        if (page) meta = categoryPageMeta(page, await freeDeliveryMiles(env));
    } catch {
        meta = null;
    }
    if (!meta) return next();

    // The shop page (Pages serves it for any unknown path). Its ETag does not change when
    // the catalogue does, so never answer "not modified" here.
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
        .on('meta[property="og:title"]', set('content', meta.title))
        .on('meta[property="og:description"]', set('content', meta.description))
        .on('meta[property="og:url"]', set('content', meta.url))
        .on('head', {
            element: (el) =>
                void el.append(
                    `<script type="application/json" id="route-data">${scriptJson(meta.route)}</script>` +
                        `<script type="application/ld+json" id="breadcrumb-data">${scriptJson(meta.breadcrumb)}</script>`,
                    { html: true }
                ),
        })
        .transform(page);

    const response = new Response(html.body, { status: 200, headers: html.headers });
    response.headers.delete('ETag');
    response.headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
    return response;
}
