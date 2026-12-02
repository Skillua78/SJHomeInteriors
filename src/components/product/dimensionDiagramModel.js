/**
 * Pure helpers for the product dimension infographic:
 * - Maps category / subcategory / product name to a specific furniture blueprint shape
 * - Parses structuredDimensions (length, width, depth, height), custom notes, and legacyDimensions
 *   into labeled callouts for each physical axis, leaving unavailable measurements blank.
 */

export const SHAPE_LABELS = {
    'sofa-u-shape': 'U-Shape Sofa',
    'sofa-corner': 'Corner Sofa',
    'sofa-3-plus-2': '3 + 2 Sofa Set',
    'sofa-bed': 'Sofa Bed',
    'sofa-recliner': 'Recliner Sofa',
    'sofa-armchair': 'Armchair',
    'sofa-standard': 'Sofa',
    'bed-ottoman': 'Ottoman Storage Bed',
    'bed-wingback': 'Wingback Bed',
    'bed-divan': 'Divan Bed',
    'bed-mattress': 'Mattress',
    'bed-frame': 'Bed Frame',
    'table-dining-set': 'Dining Set',
    'table-dining': 'Dining Table',
    'table-coffee': 'Coffee Table',
    'table-console': 'Console Table',
    'table-side': 'Side Table',
    'chair-dining': 'Dining Chair',
    'chair-accent': 'Accent Chair',
    'chair-bar-stool': 'Bar Stool',
    'chair-office': 'Office Chair',
    'wardrobe-sliding': 'Sliding Wardrobe',
    'wardrobe-mirrored': 'Mirrored Wardrobe',
    'wardrobe-bedroom-set': 'Bedroom Set',
    'wardrobe-hinged': 'Hinged Wardrobe',
    'cabinet-sideboard': 'Sideboard',
    'cabinet-tv': 'TV Unit',
    'cabinet-chest': 'Chest of Drawers',
    'cabinet-bookcase': 'Bookcase',
    'cabinet-display': 'Display Cabinet',
    'outdoor-sofa': 'Garden Sofa Set',
    'outdoor-dining': 'Patio Dining Set',
    'outdoor-egg': 'Egg Chair',
    'generic-box': 'Furniture Guide',
};

function resolveWardrobeSubtype(text) {
    if (/\bbedroom\s*sets?\b/.test(text) || /\b3\s*piece\b|\b4\s*piece\b/.test(text)) return 'wardrobe-bedroom-set';
    if (/\bmirror/.test(text)) return 'wardrobe-mirrored';
    if (/\bsliding\b/.test(text)) return 'wardrobe-sliding';
    return 'wardrobe-hinged';
}

function resolveSofaSubtype(text) {
    if (/\bu[-\s]?shape\b/.test(text)) return 'sofa-u-shape';
    if (/\b3\s*[+&]\s*2\b|\b3\s*and\s*2\b|\bsofa\s*sets?\b/.test(text)) return 'sofa-3-plus-2';
    if (/\bcorner\b|\bl[-\s]?shape\b|\bchaise\b/.test(text)) return 'sofa-corner';
    if (/\bsofa\s*beds?\b|\bsofabeds?\b|\bsleepers?\b/.test(text)) return 'sofa-bed';
    if (/\breclin/.test(text)) return 'sofa-recliner';
    if (/\barmchairs?\b|\b1[-\s]?seaters?\b/.test(text)) return 'sofa-armchair';
    return 'sofa-standard';
}

function resolveBedSubtype(sub, name, text) {
    if (/\bmattress(?:es)?\b/.test(sub) || (/\bmattress(?:es)?\b/.test(name) && !/\bbeds?\b/.test(name))) {
        return 'bed-mattress';
    }
    if (/\bottoman\b|\bgas[-\s]?lift\b/.test(text)) return 'bed-ottoman';
    if (/\bwingback\b|\bwinged\b/.test(text)) return 'bed-wingback';
    if (/\bdivan\b/.test(text)) return 'bed-divan';
    return 'bed-frame';
}

