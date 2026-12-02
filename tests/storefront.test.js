import { describe, it, expect } from 'vitest';
import {
    whatsAppDigits,
    whatsAppLink,
    productEnquiryMessage,
    promoState,
    toggleCompare,
    pickSimilar,
    MAX_COMPARE,
} from '../src/utils/storefront.js';
import { paymentSummary, trustItems } from '../src/components/TrustBar.jsx';
import { splitColorsAndFinishes } from '../src/utils/colors.js';
import {
    resolveFurnitureShape,
    extractDiagramMetrics,
} from '../src/components/product/dimensionDiagramModel.js';

describe('WhatsApp links', () => {
    it('turns UK numbers into international digits', () => {
        expect(whatsAppDigits('07830 141250')).toBe('447830141250');
        expect(whatsAppDigits('+44 7830 141250')).toBe('447830141250');
        expect(whatsAppDigits('0044 7830 141250')).toBe('447830141250');
        expect(whatsAppDigits('123')).toBe('');
        expect(whatsAppDigits('')).toBe('');
    });

    it('prefers the WhatsApp number, then the phone, then the showroom number', () => {
        expect(whatsAppLink({ whatsappNumber: '07111 222333', phone: '07999 888777' })).toBe(
            'https://wa.me/447111222333'
        );
        expect(whatsAppLink({ whatsappNumber: 'https://wa.me/447000000001' })).toBe('https://wa.me/447000000001');
        expect(whatsAppLink({ phone: '07999 888777' })).toBe('https://wa.me/447999888777');
        expect(whatsAppLink(null)).toBe('https://wa.me/447830141250');
    });

    it('encodes the message so it cannot break out of the link', () => {
        const link = whatsAppLink({}, 'Hi & <b>"there"</b>?');
        expect(link).toBe(`https://wa.me/447830141250?text=${encodeURIComponent('Hi & <b>"there"</b>?')}`);
        expect(link).not.toMatch(/[<>"\s]/);
    });

    it('describes the product and chosen options', () => {
        const msg = productEnquiryMessage({ name: 'Venice Sofa' }, { color: 'Grey', size: '3 Seater' }, 899);
        expect(msg).toBe(
            "Hello SJ Home Interiors, I'm interested in the Venice Sofa (£899.00) - Colour: Grey, Size: 3 Seater. Could you tell me more?"
        );
        expect(productEnquiryMessage({ name: 'Oslo Bed' }, {}, null)).toBe(
            "Hello SJ Home Interiors, I'm interested in the Oslo Bed. Could you tell me more?"
        );
        expect(productEnquiryMessage(null)).toMatch(/question about your furniture/);
    });
});

describe('promotion banner', () => {
    const now = Date.parse('2026-11-20T12:00:00Z');

    it('is hidden when switched off or without a headline', () => {
        expect(promoState({ promoEnabled: false, promoText: 'Sale' }, now)).toBeNull();
        expect(promoState({ promoEnabled: true, promoText: '  ' }, now)).toBeNull();
        expect(promoState(null, now)).toBeNull();
    });

    it('is hidden once the end date has passed', () => {
        expect(promoState({ promoEnabled: true, promoText: 'Sale', promoEndDate: '2026-11-20T11:59:59Z' }, now)).toBeNull();
        expect(promoState({ promoEnabled: true, promoText: 'Sale', promoEndDate: '2026-11-20T12:00:00Z' }, now)).toBeNull();
    });

    it('is hidden without a real end date', () => {
        expect(promoState({ promoEnabled: true, promoText: 'Sale', promoEndDate: '' }, now)).toBeNull();
        expect(promoState({ promoEnabled: true, promoText: 'Sale', promoEndDate: 'soon' }, now)).toBeNull();
    });

    it('splits the time left into days, hours, minutes and seconds', () => {
        const state = promoState(
            { promoEnabled: true, promoText: 'Sale', promoEndDate: '2026-11-22T15:04:05Z' },
            now
        );
        expect(state.parts).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5 });
    });
});

describe('compare list', () => {
    const p = (id) => ({ id, name: id });

    it('adds and removes products', () => {
        const added = toggleCompare([], p('a'));
        expect(added.list.map((x) => x.id)).toEqual(['a']);
        expect(toggleCompare(added.list, p('a')).list).toEqual([]);
    });

    it(`stops at ${MAX_COMPARE} with a message`, () => {
        const full = ['a', 'b', 'c', 'd'].map(p);
        const result = toggleCompare(full, p('e'));
        expect(result.list).toBe(full);
        expect(result.error).toMatch(/up to 4/);
        // Removing still works when full.
        expect(toggleCompare(full, p('b')).list.map((x) => x.id)).toEqual(['a', 'c', 'd']);
    });
});

describe('similar products', () => {
    it('prefers the subcategory, skips the current and hidden products, and limits the count', () => {
        const current = { id: 'x' };
        const sameSub = [{ id: 'x' }, { id: 'a' }, { id: 'h', isHidden: true }];
        const sameCategory = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }, { id: 'e' }];
        expect(pickSimilar(current, sameSub, sameCategory, 4).map((x) => x.id)).toEqual(['a', 'b', 'c', 'd']);
        expect(pickSimilar(current, [], [], 4)).toEqual([]);
    });
});

