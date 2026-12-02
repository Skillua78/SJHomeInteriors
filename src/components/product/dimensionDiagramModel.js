/**
 * Pure helpers for the product dimension infographic:
 * - Maps category / subcategory / product name to a specific furniture blueprint shape
 * - Parses structuredDimensions, custom notes, and legacyDimensions into labeled callouts
 *   for each physical axis (horizontal, vertical, depth, seat height, sleeping area, etc.)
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

/** Resolve which blueprint silhouette best matches a product's category, subcategory, and name. */
export function resolveFurnitureShape(category = '', subcategory = '', productName = '') {
    const cat = String(category || '').toLowerCase();
    const sub = String(subcategory || '').toLowerCase();
    const name = String(productName || '').toLowerCase();
    const text = `${sub} ${name}`;

    // Outdoor first so "Garden Sofa Sets" and "Egg Chairs" match outdoor silhouettes
    if (cat.includes('outdoor') || text.includes('garden') || text.includes('patio') || text.includes('egg chair')) {
        if (text.includes('egg')) return 'outdoor-egg';
        if (text.includes('dining') || text.includes('patio') || text.includes('bistro')) return 'outdoor-dining';
        return 'outdoor-sofa';
    }

    // Sofas
    if (cat.includes('sofa') || sub.includes('sofa') || sub.includes('recliner') || sub.includes('armchair')) {
        if (text.includes('u-shape') || text.includes('u shape')) return 'sofa-u-shape';
        if (text.includes('3+2') || text.includes('3 + 2') || text.includes('3 & 2') || text.includes('sofa set')) {
            return 'sofa-3-plus-2';
        }
        if (text.includes('corner') || text.includes('l-shape') || text.includes('l shape') || text.includes('chaise')) {
            return 'sofa-corner';
        }
        if (text.includes('sofa bed') || text.includes('sofabed') || text.includes('sleeper')) return 'sofa-bed';
        if (text.includes('recliner') || text.includes('reclining')) return 'sofa-recliner';
        if (text.includes('armchair') || text.includes('1 seater') || text.includes('1-seater')) return 'sofa-armchair';
        return 'sofa-standard';
    }

    // Beds & Mattresses
    if (cat.includes('bed') || sub.includes('bed') || sub.includes('mattress') || name.includes('mattress')) {
        if (sub.includes('mattress') || (name.includes('mattress') && !name.includes('bed'))) return 'bed-mattress';
        if (text.includes('ottoman') || text.includes('gas-lift') || text.includes('gas lift')) return 'bed-ottoman';
        if (text.includes('wingback')) return 'bed-wingback';
        if (text.includes('divan')) return 'bed-divan';
        return 'bed-frame';
    }

    // Tables
    if (cat.includes('table') || sub.includes('table') || sub.includes('dining set')) {
        if (sub.includes('dining set') || text.includes('dining set') || text.includes('with chairs')) {
            return 'table-dining-set';
        }
        if (text.includes('coffee')) return 'table-coffee';
        if (text.includes('console')) return 'table-console';
        if (text.includes('side') || text.includes('lamp') || text.includes('bedside') || text.includes('nest')) {
            return 'table-side';
        }
        return 'table-dining';
    }

    // Chairs
    if (cat.includes('chair') || sub.includes('chair') || sub.includes('stool')) {
        if (text.includes('bar stool') || text.includes('stool')) return 'chair-bar-stool';
        if (text.includes('office') || text.includes('desk chair') || text.includes('swivel')) return 'chair-office';
        if (text.includes('accent') || text.includes('tub') || text.includes('lounge') || text.includes('armchair')) {
            return 'chair-accent';
        }
        return 'chair-dining';
    }

    // Wardrobes
    if (cat.includes('wardrobe') || sub.includes('wardrobe') || sub.includes('bedroom set')) {
        if (text.includes('bedroom set')) return 'wardrobe-bedroom-set';
        if (text.includes('mirror')) return 'wardrobe-mirrored';
        if (text.includes('sliding')) return 'wardrobe-sliding';
        return 'wardrobe-hinged';
    }

    // Cabinets & Storage
    if (
        cat.includes('cabinet') ||
        cat.includes('storage') ||
        sub.includes('sideboard') ||
        sub.includes('tv unit') ||
        sub.includes('drawer') ||
        sub.includes('bookcase')
    ) {
        if (text.includes('tv') || text.includes('media')) return 'cabinet-tv';
        if (text.includes('chest') || text.includes('drawer')) return 'cabinet-chest';
        if (text.includes('bookcase') || text.includes('bookshelf') || text.includes('shelving')) {
            return 'cabinet-bookcase';
        }
        if (text.includes('display') || text.includes('vitrine') || text.includes('glass cabinet')) {
            return 'cabinet-display';
        }
        return 'cabinet-sideboard';
    }

    return 'generic-box';
}