function resolveTableSubtype(sub, text) {
    if (/\bdining\s*sets?\b|\bwith\s*\d*\s*chairs?\b|\btable\s*(?:and|&|\+)\s*\d*\s*chairs?\b/.test(text)) {
        return 'table-dining-set';
    }
    if (/\bcoffee\b/.test(text)) return 'table-coffee';
    if (/\bconsole\b/.test(text)) return 'table-console';
    if (/\bside\b|\blamp\b|\bbedside\b|\bnest\b/.test(text)) return 'table-side';
    if (/\bdining\b/.test(sub)) return 'table-dining';
    return 'table-dining';
}

function resolveChairSubtype(text) {
    if (/\bbar\s*stools?\b|\bstools?\b/.test(text)) return 'chair-bar-stool';
    if (/\boffice\b|\bdesk\s*chairs?\b|\bswivel\b/.test(text)) return 'chair-office';
    if (/\baccent\b|\btub\b|\blounge\b|\barmchairs?\b|\boccasional\b/.test(text)) return 'chair-accent';
    return 'chair-dining';
}

function resolveCabinetSubtype(text) {
    if (/\btv\b|\bmedia\b/.test(text)) return 'cabinet-tv';
    if (/\bchests?\b|\bdrawers?\b/.test(text)) return 'cabinet-chest';
    if (/\bbookcases?\b|\bbookshel(?:f|ves)\b|\bshelving\b/.test(text)) return 'cabinet-bookcase';
    if (/\bdisplay\b|\bvitrine\b|\bglass\s*cabinets?\b/.test(text)) return 'cabinet-display';
    return 'cabinet-sideboard';
}

function resolveOutdoorSubtype(text) {
    if (/\begg\b/.test(text)) return 'outdoor-egg';
    if (/\bdining\b|\bpatio\b|\bbistro\b/.test(text)) return 'outdoor-dining';
    return 'outdoor-sofa';
}

/**
 * Resolve which blueprint silhouette best matches a product's category, subcategory, and name.
 * Checks explicit `category` FIRST so e.g. "Wardrobes / Bedroom Sets" never falsely matches "Beds" or "Sofas".
 */
export function resolveFurnitureShape(category = '', subcategory = '', productName = '') {
    const cat = String(category || '').trim().toLowerCase();
    const sub = String(subcategory || '').trim().toLowerCase();
    const name = String(productName || '').trim().toLowerCase();
    const text = `${sub} ${name}`.trim();

    // 1. Primary dispatch by explicit category
    if (/\bwardrobes?\b/.test(cat)) return resolveWardrobeSubtype(text);
    if (/\bcabinets?\b|\bstorage\b/.test(cat)) return resolveCabinetSubtype(text);
    if (/\btables?\b|\bdining\b/.test(cat)) return resolveTableSubtype(sub, text);
    if (/\bchairs?\b|\bstools?\b/.test(cat)) return resolveChairSubtype(text);
    if (/\bbeds?\b|\bmattress/.test(cat)) return resolveBedSubtype(sub, name, text);
    if (/\bsofas?\b|\bsettees?\b|\bseating\b/.test(cat)) return resolveSofaSubtype(text);
    if (/\boutdoor\b|\bgarden\b/.test(cat)) return resolveOutdoorSubtype(text);

    // 2. Fallback dispatch by subcategory / product name (word-bounded so "bedroom" never matches "bed")
    if (/\bbedroom\s*sets?\b|\bwardrobes?\b/.test(text)) return resolveWardrobeSubtype(text);
    if (/\begg\s*chairs?\b|\bgarden\b|\bpatio\b/.test(text)) return resolveOutdoorSubtype(text);
    if (/\bmattress(?:es)?\b|\bbeds?\b/.test(text) && !/\bsofa\s*beds?\b|\bsofabeds?\b|\bbedside\b/.test(text)) {
        return resolveBedSubtype(sub, name, text);
    }
    if (/\bsofas?\b|\bsofabeds?\b|\bcorner\b|\bu[-\s]?shape\b|\breclin/.test(text)) return resolveSofaSubtype(text);
    if (/\btables?\b|\bdining\s*sets?\b/.test(text)) return resolveTableSubtype(sub, text);
    if (/\bchairs?\b|\bstools?\b/.test(text)) return resolveChairSubtype(text);
    if (/\bsideboards?\b|\btv\s*units?\b|\bchests?\b|\bbookcases?\b|\bdisplay\s*cabinets?\b/.test(text)) {
        return resolveCabinetSubtype(text);
    }

    return 'generic-box';
}

