import { colorMap } from '../data/products';

const KEYWORDS = [
    [['black'], '#1C1B18'],
    [['navy'], '#1B2A4A'],
    [['blue'], '#2B547E'],
    [['green', 'sage', 'olive'], '#3B5249'],
    [['charcoal', 'dark grey'], '#3E4042'],
    [['grey', 'gray', 'silver'], '#8C8C8C'],
    [['white', 'ivory'], '#F5F5F2'],
    [['cream', 'beige', 'champagne'], '#E6DEC8'],
    [['taupe', 'mink'], '#9E9082'],
    [['brown', 'walnut', 'tan'], '#6B4C35'],
    [['oak', 'wood', 'gold'], '#C8A165'],
    [['pink', 'blush'], '#E3BCBC'],
];

const HEX = /^#[0-9a-fA-F]{6}$/;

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

/** Swatch colour for a finish name: admin-defined, built-in, then a keyword guess. */
export function resolveColorHex(colorName, customColors = {}) {
    if (!colorName) return '#D6D3CD';
    const custom = customColors?.[colorName];
    if (typeof custom === 'string' && HEX.test(custom)) return custom;
    if (colorMap[colorName]) return colorMap[colorName];

    const lower = String(colorName).toLowerCase();
    const exact = Object.keys(colorMap).find((k) => k.toLowerCase() === lower);
    if (exact) return colorMap[exact];

    for (const [words, hex] of KEYWORDS) {
        if (words.some((w) => lower.includes(w))) return hex;
    }
    return '#C2B9AC';
}