/** Shorten a dual measurement like "205 cm (6ft 9in)" to "205 cm" for tight SVG arrows. */
export function compactMeasure(raw) {
    const clean = String(raw || '').trim();
    if (!clean) return '';
    // Keep up to the first parenthetical if the string is long
    const short = clean.replace(/\s*\([^)]*\)\s*/g, '').trim();
    return short.length <= 22 ? short : short.slice(0, 20).trimEnd() + '…';
}

function matchValue(text, regex) {
    const m = String(text || '').match(regex);
    return m ? m[1].trim() : '';
}

/**
 * Parse raw dimension text (legacyDimensions or custom note) for named measurements.
 * Handles formats like:
 *   "Length: 326 cm (10ft 8in) | Width: 166 cm (5ft 5in) | Depth: 94 cm (3ft 1in)"
 *   "H 75cm x W 200cm x D 90cm"
 *   "Seat Height: 45 cm (18in)"
 *   "Sleeping Area: 263 × 117 cm"
 */
function parseExtraMeasures(text) {
    const src = String(text || '');
    const out = {};

    out.length = matchValue(src, /(?:^|[|,•;\n])\s*(?:length|l)\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?\s*(?:cm|mm|m|in|ft|")(?:\s*\([^)]*\))?)/i);
    out.width = matchValue(src, /(?:^|[|,•;\n])\s*(?:width|w)\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?\s*(?:cm|mm|m|in|ft|")(?:\s*\([^)]*\))?)/i);
    out.depth = matchValue(src, /(?:^|[|,•;\n])\s*(?:depth|d)\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?\s*(?:cm|mm|m|in|ft|")(?:\s*\([^)]*\))?)/i);
    out.height = matchValue(src, /(?:^|[|,•;\n])\s*(?:height|h)\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?\s*(?:cm|mm|m|in|ft|")(?:\s*\([^)]*\))?)/i);

    // Compact "H 75cm x W 200cm x D 90cm" pattern
    if (!out.height) out.height = matchValue(src, /\bH\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?\s*(?:cm|mm|in|ft|"))/i);
    if (!out.width) out.width = matchValue(src, /\bW\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?\s*(?:cm|mm|in|ft|"))/i);
    if (!out.depth) out.depth = matchValue(src, /\bD\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?\s*(?:cm|mm|in|ft|"))/i);

    out.seatHeight = matchValue(
        src,
        /(?:seat\s*height|floor\s*to\s*seat)\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?\s*(?:cm|mm|in|")(?:\s*\([^)]*\))?)/i
    );
    out.seatWidth = matchValue(
        src,
        /seat\s*width\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?\s*(?:cm|mm|in|")(?:\s*\([^)]*\))?)/i
    );
    out.seatDepth = matchValue(
        src,
        /seat\s*depth\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?\s*(?:cm|mm|in|")(?:\s*\([^)]*\))?)/i
    );
    out.sleepingArea = matchValue(
        src,
        /sleeping\s*area\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?\s*[×x]\s*[0-9]+(?:\.[0-9]+)?\s*(?:cm|mm|in)?)/i
    );
    out.storageDepth = matchValue(
        src,
        /(?:storage\s*depth|underbed\s*storage)\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?\s*(?:cm|mm|in|")(?:\s*\([^)]*\))?)/i
    );
    out.threeSeater = matchValue(src, /3\s*-?\s*seat(?:er)?[^:\n|]*[:]\s*([^\n|]+)/i);
    out.twoSeater = matchValue(src, /2\s*-?\s*seat(?:er)?[^:\n|]*[:]\s*([^\n|]+)/i);

    return out;
}

/**
 * Map the product's available measurements onto the physical axes of the chosen blueprint:
 * - primaryWidth:  horizontal front span (e.g. sofa width, table length, wardrobe width, bed width)
 * - primaryHeight: vertical elevation height (e.g. sofa height, headboard height, wardrobe height, table height)
 * - sideDepth:     front-to-back depth (or bed length / chaise depth)
 * Plus optional detail callouts: seatHeight, seatWidth, seatDepth, sleepingArea, storageDepth,
 * threeSeater, twoSeater.
 */
export function extractDiagramMetrics({
    length = '',
    width = '',
    depth = '',
    custom = '',
    legacyDimensions = [],
    shape = 'generic-box',
} = {}) {
    const legacyText = Array.isArray(legacyDimensions) ? legacyDimensions.join('\n') : '';
    const extra = parseExtraMeasures(`${custom || ''}\n${legacyText}`);

    const rawLength = String(length || extra.length || '').trim();
    const rawWidth = String(width || extra.width || '').trim();
    const rawDepth = String(depth || extra.depth || extra.height || '').trim();

    let primaryWidth = '';
    let primaryHeight = '';
    let sideDepth = '';
    let primaryWidthLabel = 'Width';
    let primaryHeightLabel = 'Height';
    let sideDepthLabel = 'Depth';

    if (shape.startsWith('wardrobe-') || shape === 'cabinet-bookcase' || shape === 'cabinet-display') {
        // Tall storage: length = height (e.g. 215 cm), width = width (e.g. 180 cm), depth = depth (e.g. 62 cm)
        primaryWidth = rawWidth;
        primaryHeight = extra.height || rawLength;
        sideDepth = rawDepth;
    } else if (shape === 'bed-mattress') {
        // Mattress: length (e.g. 200 cm), width (e.g. 150 cm), depth = thickness (e.g. 25 cm)
        primaryWidth = rawWidth;
        sideDepth = rawLength;
        primaryHeight = rawDepth;
        sideDepthLabel = 'Length';
        primaryHeightLabel = 'Depth';
    } else if (shape.startsWith('bed-')) {
        // Beds: width = headboard width (e.g. 148 cm), length = overall bed length (e.g. 205 cm), depth = headboard height (e.g. 137 cm)
        primaryWidth = rawWidth;
        sideDepth = rawLength;
        primaryHeight = extra.height || rawDepth;
        sideDepthLabel = 'Length';
        primaryHeightLabel = 'Headboard H';
    } else if (shape.startsWith('chair-') || shape === 'outdoor-egg') {
        // Chairs: width = chair width, length = front-to-back depth, depth = total height
        primaryWidth = rawWidth;
        sideDepth = rawLength;
        primaryHeight = extra.height || rawDepth;
    } else if (shape.startsWith('table-') || shape.startsWith('cabinet-') || shape === 'outdoor-dining') {
        // Tables / Sideboards / TV Units / Chests: length = horizontal span, width = depth, depth = height
        primaryWidth = rawLength || rawWidth;
        sideDepth = rawLength && rawWidth ? rawWidth : '';
        primaryHeight = extra.height || rawDepth;
        primaryWidthLabel = shape.startsWith('table-') ? 'Length' : 'Width';
    } else {
        // Sofas & outdoor sofa sets: length = overall front width, width = chaise/side depth, depth = height or depth
        primaryWidth = rawLength || rawWidth;
        if (rawLength && rawWidth) {
            sideDepth = rawWidth;
            primaryHeight = extra.height || rawDepth;
        } else {
            sideDepth = extra.depth || rawDepth;
            primaryHeight = extra.height || '';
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
            metrics.sleepingArea ||
            metrics.storageDepth ||
            metrics.threeSeater ||
            metrics.twoSeater
    );

    return { ...metrics, hasAny };
}
