/**
 * The address bar and browser history for the shop's single page:
 *   /?product=<id>  a product open on top of the shop
 *   /?view=<page>   basket, contact or account page
 *   /sofas, /sofas/corner-sofas  a category page (the path; see shared/categoryPages.js)
 * Opening things pushes a history entry, so the phone's Back button closes the
 * product or returns to the previous page instead of leaving the site.
 */
import { SITE_ORIGIN, productUrl } from '../../shared/site.js';
import { categoryPath } from '../../shared/categoryPages.js';

export const HISTORY_VIEWS = ['basket', 'contact', 'auth'];

/** Shareable link that opens a product straight away (also listed in /sitemap.xml). */
export function productLink(id) {
    return `${window.location.origin}/?product=${encodeURIComponent(id)}`;
}

/** The product id in the address bar, if any. */
export function productIdFromUrl() {
    return new URLSearchParams(window.location.search).get('product') || '';
}

/** The page named in the address bar ('home' when none). */
export function viewFromUrl() {
    const view = new URLSearchParams(window.location.search).get('view') || '';
    return HISTORY_VIEWS.includes(view) ? view : 'home';
}

/** The category the server matched for a category page (/sofas), or null. */
export function routeFromPage() {
    try {
        const data = JSON.parse(document.getElementById('route-data')?.textContent || 'null');
        return data?.category ? { category: data.category, subcategory: data.subcategory || 'All' } : null;
    } catch {
        return null;
    }
}

/** Show a category's own address (or / for everything), keeping ?product= and ?view=. */
export function setCategoryPath(category, subcategory) {
    const path = categoryPath(category, subcategory);
    if (path === window.location.pathname) return;
    window.history.replaceState(window.history.state, '', `${path}${window.location.search}`);
}

/**
 * Click handler for a real link that the app handles itself: a plain click stays on the
 * page, while Ctrl/Cmd-click or a middle click still opens the link in a new tab.
 */
export function inAppClick(action) {
    return (e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        action();
    };
}

function urlWith(changes) {
    const params = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
        if (value) params.set(key, value);
        else params.delete(key);
    }
    const search = params.toString();
    return `${window.location.pathname}${search ? `?${search}` : ''}`;
}

/** Add a history entry (Back will undo it). */
export function pushUrl(changes) {
    const next = urlWith(changes);
    if (next !== `${window.location.pathname}${window.location.search}`) window.history.pushState({ sj: true }, '', next);
}

/** Change the address without adding a history entry. */
export function replaceUrl(changes) {
    const next = urlWith(changes);
    if (next !== `${window.location.pathname}${window.location.search}`) {
        window.history.replaceState(window.history.state, '', next);
    }
}

const DEFAULT_TITLE = 'S&J Home Interiors | Furniture Showroom in Maltby, Rotherham';
const VIEW_TITLES = {
    basket: 'Your Basket | S&J Home Interiors',
    contact: 'Maltby Showroom & Customer Care | S&J Home Interiors',
    auth: 'Your Account | S&J Home Interiors',
};

// Title and address of the category page being shown, if any ({ title, url }).
let categoryHead = null;

/** Keep the canonical link on the open product, and drop Product data that belongs to another one. */
function updateHead(product) {
    const url = product?.id ? productUrl(product.id) : categoryHead?.url || `${SITE_ORIGIN}/`;
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
    const data = document.getElementById('product-data');
    if (data && !data.textContent.includes(`"@id":${JSON.stringify(url)}`)) data.remove();
}

/** Tab title and canonical link for the product or page being viewed. */
export function setProductTitle(product, view = 'home') {
    updateHead(product);
    if (product?.name) {
        document.title = `${product.name} | S&J Home Interiors`;
    } else {
        document.title = VIEW_TITLES[view] || categoryHead?.title || DEFAULT_TITLE;
    }
}

/** The category page being shown ({ title, url }, or null for the home page). */
export function setCategoryHead(head, view = 'home') {
    categoryHead = head;
    if (!productIdFromUrl()) setProductTitle(null, view);
}