describe('trust bar', () => {
    it('lists only the payment methods that are switched on', () => {
        expect(paymentSummary({ card: true, klarna: true, cod: true })).toBe('Card, Klarna or pay on delivery');
        expect(paymentSummary({ cod: true })).toBe('Pay on delivery');
        expect(paymentSummary({})).toBe('Pay in our showroom');
    });

    it('mentions the free delivery radius', () => {
        expect(trustItems({ freeDeliveryMiles: 15 })[1].sub).toBe('Free within 15 miles of Maltby');
        expect(trustItems({ freeDeliveryMiles: 0 })[1].sub).toBe('Delivered by our own team');
        expect(trustItems({}).map((i) => i.title)).toHaveLength(4);
    });
});

describe('colour and finish splitting', () => {
    it('separates hardware and surface finishes from selectable colours', () => {
        expect(splitColorsAndFinishes(['Cream', 'Grey', 'Chrome Legs', 'High Gloss'])).toEqual({
            colors: ['Cream', 'Grey'],
            finishes: ['Chrome Legs', 'High Gloss'],
            selectableFinishes: [],
            staticFinishes: ['Chrome Legs', 'High Gloss'],
        });
    });

    it('treats a single hardware tag as a static finish spec rather than a colour choice', () => {
        expect(splitColorsAndFinishes(['Chrome Accents'])).toEqual({
            colors: [],
            finishes: ['Chrome Accents'],
            selectableFinishes: [],
            staticFinishes: ['Chrome Accents'],
        });
    });

    it('keeps multiple surface finishes selectable under Finish when no colours exist', () => {
        expect(splitColorsAndFinishes(['High Gloss', 'Matt', 'Chrome Feet'])).toEqual({
            colors: [],
            finishes: ['High Gloss', 'Matt', 'Chrome Feet'],
            selectableFinishes: ['High Gloss', 'Matt'],
            staticFinishes: ['Chrome Feet'],
        });
    });
});

describe('dimension infographic model', () => {
    it('resolves shapes across all furniture categories and subtypes', () => {
        expect(resolveFurnitureShape('Sofas', 'U-Shape Sofas', 'Luna')).toBe('sofa-u-shape');
        expect(resolveFurnitureShape('Sofas', 'Corner Sofas', 'Rio')).toBe('sofa-corner');
        expect(resolveFurnitureShape('Sofas', '3+2 Sofa Sets', 'Malibu')).toBe('sofa-3-plus-2');
        expect(resolveFurnitureShape('Sofas', 'Sofa Beds', 'Guest')).toBe('sofa-bed');
        expect(resolveFurnitureShape('Sofas', 'Recliners', 'Cinema')).toBe('sofa-recliner');
        expect(resolveFurnitureShape('Sofas', 'Armchairs', 'Accent')).toBe('sofa-armchair');
        expect(resolveFurnitureShape('Beds', 'Ottoman Beds', 'Kensington')).toBe('bed-ottoman');
        expect(resolveFurnitureShape('Beds', 'Mattresses', 'Ortho')).toBe('bed-mattress');
        expect(resolveFurnitureShape('Tables', 'Coffee Tables', 'Marble')).toBe('table-coffee');
        expect(resolveFurnitureShape('Tables', 'Dining Sets', 'Daisy')).toBe('table-dining-set');
        expect(resolveFurnitureShape('Chairs', 'Bar Stools', 'Velvet')).toBe('chair-bar-stool');
        expect(resolveFurnitureShape('Wardrobes', 'Sliding Wardrobes', 'Berlin')).toBe('wardrobe-sliding');
        expect(resolveFurnitureShape('Cabinets', 'TV Units', 'Oak')).toBe('cabinet-tv');
        expect(resolveFurnitureShape('Outdoor', 'Egg Chairs', 'Swing')).toBe('outdoor-egg');
    });

    it('autofills structured and custom dimensions per furniture axis', () => {
        const sofa = extractDiagramMetrics({
            length: '326 cm (10ft 8in)',
            width: '166 cm (5ft 5in)',
            depth: '94 cm (3ft 1in)',
            custom: 'Sleeping Area: 263 × 117 cm | Seat Height: 45 cm (18in)',
            shape: 'sofa-u-shape',
        });
        expect(sofa).toMatchObject({
            hasAny: true,
            primaryWidth: '326 cm',
            sideDepth: '166 cm',
            primaryHeight: '94 cm',
            seatHeight: '45 cm',
            sleepingArea: '263 × 117 cm',
        });

        const wardrobe = extractDiagramMetrics({
            length: '215 cm (7ft 1in)',
            width: '180 cm (5ft 11in)',
            depth: '62 cm (2ft)',
            shape: 'wardrobe-sliding',
        });
        expect(wardrobe).toMatchObject({
            primaryHeight: '215 cm',
            primaryWidth: '180 cm',
            sideDepth: '62 cm',
        });

        const legacyOnly = extractDiagramMetrics({
            legacyDimensions: ['3 Seat Sofa Dimensions: H 75cm x W 200cm x D 90cm'],
            shape: 'sofa-standard',
        });
        expect(legacyOnly).toMatchObject({
            hasAny: true,
            primaryWidth: '200cm',
            sideDepth: '90cm',
            primaryHeight: '75cm',
        });
    });
});
