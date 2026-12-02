/** The shop's one public address, used for canonical links wherever the page is served from. */
export const SITE_ORIGIN = 'https://sjhomeinteriors.co.uk';

/** Canonical link of a product (the same form as /sitemap.xml and the Merchant feed). */
export const productUrl = (id) => `${SITE_ORIGIN}/?product=${encodeURIComponent(id)}`;
