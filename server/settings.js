/**
 * Site settings: defaults, loading and strict validation of admin input.
 */
import { cleanText, HttpError } from './http.js';
import { planImages } from './media.js';
import { normaliseBands } from '../shared/delivery.js';
import { DEFAULT_SHOP_SORTS, normaliseShopSorts } from '../shared/sorts.js';

export const DEFAULT_SITE_SETTINGS = {
    phone: '07830 141250',
    email: 'info@sjhomeinteriors.co.uk',
    address: '62 High Street, Maltby, Rotherham, S66 8JE',
    openingHours: 'Mon–Sat: 10:00 AM – 5:00 PM | Sun: 11:00 AM – 4:00 PM',
    facebookUrl: '',
    whatsappNumber: '',
    announcementText: 'Sofas, beds, dining and more · Visit our Maltby showroom 7 days a week',
    heroBadge: 'Furniture showroom in Maltby · Open 7 days',
    heroTitle: 'Great furniture for every room, at prices that make sense',
    heroSubtitle:
        'Sofas, beds, mattresses, dining sets and wardrobes, all under one roof. We choose pieces that are well made and comfortable to live with, and keep the prices fair. Pop in and try them, or order online for local delivery.',
    heroImages: [
        '/showroom/20261114_145358.jpg',
        '/showroom/20261114_145431.jpg',
        '/showroom/20261114_164343.jpg',
        '/showroom/20261114_145511.jpg',
        '/showroom/20261114_145143.jpg',
    ],
    catalogSubtitle: 'Showroom & Online Collection',
    catalogTitle: 'Explore Our Furniture',
    showAssemblyHighlight: true,
    showHomeReviews: true,
    // Which sorts the shop's Sort menu offers (shared/sorts.js); the first is the default.
    shopSorts: DEFAULT_SHOP_SORTS,
    assemblyTitle: 'Two-Person Delivery & Assembly',
    assemblySubtitle: 'Free local delivery · assembly available',
    // Delivery: free within freeDeliveryMiles of storePostcode, otherwise defaultDeliveryFee
    // plus the extra of the furthest deliveryBands entry reached (shared/delivery.js).
    defaultDeliveryFee: 50,
    freeDeliveryMiles: 10,
    deliveryBands: [],
    storePostcode: 'S66 8JE',
    // Assembly: optional extra the customer can add at checkout (per order).
    assemblyFee: 50,
    customCategories: {},
    removedCategories: [],
    customColors: {},
    removedColors: [],
    customFabricImages: {},
    savedPresets: {
        fabrics: [],
        removedFabrics: [],
        sizes: [],
        removedSizes: [],
        mattresses: [],
        removedMattresses: [],
        liftOptions: [],
        removedLiftOptions: [],
    },
    paymentEnabled: true,
    paymentMaintenanceMessage:
        'Payment section currently under maintenance. Please contact us directly to place your order or arrange showroom payment.',
    allowCardPayment: true,
    allowKlarna: true,
    allowCashOnDelivery: true,
    allowShowroomPayment: true,
    allowBankTransfer: false,
    bankAccountName: '',
    bankSortCode: '',
    bankAccountNumber: '',
    bankPayLink: '',
    bankTransferInstructions: '',
    // Promotion banner (e.g. Black Friday). Hidden automatically once promoEndDate has passed.
    promoEnabled: false,
    promoText: 'Black Friday Showroom Event',
    promoEndDate: '',
    promoDiscountPercent: 0,
};

/** Only sent to administrators, and to a customer who has just placed a bank transfer order. */
export const BANK_KEYS = [
    'bankAccountName',
    'bankSortCode',
    'bankAccountNumber',
    'bankPayLink',
    'bankTransferInstructions',
];

/** Settings any visitor may see. */
export function publicSettings(settings) {
    const out = { ...settings };
    for (const key of BANK_KEYS) delete out[key];
    return out;
}

/** What a customer needs to pay by bank transfer. */
export function bankDetails(settings) {
    return {
        accountName: settings.bankAccountName || '',
        sortCode: settings.bankSortCode || '',
        accountNumber: settings.bankAccountNumber || '',
        payLink: settings.bankPayLink || '',
        note: settings.bankTransferInstructions || '',
    };
}

