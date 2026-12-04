/**
 * GET /sitemap.xml - the home page plus a link for every product on the website
 * (hidden and deleted products are left out). Submit it in Google Search Console.
 */
import { loadCategoryTree } from '../server/categoryPage.js';
import { categoryUrl } from '../shared/categoryPages.js';

const xmlEscape = (s) =>
    String(s).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]);

export async function onRequestGet({ request, env }) {
    const origin = new URL(request.url).origin;
    const urls = [
        { loc: `${origin}/`, changefreq: 'daily', priority: '1.0' },
        ...['privacy', 'terms', 'returns'].map((page) => ({ loc: `${origin}/${page}`, changefreq: 'yearly', priority: '0.3' })),
    ];
    try {
        for (const category of await loadCategoryTree(env)) {
            urls.push({ loc: categoryUrl(category.name), changefreq: 'weekly', priority: '0.9' });
            for (const sub of category.subcategories) {
                urls.push({ loc: categoryUrl(category.name, sub.name), changefreq: 'weekly', priority: '0.7' });
            }
        }
        const { results } = await env.DB.prepare(
            `SELECT id, COALESCE(updated_at, created_at) AS changed FROM products
             WHERE deleted_at IS NULL AND is_hidden = 0 ORDER BY created_at DESC LIMIT 5000`
        ).all();
        for (const row of results || []) {
            const lastmod = String(row.changed || '').slice(0, 10);
            urls.push({
                loc: `${origin}/?product=${encodeURIComponent(row.id)}`,
                lastmod: /^\d{4}-\d{2}-\d{2}$/.test(lastmod) ? lastmod : '',
                changefreq: 'weekly',
                priority: '0.8',
            });
        }
    } catch {
        // Database not reachable: still serve the home page entry.
    }
    const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
    .map(
        (u) =>
            `  <url><loc>${xmlEscape(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`
    )
    .join('\n')}
</urlset>
`;
    return new Response(body, {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
    });
}