/** Shorten a dual measurement like "205 cm (6ft 9in)" to "205 cm" for crisp SVG callout arrows. */
export function compactMeasure(raw) {
    const clean = String(raw || '').trim();
    if (!clean) return '';
    const short = clean.replace(/\s*\([^)]*\)\s*/g, '').trim();
    return short.length <= 22 ? short : short.slice(0, 20).trimEnd() + '…';
}

function matchValue(text, regex) {
    const m = String(text || '').match(regex);
    return m ? m[1].trim() : '';
}

const SINGLE_DIM = '([0-9]+(?:\\.[0-9]+)?\\s*(?:cm|mm|m|in|ft|")(?:\\s*\\([^)]*\\))?)';
const AREA_OR_DIM =
    '([0-9]+(?:\\.[0-9]+)?(?:\\s*[×x]\\s*[0-9]+(?:\\.[0-9]+)?)?\\s*(?:cm|mm|m|in|ft|")(?:\\s*\\([^)]*\\))?)';

/**
 * Parse raw dimension text (legacyDimensions or custom note) for named measurements.
 * Handles structured notes such as:
 *   "Reclined depth: 162 cm (5ft 4in) | Headrest up: 108 cm (3ft 7in) | Sleeping area: 188 cm (6ft 2in)"
 *   "Sleeping Area: 263 × 117 cm | Seat Height: 45 cm (18in)"
 *   "H 75cm x W 200cm x D 90cm"
 */