/**
 * Clean the bank details an admin entered. A field missing from the request keeps its saved
 * value, so a browser that never received the details cannot wipe them by saving settings.
 */
export function sanitizeBank(body, current) {
    const pick = (key) => (body[key] === undefined ? current[key] : body[key]);
    const sortDigits = cleanText(pick('bankSortCode'), 20).replace(/\D/g, '');
    if (sortDigits && sortDigits.length !== 6) throw new HttpError(400, 'The bank sort code must have 6 digits.');
    const accountNumber = cleanText(pick('bankAccountNumber'), 20).replace(/\D/g, '');
    if (accountNumber && accountNumber.length !== 8) {
        throw new HttpError(400, 'The bank account number must have 8 digits.');
    }
    // Links copied from an app can pick up spaces, which break them.
    const rawLink = cleanText(pick('bankPayLink'), 300).replace(/\s+/g, '');
    const payLink = httpsUrl(rawLink);
    if (rawLink && !payLink) throw new HttpError(400, 'The bank payment link must start with https://');
    return {
        bankAccountName: cleanText(pick('bankAccountName'), 100),
        bankSortCode: sortDigits.replace(/(\d\d)(\d\d)(\d\d)/, '$1-$2-$3'),
        bankAccountNumber: accountNumber,
        bankPayLink: payLink,
        bankTransferInstructions: cleanText(pick('bankTransferInstructions'), 500),
    };
}

const PRESET_KEYS = Object.keys(DEFAULT_SITE_SETTINGS.savedPresets);

function stringList(value, maxItems, maxLen) {
    if (!Array.isArray(value)) return [];
    const out = [];
    for (const item of value) {
        const clean = cleanText(item, maxLen);
        if (clean && !out.includes(clean)) out.push(clean);
        if (out.length >= maxItems) break;
    }
    return out;
}

function plainObject(value) {
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function httpsUrl(value, max = 300) {
    const raw = cleanText(value, max);
    if (!raw) return '';
    try {
        const parsed = new URL(raw);
        return parsed.protocol === 'https:' ? parsed.toString() : '';
    } catch {
        return '';
    }
}

/** An ISO date-time string, or '' when missing or not a real date. */
function validDateTime(value) {
    const raw = cleanText(value, 40);
    if (!raw) return '';
    const time = Date.parse(raw);
    return Number.isFinite(time) ? new Date(time).toISOString() : '';
}

function bool(value, fallback) {
    return value === undefined || value === null ? fallback : Boolean(value);
}

function text(body, key, max) {
    return cleanText(body[key] ?? DEFAULT_SITE_SETTINGS[key], max);
}

export async function loadSettings(env) {
    let stored = {};
    try {
        const row = await env.DB.prepare('SELECT settings_json FROM site_settings WHERE id = 1').first();
        if (row?.settings_json) stored = plainObject(JSON.parse(row.settings_json));
    } catch {
        stored = {};
    }

    const merged = { ...DEFAULT_SITE_SETTINGS, ...stored };
    merged.savedPresets = { ...DEFAULT_SITE_SETTINGS.savedPresets, ...plainObject(stored.savedPresets) };

    // Values saved before validation existed are re-checked on the way out.
    merged.facebookUrl = httpsUrl(merged.facebookUrl);

    // Wording from earlier charging rules no longer applies.
    if (/included free|per item|per order/i.test(String(merged.assemblySubtitle || ''))) {
        merged.assemblySubtitle = DEFAULT_SITE_SETTINGS.assemblySubtitle;
    }

    // Legacy: slideshow pictures stored inline as data-URLs -> move to media rows once.
    if (Array.isArray(stored.heroImages) && stored.heroImages.some((u) => String(u).startsWith('data:'))) {
        const { urls, statements } = await planImages(env, 'site', 'hero', stored.heroImages, 10);
        merged.heroImages = urls.length ? urls : DEFAULT_SITE_SETTINGS.heroImages;
        statements.push(
            env.DB.prepare('UPDATE site_settings SET settings_json = ? WHERE id = 1').bind(
                JSON.stringify({ ...stored, heroImages: merged.heroImages })
            )
        );
        await env.DB.batch(statements);
    }

    return merged;
}

/** Default assembly fee (pence) for products without their own. */
export function assemblyFeePence(settings) {
    const pounds = Number(settings?.assemblyFee);
    return Number.isFinite(pounds) && pounds >= 0 ? Math.round(pounds * 100) : 5000;
}

function money(value, fallback, max = 2000) {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 100) / 100 : fallback;
}

