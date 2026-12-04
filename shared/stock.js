/**
 * Stock rules shared by the storefront and the API.
 *
 * A product has an optional overall count (`stock`) and an optional count per
 * colour (`colorStock`, e.g. { "Cream": 0, "Grey": 4 }). A colour missing from
 * colorStock is not tracked. 0 always means sold out: it cannot be ordered and
 * customers are offered an enquiry instead.
 */
import { splitColorsAndFinishes } from './colours.js';

const MAX_STOCK = 1_000_000;

/** A whole number 0..MAX_STOCK, or null when blank / not a number. */
export function cleanStockNumber(raw) {
    if (raw === null || raw === undefined || raw === '') return null;
    const n = typeof raw === 'number' ? Math.floor(raw) : parseInt(String(raw).trim(), 10);
    if (!Number.isFinite(n)) return null;
    return Math.min(MAX_STOCK, Math.max(0, n));
}

/**
 * Keep only counts for colours the product actually offers.
 * @param raw     object { colour: count } (anything else gives {})
 * @param colours the product's colour list; when omitted every key is kept
 */
export function cleanColorStock(raw, colours) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const allowed = Array.isArray(colours) ? new Set(colours) : null;
    const out = {};
    for (const [colour, value] of Object.entries(raw)) {
        const name = String(colour).trim().slice(0, 60);
        if (!name || (allowed && !allowed.has(name))) continue;
        const n = cleanStockNumber(value);
        if (n !== null) out[name] = n;
    }
    return out;
}

/** Count for one colour, or null when that colour is not tracked. */
export function colourStockOf(product, colour) {
    if (!colour) return null;
    const map = product?.colorStock;
    if (!map || typeof map !== 'object') return null;
    const n = map[colour];
    return typeof n === 'number' && Number.isFinite(n) ? n : null;
}

export function isColourSoldOut(product, colour) {
    return colourStockOf(product, colour) === 0;
}

/** True when the product as a whole has a count of 0. */
export function isProductSoldOut(product) {
    return product?.stock !== null && product?.stock !== undefined && Number(product.stock) === 0;
}

/**
 * True when nothing can be ordered: the overall count is 0, or every colour the
 * customer can choose from is at 0.
 * @param choices the selectable colours (or finishes) shown to the customer
 */
export function isEntirelySoldOut(product, choices = []) {
    if (isProductSoldOut(product)) return true;
    return choices.length > 0 && choices.every((c) => isColourSoldOut(product, c));
}

/** True when this particular choice cannot be ordered. */
export function isSelectionSoldOut(product, colour) {
    return isProductSoldOut(product) || isColourSoldOut(product, colour);
}

/** First choice that can still be ordered, else the first choice. */
export function firstAvailableChoice(product, choices = []) {
    return choices.find((c) => !isColourSoldOut(product, c)) || choices[0] || '';
}

/**
 * JSON path for one colour key, for SQLite json_* functions. SQLite cannot escape a
 * double quote inside a quoted label, so such names return null (not decremented).
 */
export function colourJsonPath(colour) {
    const name = String(colour || '');
    if (!name || /["\\]/.test(name)) return null;
    return `$."${name}"`;
}

/** The colours (or, failing that, finishes) a customer picks between for this product. */
export function stockChoices(product) {
    const { colors, selectableFinishes } = splitColorsAndFinishes(product?.colors);
    return colors.length > 0 ? colors : selectableFinishes;
}

/** Sold out as a whole, working the choices out from the product's colour list. */
export function isListingSoldOut(product) {
    return isEntirelySoldOut(product, stockChoices(product));
}