function parseExtraMeasures(text) {
    const src = String(text || '');
    const out = {};

    out.length = matchValue(src, new RegExp(`(?:^|[|,•;\\n])\\s*(?:length|l)\\s*[:=]?\\s*${SINGLE_DIM}`, 'i'));
    out.width = matchValue(src, new RegExp(`(?:^|[|,•;\\n])\\s*(?:width|w)\\s*[:=]?\\s*${SINGLE_DIM}`, 'i'));
    out.depth = matchValue(src, new RegExp(`(?:^|[|,•;\\n])\\s*(?:depth|d)\\s*[:=]?\\s*${SINGLE_DIM}`, 'i'));
    out.height = matchValue(src, new RegExp(`(?:^|[|,•;\\n])\\s*(?:height|h)\\s*[:=]?\\s*${SINGLE_DIM}`, 'i'));

    // Compact "H 75cm x W 200cm x D 90cm" pattern
    if (!out.height) out.height = matchValue(src, /\bH\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?\s*(?:cm|mm|in|ft|"))/i);
    if (!out.width) out.width = matchValue(src, /\bW\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?\s*(?:cm|mm|in|ft|"))/i);
    if (!out.depth) out.depth = matchValue(src, /\bD\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?\s*(?:cm|mm|in|ft|"))/i);

    out.seatHeight = matchValue(src, new RegExp(`(?:seat\\s*height|floor\\s*to\\s*seat)\\s*[:=]?\\s*${SINGLE_DIM}`, 'i'));
    out.seatWidth = matchValue(src, new RegExp(`seat\\s*width\\s*[:=]?\\s*${SINGLE_DIM}`, 'i'));
    out.seatDepth = matchValue(src, new RegExp(`seat\\s*depth\\s*[:=]?\\s*${SINGLE_DIM}`, 'i'));
    out.armHeight = matchValue(src, new RegExp(`arm\\s*height\\s*[:=]?\\s*${SINGLE_DIM}`, 'i'));
    out.reclinedDepth = matchValue(
        src,
        new RegExp(`(?:reclined\\s*depth|extended\\s*depth|reclined)\\s*[:=]?\\s*${SINGLE_DIM}`, 'i')
    );
    out.headrestUp = matchValue(
        src,
        new RegExp(`(?:headrest\\s*up|headrest\\s*raised|height\\s*with\\s*headrest)\\s*[:=]?\\s*${SINGLE_DIM}`, 'i')
    );
    out.sleepingArea = matchValue(
        src,
        new RegExp(`(?:sleeping\\s*area|bed\\s*area|sleeper\\s*area)\\s*[:=]?\\s*${AREA_OR_DIM}`, 'i')
    );
    out.storageDepth = matchValue(
        src,
        new RegExp(`(?:storage\\s*depth|underbed\\s*storage|internal\\s*storage(?:\\s*depth)?)\\s*[:=]?\\s*${SINGLE_DIM}`, 'i')
    );
    out.threeSeater = matchValue(src, /3\s*-?\s*seat(?:er)?[^:\n|]*[:]\s*([^\n|]+)/i);
    out.twoSeater = matchValue(src, /2\s*-?\s*seat(?:er)?[^:\n|]*[:]\s*([^\n|]+)/i);

    return out;
}

/**
 * Map the product's available measurements onto the physical axes of the chosen blueprint.
 * Supports separate `depth` and `height` fields while staying backwards-compatible with legacy
 * products that only recorded `length`, `width`, and `depth`. Missing measurements stay blank.
 */
export function extractDiagramMetrics({
    length = '',
    width = '',
    depth = '',
    height = '',
    custom = '',
    legacyDimensions = [],
    shape = 'generic-box',
} = {}) {
    const legacyText = Array.isArray(legacyDimensions) ? legacyDimensions.join('\n') : '';
    const extra = parseExtraMeasures(`${custom || ''}\n${legacyText}`);

    const rawLength = String(length || extra.length || '').trim();
    const rawWidth = String(width || extra.width || '').trim();
    const rawDepth = String(depth || extra.depth || '').trim();
    const rawHeight = String(height || extra.height || '').trim();

    let primaryWidth = '';
    let primaryHeight = '';
    let sideDepth = '';
    let primaryWidthLabel = 'Width';
    let primaryHeightLabel = 'Height';
    let sideDepthLabel = 'Depth';

    if (shape.startsWith('wardrobe-') || shape === 'cabinet-bookcase' || shape === 'cabinet-display') {
        // Tall storage: width = horizontal width, depth = side depth, height = height (fallback to legacy length)
        primaryWidth = rawWidth;
        sideDepth = rawDepth;
        primaryHeight = rawHeight || rawLength;
    } else if (shape === 'bed-mattress') {
        // Mattress: width = across, length = head-to-foot, thickness = height (legacy: depth)
        primaryWidth = rawWidth;
        sideDepth = rawLength;
        primaryHeight = rawHeight || rawDepth;
        sideDepthLabel = 'Length';
        primaryHeightLabel = 'Depth';
    } else if (shape.startsWith('bed-')) {
        // Beds: width = headboard width, length = bed length, height = headboard height (fallback to legacy depth)
        primaryWidth = rawWidth;
        sideDepth = rawLength;
        primaryHeight = rawHeight || rawDepth;
        sideDepthLabel = 'Length';
        primaryHeightLabel = 'Height';
    } else if (shape.startsWith('chair-') || shape === 'outdoor-egg') {
        // Chairs: width = chair width, depth = front-to-back depth (or legacy length), height = total height (or legacy depth)
        primaryWidth = rawWidth;
        if (rawHeight) {
            sideDepth = rawDepth || rawLength;
            primaryHeight = rawHeight;
        } else {
            sideDepth = rawLength;
            primaryHeight = rawDepth;
        }
    } else if (shape.startsWith('table-') || shape.startsWith('cabinet-') || shape === 'outdoor-dining') {
        // Tables & low cabinets: length/width = horizontal span, depth = front-to-back, height = vertical height
        if (rawHeight) {
            // Older products kept the side-to-side size in "length"; new ones leave length empty.
            primaryWidth = rawLength || rawWidth;
            sideDepth = rawDepth || (rawLength && rawWidth ? rawWidth : '');
            primaryHeight = rawHeight;
        } else {
            // Legacy: length = long side, width = front to back, depth = height
            primaryWidth = rawLength || rawWidth;
            sideDepth = rawLength && rawWidth ? rawWidth : '';
            primaryHeight = rawDepth;
        }
    } else {
        // Sofas & outdoor sofa sets
        if (rawHeight) {
            // Older products kept the side-to-side size in "length"; new ones leave length empty.
            primaryWidth = rawLength || rawWidth;
            sideDepth = rawDepth || (rawLength && rawWidth ? rawWidth : '');
            primaryHeight = rawHeight;
        } else if (rawLength && rawWidth) {
            // Legacy sofa data where length = width, width = depth, depth = height
            primaryWidth = rawLength;
            sideDepth = rawWidth;
            primaryHeight = rawDepth;
        } else {
            primaryWidth = rawLength || rawWidth;
            sideDepth = rawDepth;
            primaryHeight = '';
        }
        if (shape === 'sofa-u-shape' || shape === 'sofa-corner') {
            sideDepthLabel = 'Chaise Depth';
        }
    }

    const metrics = {
        primaryWidth: compactMeasure(primaryWidth),
        primaryWidthFull: primaryWidth,
        primaryWidthLabel,
        primaryHeight: compactMeasure(primaryHeight),
        primaryHeightFull: primaryHeight,
        primaryHeightLabel,
        sideDepth: compactMeasure(sideDepth),
        sideDepthFull: sideDepth,
        sideDepthLabel,
        seatHeight: compactMeasure(extra.seatHeight),
        seatWidth: compactMeasure(extra.seatWidth),
        seatDepth: compactMeasure(extra.seatDepth),
        armHeight: compactMeasure(extra.armHeight),
        reclinedDepth: compactMeasure(extra.reclinedDepth),
        headrestUp: compactMeasure(extra.headrestUp),
        sleepingArea: compactMeasure(extra.sleepingArea),
        storageDepth: compactMeasure(extra.storageDepth),
        threeSeater: compactMeasure(extra.threeSeater),
        twoSeater: compactMeasure(extra.twoSeater),
    };

    const hasAny = Boolean(
        metrics.primaryWidth ||
            metrics.primaryHeight ||
            metrics.sideDepth ||
            metrics.seatHeight ||
            metrics.seatWidth ||
            metrics.seatDepth ||
            metrics.armHeight ||
            metrics.reclinedDepth ||
            metrics.headrestUp ||
            metrics.sleepingArea ||
            metrics.storageDepth ||
            metrics.threeSeater ||
            metrics.twoSeater
    );

    return { ...metrics, hasAny };
}

/**
 * The size boxes shown above the drawing, in the same order and wording as the drawing,
 * so both always agree (W × D × H; beds W × L × H; mattresses W × L × depth).
 */
export function dimensionRows(metrics) {
    return [
        [metrics.primaryWidthLabel, metrics.primaryWidthFull],
        [metrics.sideDepthLabel, metrics.sideDepthFull],
        [metrics.primaryHeightLabel, metrics.primaryHeightFull],
    ].filter(([, value]) => value);
}
