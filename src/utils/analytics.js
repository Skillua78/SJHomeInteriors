/**
 * Google Analytics (GA4) and Google Customer Reviews, loaded only after the visitor
 * accepts analytics cookies in the cookie banner. "Essential only" loads nothing.
 *
 * Purchases are sent as GA4 "purchase" events with item ids that match the
 * Merchant Center feed, so Merchant Center can report sales per product.
 */
import { feedId } from '../../shared/feedId.js';

export const GA_MEASUREMENT_ID = 'G-ZJBVNF3PVT';
const MERCHANT_ID = 5923033362;

const CONSENT_KEY = 'sj_cookie_consent';
/** Current consent version. Choices made before analytics existed ask again. */
export const CONSENT_ALL = 'all-v2';
export const CONSENT_ESSENTIAL = 'essential';
const TRACKED_KEY = 'sj_tracked_orders';

export function readConsent() {
    try {
        return localStorage.getItem(CONSENT_KEY) || '';
    } catch {
        return '';
    }
}

/** True when the banner should ask (no choice yet, or an older "accept" that predates analytics). */
export function needsConsentChoice() {
    const value = readConsent();
    return value !== CONSENT_ALL && value !== CONSENT_ESSENTIAL;
}

export function hasAnalyticsConsent() {
    return readConsent() === CONSENT_ALL;
}

export function saveConsent(value) {
    try {
        localStorage.setItem(CONSENT_KEY, value);
    } catch {
        // Storage blocked: the choice lasts for this page only.
    }
    if (value === CONSENT_ALL) loadAnalytics();
    else revokeAnalytics();
}

/** Reopen the cookie banner (footer "Cookie settings" link). */
export function openCookieSettings() {
    window.dispatchEvent(new Event('sj:open-cookie-settings'));
}

let loaded = false;

function gtag() {
    window.dataLayer = window.dataLayer || [];
    // gtag.js needs the arguments object itself.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments);
}

export function loadAnalytics() {
    if (loaded || typeof window === 'undefined' || !/^G-[A-Z0-9]{6,}$/.test(GA_MEASUREMENT_ID)) return;
    loaded = true;
    window.gtag = gtag;
    gtag('consent', 'default', {
        analytics_storage: 'granted',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
    });
    gtag('js', new Date());
    gtag('config', GA_MEASUREMENT_ID);
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
    document.head.appendChild(script);
}

/** Stop collecting and remove Google Analytics cookies after consent is withdrawn. */
function revokeAnalytics() {
    if (window.gtag) window.gtag('consent', 'update', { analytics_storage: 'denied' });
    const host = window.location.hostname;
    for (const part of document.cookie.split(';')) {
        const name = part.split('=')[0].trim();
        if (name === '_ga' || name.startsWith('_ga_')) {
            for (const domain of ['', `; domain=${host}`, `; domain=.${host.replace(/^www\./, '')}`]) {
                document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
            }
        }
    }
}

function alreadyTracked(orderId) {
    try {
        const list = JSON.parse(localStorage.getItem(TRACKED_KEY) || '[]');
        if (list.includes(orderId)) return true;
        localStorage.setItem(TRACKED_KEY, JSON.stringify([...list, orderId].slice(-20)));
    } catch {
        // Storage blocked: may report a reload twice, which GA de-duplicates by transaction_id.
    }
    return false;
}

/** Send one GA4 purchase event per order (only with consent). */
export function trackPurchase(order) {
    if (!order?.id || !hasAnalyticsConsent()) return;
    loadAnalytics();
    if (!window.gtag || alreadyTracked(order.id)) return;
    window.gtag('event', 'purchase', {
        transaction_id: order.id,
        currency: 'GBP',
        value: Number(order.total) || 0,
        shipping: Number(order.delivery) || 0,
        items: (order.items || []).map((item) => ({
            item_id: item.productId ? feedId(item.productId) : undefined,
            item_name: item.name,
            item_variant: item.label && item.label !== 'Standard' ? item.label : undefined,
            quantity: Number(item.qty) || 1,
            price: item.qty ? Math.round((Number(item.lineTotal) / Number(item.qty)) * 100) / 100 : Number(item.lineTotal) || 0,
        })),
    });
}

function isoDate(daysAhead) {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return d.toISOString().slice(0, 10);
}

/**
 * Google Customer Reviews: offers the customer an optional survey about their order.
 * Google only receives the email if the customer opts in on Google's own dialog.
 */
export function showCustomerReviewsOptIn(order) {
    if (!order?.id || !order.email || !hasAnalyticsConsent()) return;
    const render = () => {
        window.gapi.load('surveyoptin', () => {
            window.gapi.surveyoptin.render({
                merchant_id: MERCHANT_ID,
                order_id: order.id,
                email: order.email,
                delivery_country: 'GB',
                // Our standard estimate is 2–14 days; the survey is sent after this date.
                estimated_delivery_date: isoDate(order.deliveryMethod === 'delivery' ? 14 : 3),
            });
        });
    };
    if (window.gapi?.load) {
        render();
        return;
    }
    window.sjRenderSurveyOptIn = render;
    const script = document.createElement('script');
    script.async = true;
    script.defer = true;
    script.src = 'https://apis.google.com/js/platform.js?onload=sjRenderSurveyOptIn';
    document.head.appendChild(script);
}
