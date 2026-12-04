/**
 * Product editor form <-> API payload conversion. Pure functions only
 * (see tests/productFormModel.test.js).
 */
import { STANDARD_DELIVERY } from '../../../../shared/delivery.js';
import { sanitizeText, validateSafeImageUrl } from '../../../utils/security';

export const MAX_PHOTOS = 10;
export const VARIATION_FIELDS = ['fabrics', 'sizes', 'mattresses', 'liftOptions'];

const emptyDimension = () => ({ length: '', width: '', depth: '', height: '', custom: '' });

export function emptyForm() {
    return {
        name: '',
        price: '',
        previousPrice: '',
        assemblyFee: '',
        description: '',
        category: '',
        subcategory: '',
        stock: '',
        // { colour: '3' } - text per colour as typed; blank = not tracked, 0 = sold out.
        colorStock: {},
        badge: '',
        delivery: STANDARD_DELIVERY,
        selectedColors: [],
        imageInput: '',
        images: [],
        // Which colour each photo shows, keyed by the photo's URL (survives reordering).
        photoColorMap: {},
        fabrics: [],
        sizes: [],
        mattresses: [],
        liftOptions: [],
        priceDeltas: { fabrics: {}, sizes: {}, mattresses: {}, liftOptions: {} },
        structuredDimensions: { default: emptyDimension(), bySize: {} },
        features: '',
        isPopular: false,
        isTrending: false,
        isHidden: false,
        priceNeedsReview: false,
        adminRef: '',
    };
}

const text = (value) => (value === null || value === undefined ? '' : String(value));

/** Load a full product into the form, for editing or as the basis of a copy. */
export function productToForm(product, { duplicate = false } = {}) {
    const v = product.variations || {};
    const dims = v.structuredDimensions || {
        default: { ...emptyDimension(), custom: (product.dimensions || []).join(', ') },
        bySize: {},
    };
    const gallery =
        Array.isArray(product.images) && product.images.length
            ? product.images
            : product.image
                ? [product.image]
                : [];

    const deltas = {};
    for (const field of VARIATION_FIELDS) deltas[field] = { ...(v.priceDeltas?.[field] || {}) };

    return {
        ...emptyForm(),
        name: duplicate ? `${product.name} (Copy)` : product.name || '',
        price: text(product.price),
        previousPrice: text(product.previousPrice),
        assemblyFee: text(product.assemblyFeeOverride),
        description: product.description || '',
        category: product.category || '',
        subcategory: product.subcategory || '',
        stock: text(product.stock),
        colorStock: Object.fromEntries(
            Object.entries(product.colorStock || {}).map(([colour, n]) => [colour, text(n)])
        ),
        badge: product.badge || '',
        delivery: product.delivery || '',
        selectedColors: [...(product.colors || [])],
        images: [...gallery],
        photoColorMap: Object.fromEntries(
            gallery
                .map((url, i) => [url, (v.photoColors || [])[i] || ''])
                .filter(([, colour]) => colour)
        ),
        fabrics: [...(v.fabrics || [])],
        sizes: [...(v.sizes || [])],
        mattresses: [...(v.mattresses || [])],
        liftOptions: [...(v.liftOptions || [])],
        priceDeltas: deltas,
        structuredDimensions: {
            default: { ...emptyDimension(), ...(dims.default || {}) },
            bySize: JSON.parse(JSON.stringify(dims.bySize || {})),
        },
        features: (product.features || []).join(', '),
        isPopular: Boolean(product.isPopular),
        isTrending: Boolean(product.isTrending),
        isHidden: Boolean(product.isHidden),
        priceNeedsReview: Boolean(product.priceNeedsReview),
        // undefined (not '') when unknown, so saving never wipes a reference it did not load.
        adminRef: typeof product.adminRef === 'string' ? product.adminRef : undefined,
    };
}

function optionalNumber(raw, { integer = false } = {}) {
    const trimmed = text(raw).trim();
    if (trimmed === '') return null;
    const n = integer ? parseInt(trimmed, 10) : parseFloat(trimmed);
    return Number.isNaN(n) || n < 0 ? null : n;
}

/**
 * Validate the form and build the API payload.
 * Returns { ok: true, payload } or { ok: false, error, section }.
 */
