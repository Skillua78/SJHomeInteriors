/** Shareable link that opens a product straight away (also listed in /sitemap.xml). */
export function productLink(id) {
    return `${window.location.origin}/?product=${encodeURIComponent(id)}`;
}

/** The product id in the address bar, if any. */
export function productIdFromUrl() {
    return new URLSearchParams(window.location.search).get('product') || '';
}

const BASE_TITLE = document.title;

/** Keep the address bar and tab title in step with the product being viewed. */
export function syncProductUrl(product) {
    const params = new URLSearchParams(window.location.search);
    if (product?.id) params.set('product', product.id);
    else params.delete('product');
    const search = params.toString();
    const next = `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`;
    if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
        window.history.replaceState(window.history.state, '', next);
    }
    document.title = product?.name ? `${product.name} | S&J Home Interiors` : BASE_TITLE;
}
