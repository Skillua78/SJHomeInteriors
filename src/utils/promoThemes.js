/**
 * Promotion themes and ready-made seasonal promotions.
 *
 * A theme is the look (colours + a light pattern). A preset fills in a whole
 * promotion (theme, headline, message, badge and a sensible end date) that the
 * admin can then edit. Colours are checked for readable contrast.
 */

const dots = (colour) =>
    `radial-gradient(${colour} 1.2px, transparent 1.6px) 0 0 / 22px 22px`;
const stars = (colour) =>
    `radial-gradient(${colour} 1px, transparent 1.4px) 0 0 / 34px 34px, radial-gradient(${colour} 1.4px, transparent 1.8px) 17px 17px / 34px 34px`;

export const PROMO_THEMES = {
    brand: { label: 'Shop colours', from: '#1d2a27', to: '#33433f', text: '#ffffff', accent: '#f0c48e', pattern: '' },
    blackfriday: { label: 'Black Friday', from: '#0b0b0b', to: '#2a2a2a', text: '#ffffff', accent: '#f5c542', pattern: dots('rgba(255,255,255,0.07)') },
    christmas: { label: 'Christmas', from: '#6e1717', to: '#a32a2a', text: '#ffffff', accent: '#f3d27a', pattern: stars('rgba(255,255,255,0.18)') },
    boxingday: { label: 'Boxing Day', from: '#16324f', to: '#24507a', text: '#ffffff', accent: '#f0c48e', pattern: dots('rgba(255,255,255,0.08)') },
    newyear: { label: 'New Year', from: '#0f1b3d', to: '#2a3f7a', text: '#ffffff', accent: '#e9c46a', pattern: stars('rgba(233,196,106,0.25)') },
    spring: { label: 'Spring', from: '#2f5d50', to: '#3f7a68', text: '#ffffff', accent: '#ffd9c7', pattern: dots('rgba(255,255,255,0.08)') },
    summer: { label: 'Summer', from: '#8a4120', to: '#a3502b', text: '#ffffff', accent: '#fff1c9', pattern: dots('rgba(255,255,255,0.1)') },
    custom: { label: 'My own colours', from: '#1d2a27', to: '#1d2a27', text: '#ffffff', accent: '#f0c48e', pattern: '' },
};

const at = (y, m, d, h = 23, min = 59) => new Date(y, m, d, h, min).toISOString();

/** Last Friday of November (Black Friday) in a given year. */
function blackFriday(year) {
    const d = new Date(year, 10, 30);
    while (d.getDay() !== 5) d.setDate(d.getDate() - 1);
    return d;
}

/** The next upcoming end date for each preset (this year, or next year once it has passed). */
function nextEnd(build, now) {
    const year = now.getFullYear();
    const thisYear = build(year);
    return Date.parse(thisYear) > now.getTime() ? thisYear : build(year + 1);
}

export const PROMO_PRESETS = [
    {
        id: 'blackfriday',
        label: 'Black Friday',
        theme: 'blackfriday',
        text: 'Black Friday Showroom Event',
        subtext: 'Our biggest savings of the year, in the showroom and online.',
        badge: 'Black Friday',
        endDate: (now) =>
            nextEnd((y) => {
                const d = blackFriday(y);
                return at(y, 10, d.getDate() + 3); // through Cyber Monday
            }, now),
    },
    {
        id: 'christmas',
        label: 'Christmas',
        theme: 'christmas',
        text: 'Christmas Sale',
        subtext: 'Get the house ready for Christmas with savings across sofas, beds and dining.',
        badge: 'Christmas Sale',
        endDate: (now) => nextEnd((y) => at(y, 11, 24, 16, 0), now),
    },
    {
        id: 'boxingday',
        label: 'Boxing Day',
        theme: 'boxingday',
        text: 'Boxing Day Sale',
        subtext: 'Fresh reductions from Boxing Day, while stocks last.',
        badge: 'Boxing Day Sale',
        endDate: (now) => nextEnd((y) => at(y, 11, 31), now),
    },
    {
        id: 'newyear',
        label: 'New Year',
        theme: 'newyear',
        text: 'New Year Sale',
        subtext: 'New year, new look: start the year with savings on furniture for every room.',
        badge: 'New Year Sale',
        endDate: (now) => nextEnd((y) => at(y, 0, 31), now),
    },
    {
        id: 'spring',
        label: 'Spring',
        theme: 'spring',
        text: 'Spring Refresh',
        subtext: 'Freshen up your home for spring with savings across the showroom.',
        badge: 'Spring Offer',
        endDate: (now) => nextEnd((y) => at(y, 4, 31), now),
    },
    {
        id: 'summer',
        label: 'Summer',
        theme: 'summer',
        text: 'Summer Sale',
        subtext: 'Sunny savings on sofas, beds and dining sets.',
        badge: 'Summer Sale',
        endDate: (now) => nextEnd((y) => at(y, 7, 31), now),
    },
];

const HEX = /^#[0-9a-f]{6}$/i;

/** The colours to use: the chosen theme, or the admin's own colours for 'custom'. */
export function promoColours(settings = {}) {
    const theme = PROMO_THEMES[settings.promoTheme] || PROMO_THEMES.brand;
    if (settings.promoTheme !== 'custom') return theme;
    const pick = (value, fallback) => (HEX.test(String(value || '')) ? value : fallback);
    const from = pick(settings.promoColor, theme.from);
    return {
        ...theme,
        from,
        to: pick(settings.promoColor2, from),
        text: pick(settings.promoTextColor, theme.text),
        accent: pick(settings.promoAccent, theme.accent),
    };
}

/** CSS background for a theme: optional pattern over a gradient. */
export function promoBackground(colours) {
    const gradient = `linear-gradient(120deg, ${colours.from}, ${colours.to})`;
    return colours.pattern ? `${colours.pattern}, ${gradient}` : gradient;
}

/* ---------- contrast (WCAG) ---------- */

function luminance(hex) {
    const [r, g, b] = [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a, b) {
    if (!HEX.test(a) || !HEX.test(b)) return 21;
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
}

/** Lowest contrast between the text colour and either end of the background. */
export function promoTextContrast(colours) {
    return Math.min(contrastRatio(colours.text, colours.from), contrastRatio(colours.text, colours.to));
}
