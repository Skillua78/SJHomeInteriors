/**
 * Telling colours apart from finishes in a product's combined `colors` list.
 * Shared by the storefront and the API (no browser-only imports here).
 */

const HARDWARE_FINISH_RE =
    /\b(legs?|feet|accents?|trim|handles?|frame|base|hardware|knocker|studs?|castors?|chrome|metal|metallic|steel|brass|wood|wooden|finish)\b/i;
const SURFACE_FINISH_RE =
    /^(high gloss|gloss|matt|matte|satin|lacquered|polished|polished metal|brushed metal|brushed steel|brushed brass|chrome finish|sintered stone|tempered glass|mirrored)$/i;

/** True when a label describes hardware trim or surface sheen rather than a primary colour. */
export function isFinishLabel(label) {
    const clean = String(label || '').trim();
    if (!clean) return false;
    return HARDWARE_FINISH_RE.test(clean) || SURFACE_FINISH_RE.test(clean);
}

/**
 * Split a product's combined `colors` array into true colours vs hardware/surface finishes.
 * When a product has 0 colours and 2+ surface finishes (e.g. ["High Gloss", "Matt"]),
 * `selectableFinishes` exposes them so the customer can still pick a finish under a "Finish" label.
 */
export function splitColorsAndFinishes(items = []) {
    const colors = [];
    const finishes = [];
    for (const raw of Array.isArray(items) ? items : []) {
        const item = String(raw || '').trim();
        if (!item) continue;
        if (isFinishLabel(item)) finishes.push(item);
        else colors.push(item);
    }
    const surfaceChoices = finishes.filter((f) => !HARDWARE_FINISH_RE.test(f));
    const selectableFinishes = colors.length === 0 && surfaceChoices.length > 1 ? surfaceChoices : [];
    const staticFinishes =
        selectableFinishes.length > 0 ? finishes.filter((f) => !selectableFinishes.includes(f)) : finishes;

    return { colors, finishes, selectableFinishes, staticFinishes };
}