/** Validate an admin settings payload. Returns { settings, statements }. */
export async function sanitizeSettings(env, body) {
    const statements = [];

    const hero = await planImages(env, 'site', 'hero', body.heroImages, 10);
    statements.push(...hero.statements);

    // One optional picture for the promotion (an upload or an https link).
    const promoImage = await planImages(env, 'site', 'promo', body.promoImage ? [body.promoImage] : [], 1);
    statements.push(...promoImage.statements);
    const hex = (value) => (/^#[0-9a-f]{6}$/i.test(String(value || '')) ? String(value).toLowerCase() : '');

    const customColors = {};
    for (const [name, hex] of Object.entries(plainObject(body.customColors)).slice(0, 300)) {
        const cleanName = cleanText(name, 40);
        if (cleanName && /^#[0-9a-fA-F]{6}$/.test(String(hex))) customColors[cleanName] = String(hex);
    }

    const customCategories = {};
    for (const [name, subs] of Object.entries(plainObject(body.customCategories)).slice(0, 60)) {
        const cleanName = cleanText(name, 40);
        if (cleanName) customCategories[cleanName] = stringList(subs, 40, 40);
    }

    const rawPresets = plainObject(body.savedPresets);
    const savedPresets = {};
    for (const key of PRESET_KEYS) savedPresets[key] = stringList(rawPresets[key], 100, 80);

    // Optional per-fabric swatch charts.
    const customFabricImages = {};
    const fabricEntries = Object.entries(plainObject(body.customFabricImages)).slice(0, 40);
    if (fabricEntries.length) {
        const planned = await planImages(
            env,
            'site',
            'fabric',
            fabricEntries.map(([, url]) => url),
            40
        );
        statements.push(...planned.statements);
        // planImages drops invalid entries, so only map when every image survived.
        if (planned.urls.length === fabricEntries.length) {
            fabricEntries.forEach(([name], idx) => {
                const cleanName = cleanText(name, 80);
                if (cleanName) customFabricImages[cleanName] = planned.urls[idx];
            });
        }
    }

    const fee = Number(body.defaultDeliveryFee);

    const settings = {
        phone: text(body, 'phone', 40),
        email: text(body, 'email', 100),
        address: text(body, 'address', 200),
        openingHours: text(body, 'openingHours', 160),
        facebookUrl: httpsUrl(body.facebookUrl),
        whatsappNumber: /^https?:/i.test(String(body.whatsappNumber || ''))
            ? httpsUrl(body.whatsappNumber)
            : cleanText(body.whatsappNumber, 30).replace(/[^0-9+ ]/g, ''),
        announcementText: text(body, 'announcementText', 200),
        heroBadge: text(body, 'heroBadge', 80),
        heroTitle: text(body, 'heroTitle', 140),
        heroSubtitle: text(body, 'heroSubtitle', 500),
        heroImages: hero.urls.length ? hero.urls : DEFAULT_SITE_SETTINGS.heroImages,
        catalogSubtitle: text(body, 'catalogSubtitle', 80),
        catalogTitle: text(body, 'catalogTitle', 100),
        showAssemblyHighlight: bool(body.showAssemblyHighlight, true),
        showHomeReviews: bool(body.showHomeReviews, true),
        shopSorts: normaliseShopSorts(body.shopSorts),
        assemblyTitle: text(body, 'assemblyTitle', 80),
        assemblySubtitle: text(body, 'assemblySubtitle', 80),
        defaultDeliveryFee: money(fee, DEFAULT_SITE_SETTINGS.defaultDeliveryFee),
        freeDeliveryMiles: money(body.freeDeliveryMiles, DEFAULT_SITE_SETTINGS.freeDeliveryMiles, 1000),
        deliveryBands: normaliseBands(body.deliveryBands),
        storePostcode:
            cleanText(body.storePostcode, 10).toUpperCase() || DEFAULT_SITE_SETTINGS.storePostcode,
        assemblyFee: money(body.assemblyFee, DEFAULT_SITE_SETTINGS.assemblyFee),
        customCategories,
        removedCategories: stringList(body.removedCategories, 100, 40),
        customColors,
        removedColors: stringList(body.removedColors, 300, 40),
        customFabricImages,
        savedPresets,
        paymentEnabled: bool(body.paymentEnabled, true),
        paymentMaintenanceMessage:
            cleanText(body.paymentMaintenanceMessage, 400) ||
            DEFAULT_SITE_SETTINGS.paymentMaintenanceMessage,
        allowCardPayment: bool(body.allowCardPayment, true),
        allowKlarna: bool(body.allowKlarna, true),
        allowCashOnDelivery: bool(body.allowCashOnDelivery, true),
        allowShowroomPayment: bool(body.allowShowroomPayment, true),
        allowBankTransfer: bool(body.allowBankTransfer, false),
        ...sanitizeBank(body, await loadSettings(env)),
        promoEnabled: bool(body.promoEnabled, false),
        promoText: cleanText(body.promoText, 120) || DEFAULT_SITE_SETTINGS.promoText,
        promoEndDate: validDateTime(body.promoEndDate),
        // Look and placement of the promotion (themes in src/utils/promoThemes.js).
        promoTheme: /^[a-z]{3,20}$/.test(String(body.promoTheme || '')) ? body.promoTheme : 'brand',
        promoSubtext: cleanText(body.promoSubtext, 200),
        promoBadge: cleanText(body.promoBadge, 30),
        promoButtonText: cleanText(body.promoButtonText, 30),
        promoImage: promoImage.urls[0] || '',
        promoColor: hex(body.promoColor),
        promoColor2: hex(body.promoColor2),
        promoTextColor: hex(body.promoTextColor),
        promoAccent: hex(body.promoAccent),
        promoShowTop: bool(body.promoShowTop, true),
        promoShowHome: bool(body.promoShowHome, true),
        promoShowProducts: bool(body.promoShowProducts, true),
        // Shown in the footer (UK trading disclosure rules for companies).
        legalName: cleanText(body.legalName, 120),
        companyNumber: cleanText(body.companyNumber, 20).replace(/[^A-Za-z0-9 ]/g, ''),
        registeredOffice: cleanText(body.registeredOffice, 200),
        vatNumber: cleanText(body.vatNumber, 20).replace(/[^A-Za-z0-9 ]/g, ''),
        mapsUrl: httpsUrl(body.mapsUrl),
        promoDiscountPercent: Math.min(90, Math.max(0, Math.round(Number(body.promoDiscountPercent) || 0))),
    };

    if (settings.promoEnabled && !settings.promoEndDate) {
        throw new HttpError(400, 'Set the date the promotion really ends before switching the banner on.');
    }

    statements.push(
        env.DB.prepare(
            `INSERT INTO site_settings (id, settings_json, updated_at)
             VALUES (1, ?, CURRENT_TIMESTAMP)
             ON CONFLICT(id) DO UPDATE SET
               settings_json = excluded.settings_json,
               updated_at = CURRENT_TIMESTAMP`
        ).bind(JSON.stringify(settings))
    );

    return { settings, statements };
}

/** Which payment methods the checkout may offer right now. */
export function paymentOptions(env, settings) {
    const stripeReady = Boolean(env.STRIPE_SECRET_KEY);
    return {
        card: stripeReady && settings.allowCardPayment !== false,
        klarna: stripeReady && settings.allowKlarna !== false,
        cod: settings.allowCashOnDelivery !== false,
        showroom: settings.allowShowroomPayment !== false,
        bacs: Boolean(settings.allowBankTransfer),
    };
}
