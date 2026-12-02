/**
 * The address bar and browser history for the shop's single page:
 *   /?product=<id>  a product open on top of the shop
 *   /?view=<page>   basket, contact or account page
 * Opening things pushes a history entry, so the phone's Back button closes the
 * product or returns to the previous page instead of leaving the site.
 */
import { SITE_ORIGIN, productUrl } from '../../shared/site.js';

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

/** Keep the canonical link on the open product, and drop Product data that belongs to another one. */
function updateHead(product) {
    const url = product?.id ? productUrl(product.id) : `${SITE_ORIGIN}/`;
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
        document.title = VIEW_TITLES[view] || DEFAULT_TITLE;
    }
}
