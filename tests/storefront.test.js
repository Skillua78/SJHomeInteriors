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
            "Hello S&J Home Interiors, I'm interested in the Venice Sofa (£899.00) - Colour: Grey, Size: 3 Seater. Could you tell me more?"
        );
        expect(productEnquiryMessage({ name: 'Oslo Bed' }, {}, null)).toBe(
            "Hello S&J Home Interiors, I'm interested in the Oslo Bed. Could you tell me more?"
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
    it('resolves shapes accurately across all furniture categories and subtypes', () => {
        // Sofas
        expect(resolveFurnitureShape('Sofas', 'U-Shape Sofas', 'Luna')).toBe('sofa-u-shape');
        expect(resolveFurnitureShape('Sofas', 'Corner Sofas', 'Rio')).toBe('sofa-corner');
        expect(resolveFurnitureShape('Sofas', 'Corner & Recliners', 'Rio Corner')).toBe('sofa-corner');
        expect(resolveFurnitureShape('Sofas', '3+2 Sofa Sets', 'Malibu')).toBe('sofa-3-plus-2');
        expect(resolveFurnitureShape('Sofas', 'Sofa Beds', 'Guest')).toBe('sofa-bed');
        expect(resolveFurnitureShape('Sofas', 'Recliners', 'Cinema')).toBe('sofa-recliner');
        expect(resolveFurnitureShape('Sofas', 'Armchairs', 'Accent')).toBe('sofa-armchair');
        // Beds & Mattresses
        expect(resolveFurnitureShape('Beds', 'Ottoman Beds', 'Kensington')).toBe('bed-ottoman');
        expect(resolveFurnitureShape('Beds', 'Wingback Beds', 'Mayfair')).toBe('bed-wingback');
        expect(resolveFurnitureShape('Beds', 'Divan Beds', 'Classic')).toBe('bed-divan');
        expect(resolveFurnitureShape('Beds', 'Bed Frames', 'Oak Frame')).toBe('bed-frame');
        expect(resolveFurnitureShape('Beds', 'Mattresses', 'Ortho')).toBe('bed-mattress');
        // Wardrobes (must never match Beds or Sofas even for "Bedroom Sets")
        expect(resolveFurnitureShape('Wardrobes', 'Bedroom Sets', '3 Piece Bedroom Set')).toBe('wardrobe-bedroom-set');
        expect(resolveFurnitureShape('Wardrobes', 'Sliding Wardrobes', 'Berlin')).toBe('wardrobe-sliding');
        expect(resolveFurnitureShape('Wardrobes', 'Mirrored Wardrobes', 'Verona')).toBe('wardrobe-mirrored');
        expect(resolveFurnitureShape('Wardrobes', 'Hinged Wardrobes', 'Classic')).toBe('wardrobe-hinged');
        expect(resolveFurnitureShape('', 'Bedroom Sets', 'Madrid Bedroom Set')).toBe('wardrobe-bedroom-set');
        // Tables, Chairs, Cabinets, Outdoor
        expect(resolveFurnitureShape('Tables', 'Coffee Tables', 'Marble')).toBe('table-coffee');
        expect(resolveFurnitureShape('Tables', 'Console Tables', 'Hallway')).toBe('table-console');
        expect(resolveFurnitureShape('Tables', 'Side Tables', 'Lamp')).toBe('table-side');
        expect(resolveFurnitureShape('Tables', 'Dining Sets', 'Daisy')).toBe('table-dining-set');
        expect(resolveFurnitureShape('Chairs', 'Dining Chairs', 'Mayfair')).toBe('chair-dining');
        expect(resolveFurnitureShape('Chairs', 'Accent Chairs', 'Tub')).toBe('chair-accent');
        expect(resolveFurnitureShape('Chairs', 'Bar Stools', 'Velvet')).toBe('chair-bar-stool');
        expect(resolveFurnitureShape('Chairs', 'Office Chairs', 'Desk')).toBe('chair-office');
        expect(resolveFurnitureShape('Cabinets', 'Sideboards', 'Fluted')).toBe('cabinet-sideboard');
        expect(resolveFurnitureShape('Cabinets', 'TV Units', 'Oak')).toBe('cabinet-tv');
        expect(resolveFurnitureShape('Cabinets', 'Chest of Drawers', '5 Drawer')).toBe('cabinet-chest');
        expect(resolveFurnitureShape('Cabinets', 'Bookcases', 'Tall')).toBe('cabinet-bookcase');
        expect(resolveFurnitureShape('Cabinets', 'Display Cabinets', 'Vitrine')).toBe('cabinet-display');
        expect(resolveFurnitureShape('Outdoor', 'Garden Sofa Sets', 'Rattan')).toBe('outdoor-sofa');
        expect(resolveFurnitureShape('Outdoor', 'Patio Dining', 'Bistro')).toBe('outdoor-dining');
        expect(resolveFurnitureShape('Outdoor', 'Egg Chairs', 'Swing')).toBe('outdoor-egg');
    });

    it('autofills separate depth/height and extended sofa notes while leaving missing fields blank', () => {
        const recliner = extractDiagramMetrics({
            length: '242 cm (7ft 11in)',
            width: '109 cm (3ft 7in)',
            depth: '109 cm (3ft 7in)',
            height: '91 cm (3ft 0in)',
            custom: 'Reclined depth: 162 cm (5ft 4in) | Headrest up: 108 cm (3ft 7in) | Sleeping area: 188 cm (6ft 2in)',
            shape: 'sofa-recliner',
        });
        expect(recliner).toMatchObject({
            hasAny: true,
            primaryWidth: '242 cm',
            sideDepth: '109 cm',
            primaryHeight: '91 cm',
            reclinedDepth: '162 cm',
            headrestUp: '108 cm',
            sleepingArea: '188 cm',
            seatHeight: '',
        });

        const mattress = extractDiagramMetrics({
            length: '200 cm (6ft 7in)',
            width: '150 cm (5ft)',
            depth: '25 cm (10in)',
            shape: 'bed-mattress',
        });
        expect(mattress).toMatchObject({
            primaryWidth: '150 cm',
            sideDepth: '200 cm',
            primaryHeight: '25 cm',
        });

        const wardrobe = extractDiagramMetrics({
            height: '215 cm (7ft 1in)',
            width: '180 cm (5ft 11in)',
            depth: '62 cm (2ft)',
            shape: 'wardrobe-sliding',
        });
        expect(wardrobe).toMatchObject({
            primaryHeight: '215 cm',
            primaryWidth: '180 cm',
            sideDepth: '62 cm',
        });
    });
});
