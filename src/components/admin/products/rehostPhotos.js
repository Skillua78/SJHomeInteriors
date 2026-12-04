/**
 * Copy product photos that are linked from other websites (supplier shops) onto this
 * site, so they keep working if that website changes or removes them.
 *
 * Runs in the admin's browser: each photo is downloaded, re-encoded like an upload and
 * saved with the product, which stores it in the site's own image table.
 */
import { formToPayload, productToForm } from './productFormModel';

/** A photo on another website (not this site's /api/img/ or /showroom/ files). */
export function isOutsidePhoto(url, origin) {
    if (typeof url !== 'string' || !/^https:\/\//i.test(url)) return false;
    try {
        return new URL(url).origin !== origin;
    } catch {
        return false;
    }
}

/** Products from the admin export that still have at least one outside photo. */
export function productsWithOutsidePhotos(products, origin) {
    return (products || []).filter((p) => (p.images || []).some((url) => isOutsidePhoto(url, origin)));
}

/**
 * Copy one product's outside photos and save it.
 * @param convert url -> Promise<{ dataUrl } | { error }>
 * @param save payload -> Promise (the normal product update)
 * @returns { copied, failed: string[] } failed photos stay as links
 */
export async function rehostProduct(product, { origin, convert, save }) {
    const images = [];
    const failed = [];
    let copied = 0;
    for (const url of product.images || []) {
        if (!isOutsidePhoto(url, origin)) {
            images.push(url);
            continue;
        }
        // One at a time: decoding many large photos at once can run out of memory.
        // eslint-disable-next-line no-await-in-loop
        const result = await convert(url);
        if (result.dataUrl) {
            images.push(result.dataUrl);
            copied += 1;
        } else {
            images.push(url);
            failed.push(url);
        }
    }
    if (copied === 0) return { copied, failed };

    // Photos are replaced in place, so each keeps the colour it was tagged with.
    const built = formToPayload(productToForm({ ...product, images }), product.id);
    if (!built.ok) throw new Error(built.error);
    await save(built.payload);
    return { copied, failed };
}
