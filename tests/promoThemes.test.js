import { describe, it, expect } from 'vitest';
import {
    PROMO_THEMES,
    PROMO_PRESETS,
    promoColours,
    promoBackground,
    contrastRatio,
    promoTextContrast,
} from '../src/utils/promoThemes.js';

describe('promotion themes', () => {
    it('every ready-made theme has readable text (WCAG AA, 4.5:1)', () => {
        for (const [name, theme] of Object.entries(PROMO_THEMES)) {
            expect(promoTextContrast(theme), name).toBeGreaterThanOrEqual(4.5);
        }
    });

    it('uses the admin colours only for the custom theme, ignoring bad values', () => {
        const custom = promoColours({ promoTheme: 'custom', promoColor: '#112233', promoColor2: 'red', promoTextColor: '#ffffff' });
        expect(custom.from).toBe('#112233');
        expect(custom.to).toBe('#112233'); // invalid second colour falls back to the first
        expect(promoColours({ promoTheme: 'christmas', promoColor: '#000000' }).from).toBe(PROMO_THEMES.christmas.from);
        expect(promoColours({ promoTheme: 'nonsense' })).toBe(PROMO_THEMES.brand);
    });

    it('builds a background with the pattern over the gradient', () => {
        expect(promoBackground(PROMO_THEMES.brand)).toBe('linear-gradient(120deg, #1d2a27, #33433f)');
        expect(promoBackground(PROMO_THEMES.christmas)).toMatch(/^radial-gradient.*linear-gradient\(120deg, #6e1717, #a32a2a\)$/);
    });

    it('measures contrast', () => {
        expect(Math.round(contrastRatio('#ffffff', '#000000'))).toBe(21);
        expect(contrastRatio('#777777', '#888888')).toBeLessThan(1.5);
    });
});

describe('seasonal presets', () => {
    const now = new Date(2026, 11, 2, 12, 0); // 2 December 2026

    it('picks the next upcoming end date', () => {
        const end = (id) => new Date(PROMO_PRESETS.find((p) => p.id === id).endDate(now));
        expect(end('christmas').toDateString()).toBe(new Date(2026, 11, 24).toDateString());
        expect(end('newyear').toDateString()).toBe(new Date(2027, 0, 31).toDateString());
        // Black Friday 2026 (27 Nov) has passed: next is 2027's, ending on Cyber Monday.
        expect(end('blackfriday').toDateString()).toBe(new Date(2027, 10, 29).toDateString());
    });

    it('each preset uses a real theme and has the text it needs', () => {
        for (const preset of PROMO_PRESETS) {
            expect(PROMO_THEMES[preset.theme], preset.id).toBeTruthy();
            expect(preset.text && preset.subtext && preset.badge, preset.id).toBeTruthy();
        }
    });
});