export function formToPayload(form, editingId = null) {
    const name = sanitizeText(form.name, 120);
    const price = parseFloat(form.price);

    if (!form.isHidden && form.priceNeedsReview) {
        return {
            ok: false,
            section: 'basics',
            error: 'This price was estimated. Check it and press “Price is correct”, or keep the product hidden.',
        };
    }
    if (!form.isHidden && !(parseFloat(form.price) > 0)) {
        return { ok: false, section: 'basics', error: 'Set a price before showing this product on the website.' };
    }
    if (!name || Number.isNaN(price) || price < 0) {
        return { ok: false, section: 'basics', error: 'Please enter a product title and a valid base price.' };
    }
    if (!form.category) {
        return { ok: false, section: 'basics', error: 'Please choose a furniture category.' };
    }

    const feeText = text(form.assemblyFee).trim();
    if (feeText !== '' && (Number.isNaN(parseFloat(feeText)) || parseFloat(feeText) < 0)) {
        return {
            ok: false,
            section: 'basics',
            error: 'Assembly fee must be a number (0 for none) or left blank for the standard fee.',
        };
    }

    const images = [...form.images];
    const pending = validateSafeImageUrl(text(form.imageInput).trim());
    if (pending && images.length < MAX_PHOTOS) images.push(pending);

    // Only keep price adjustments and per-size dimensions for options that are still selected.
    const priceDeltas = {};
    for (const field of VARIATION_FIELDS) {
        priceDeltas[field] = {};
        for (const option of form[field]) {
            const delta = Number(form.priceDeltas?.[field]?.[option]);
            if (Number.isFinite(delta) && delta !== 0) priceDeltas[field][option] = delta;
        }
    }
    const bySize = {};
    for (const size of form.sizes) {
        const dim = form.structuredDimensions?.bySize?.[size];
        if (dim && Object.values(dim).some(Boolean)) bySize[size] = dim;
    }

    const def = form.structuredDimensions?.default || emptyDimension();
    const dimensions = [];
    const summary = [
        def.length ? `Length: ${def.length}` : '',
        def.width ? `Width: ${def.width}` : '',
        def.depth ? `Depth: ${def.depth}` : '',
        def.height ? `Height: ${def.height}` : '',
    ]
        .filter(Boolean)
        .join(' | ');
    if (summary) dimensions.push(summary);
    if (def.custom) dimensions.push(def.custom);

    const payload = {
        name,
        price,
        previousPrice: optionalNumber(form.previousPrice) || null,
        assemblyFeeOverride: optionalNumber(form.assemblyFee),
        description: sanitizeText(form.description, 4000),
        category: form.category,
        subcategory: form.subcategory || '',
        badge: sanitizeText(form.badge, 40),
        stock: optionalNumber(form.stock, { integer: true }),
        colorStock: Object.fromEntries(
            form.selectedColors
                .map((colour) => [colour, optionalNumber(form.colorStock?.[colour], { integer: true })])
                .filter(([, n]) => n !== null)
        ),
        isPopular: Boolean(form.isPopular),
        isTrending: Boolean(form.isTrending),
        isHidden: Boolean(form.isHidden),
        priceNeedsReview: Boolean(form.priceNeedsReview),
        ...(typeof form.adminRef === 'string' ? { adminRef: sanitizeText(form.adminRef, 500) } : {}),
        delivery: sanitizeText(form.delivery, 60),
        colors: form.selectedColors,
        images,
        dimensions,
        features: form.features
            .split(',')
            .map((f) => sanitizeText(f, 160))
            .filter(Boolean),
        variations: {
            fabrics: form.fabrics,
            sizes: form.sizes,
            mattresses: form.mattresses,
            liftOptions: form.liftOptions,
            priceDeltas,
            structuredDimensions: { default: def, bySize },
            // Only colours the product still offers; '' = photo not tied to a colour.
            photoColors: images.map((url) => {
                const colour = form.photoColorMap?.[url] || '';
                return form.selectedColors.includes(colour) ? colour : '';
            }),
        },
    };
    if (editingId) payload.id = editingId;

    return { ok: true, payload };
}

/** Convert a loaded product back into a payload (used to undo an edit). */
export function productToPayload(product) {
    return formToPayload(productToForm(product), product.id).payload;
}
