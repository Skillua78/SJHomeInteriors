/**
 * What search engines and link previews are told about a product page (/?product=<id>):
 * title, description, canonical link, picture and schema.org Product data.
 * No Cloudflare APIs here - covered by tests/productPage.test.js.
 */
import { isListingSoldOut } from '../shared/stock.js';
import { SITE_ORIGIN, productUrl } from '../shared/site.js';

function absolute(url) {
    if (typeof url !== 'string' || !url || url.startsWith('data:')) return '';
    return /^https?:\/\//i.test(url) ? url : `${SITE_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

/** Shorten at a word boundary. */
function shorten(text, max) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (clean.length <= max) return clean;
    return `${clean.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}

/** Cheapest way to buy: base price plus the cheapest choice in each option group (same rule as the Merchant feed). */
export function lowestPricePence(basePence, options) {
    const cheapest = new Map();
    for (const { grp, deltaPence } of options) {
        const delta = Number(deltaPence) || 0;
        if (!cheapest.has(grp) || delta < cheapest.get(grp)) cheapest.set(grp, delta);
    }
    return [...cheapest.values()].reduce((sum, delta) => sum + delta, basePence);
}

/**
 * @param product { id, name, description, category, subcategory, pricePence, stock, images,
 *                  colors, priceNeedsReview, rating: { average, count } | null }
 * @param options [{ grp, deltaPence }]
 */
export function productPageMeta(product, options = []) {
    const url = productUrl(product.id);
    const images = [...new Set((product.images || []).map(absolute).filter(Boolean))];
    const pence = lowestPricePence(product.pricePence, options);
    const description = shorten(product.description || `${product.name} from our Maltby furniture showroom.`, 160);

    const data = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        '@id': url,
        name: product.name,
        description: shorten(product.description || product.name, 5000),
        sku: product.id,
        url,
        category: [product.category, product.subcategory].filter(Boolean).join(' > '),
        brand: { '@type': 'Brand', name: 'S&J Home Interiors' },
    };
    if (images.length) data.image = images.slice(0, 10);
    if (product.colors?.length) data.color = product.colors.slice(0, 3).join('/');
    // An estimated price is never published as an offer.
    if (pence > 0 && !product.priceNeedsReview) {
        data.offers = {
            '@type': 'Offer',
            url,
            priceCurrency: 'GBP',
            price: (pence / 100).toFixed(2),
            availability: `https://schema.org/${isListingSoldOut(product) ? 'OutOfStock' : 'InStock'}`,
            itemCondition: 'https://schema.org/NewCondition',
        };
    }
    if (product.rating?.count > 0) {
        data.aggregateRating = {
            '@type': 'AggregateRating',
            ratingValue: product.rating.average,
            reviewCount: product.rating.count,
        };
    }

    return { url, title: `${product.name} | S&J Home Interiors`, name: product.name, description, image: images[0] || '', data };
}

/** JSON that is safe inside a <script> tag. */
export const scriptJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
