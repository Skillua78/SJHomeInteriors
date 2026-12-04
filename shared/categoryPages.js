/**
 * Category pages: /sofas, /sofas/corner-sofas and so on.
 * The same rules run on the server (title and description for Google) and in the
 * browser (address bar, heading and intro), so both always agree.
 */
import { SITE_ORIGIN } from './site.js';

/** "Corner & Recliners" -> "corner-and-recliners" */
export function categorySlug(name) {
    return String(name || '')
        .toLowerCase()
        .replace(/&/g, ' and ')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

/** Path of a category or subcategory page ('/' for everything). */
export function categoryPath(category, subcategory = 'All') {
    if (!category || category === 'All') return '/';
    const base = `/${categorySlug(category)}`;
    return subcategory && subcategory !== 'All' ? `${base}/${categorySlug(subcategory)}` : base;
}

export const categoryUrl = (category, subcategory) => `${SITE_ORIGIN}${categoryPath(category, subcategory)}`;

/** The slugs in a path, or null if it cannot be a category page (files, /api, too deep). */
export function pathSlugs(pathname) {
    const parts = String(pathname || '')
        .split('/')
        .filter(Boolean);
    if (parts.length === 0 || parts.length > 2) return null;
    if (!parts.every((p) => /^[a-z0-9-]{1,80}$/.test(p))) return null;
    if (['api', 'assets', 'showroom', 'fabrics', 'privacy', 'terms', 'returns'].includes(parts[0])) return null;
    return { category: parts[0], subcategory: parts[1] || '' };
}

/**
 * Match a path against the shop's categories.
 * @param categories [{ name, count, subcategories: [{ name, count }] }] (catalogue facets)
 * @returns { category, subcategory, count, subcategories } or null
 */
export function findCategoryPage(pathname, categories) {
    const slugs = pathSlugs(pathname);
    if (!slugs) return null;
    const category = (categories || []).find((c) => categorySlug(c.name) === slugs.category);
    if (!category) return null;
    const subs = (category.subcategories || []).filter((s) => s.name);
    if (!slugs.subcategory) {
        return { category: category.name, subcategory: 'All', count: category.count, subcategories: subs };
    }
    const sub = subs.find((s) => categorySlug(s.name) === slugs.subcategory);
    if (!sub) return null;
    return { category: category.name, subcategory: sub.name, count: sub.count, subcategories: [] };
}

// "40 sofas"; a single product reads "our sofas" (no "1 sofas").
const plural = (n, word) => (n > 1 ? `${n} ${word}` : `our ${word}`);

/** Heading, browser title, description and intro text for a category page. */
export function categoryPageText(page, { freeDeliveryMiles = 0 } = {}) {
    const heading = page.subcategory !== 'All' ? page.subcategory : page.category;
    const lower = heading.toLowerCase();
    const examples = [...(page.subcategories || [])]
        .sort((a, b) => b.count - a.count)
        .slice(0, 3)
        .map((s) => s.name.toLowerCase());
    const range = examples.length ? `, including ${examples.join(', ').replace(/, ([^,]*)$/, ' and $1')}` : '';
    const delivery =
        freeDeliveryMiles > 0 ? `free delivery within ${freeDeliveryMiles} miles of Maltby` : 'local delivery';
    const intro =
        `${page.count > 1 ? `${page.count} ${lower} to choose from` : `Our ${lower}`}${range}. ` +
        `See them in our Maltby showroom near Rotherham, open 7 days, or order online with ${delivery}.`;
    return {
        heading,
        title: `${heading} in Rotherham & Maltby | S&J Home Interiors`,
        description: `Shop ${plural(page.count, lower)}${range}. Visit our Maltby showroom near Rotherham, open 7 days, or order online with ${delivery}.`.slice(0, 300),
        intro,
    };
}
