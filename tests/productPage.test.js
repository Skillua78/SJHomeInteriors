import { describe, it, expect } from 'vitest';
import { productPageMeta, lowestPricePence, scriptJson } from '../server/productPage.js';
import { sanitizeBank, publicSettings, bankDetails, BANK_KEYS } from '../server/settings.js';
import { buildCartLine, cartSaving, applyQuote } from '../src/utils/catalogModel.js';
import { sizedImage } from '../src/utils/security.js';

const bed = {
    id: 'abbey-bed',
    name: 'Abbey Bed',
    description: 'A </script> buttoned bed.',
    category: 'Beds',
    subcategory: 'Ottoman Beds',
    pricePence: 34999,
    stock: null,
    images: ['/api/img/abc', '/api/img/abc', 'data:image/png;base64,xx'],
    colors: ['Almond', 'Grey'],
    priceNeedsReview: false,
    rating: null,
};

describe('product page details for search engines', () => {
    it('gives each product its own canonical link, picture and offer', () => {
        const meta = productPageMeta(bed, []);
        expect(meta.url).toBe('https://sjhomeinteriors.co.uk/?product=abbey-bed');
        expect(meta.image).toBe('https://sjhomeinteriors.co.uk/api/img/abc');
        expect(meta.data.image).toHaveLength(1);
        expect(meta.data.offers).toMatchObject({ price: '349.99', availability: 'https://schema.org/InStock' });
        expect(meta.data.aggregateRating).toBeUndefined();
    });

    it('uses the cheapest choice in each option group', () => {
        const options = [
            { grp: 'size', deltaPence: 5000 },
            { grp: 'size', deltaPence: 2000 },
            { grp: 'fabric', deltaPence: -1000 },
            { grp: 'fabric', deltaPence: 0 },
        ];
        expect(lowestPricePence(34999, options)).toBe(35999);
    });

    it('marks sold-out products and never publishes an unconfirmed price', () => {
        expect(productPageMeta({ ...bed, stock: 0 }).data.offers.availability).toContain('OutOfStock');
        expect(productPageMeta({ ...bed, priceNeedsReview: true }).data.offers).toBeUndefined();
    });

    it('cannot break out of the script tag', () => {
        expect(scriptJson(productPageMeta(bed).data)).not.toContain('</script>');
    });
});

describe('bank details', () => {
    const saved = {
        bankAccountName: 'Test Shop',
        bankSortCode: '11-22-33',
        bankAccountNumber: '12345678',
        bankPayLink: 'https://pay.example/abc',
        bankTransferInstructions: 'Thanks',
    };

    it('are not part of the public settings', () => {
        const visible = publicSettings({ phone: '1', ...saved });
        expect(visible).toEqual({ phone: '1' });
        expect(BANK_KEYS).toHaveLength(5);
    });

    it('survive a save from a browser that never received them, but can be cleared', () => {
        expect(sanitizeBank({}, saved)).toEqual(saved);
        expect(sanitizeBank({ bankPayLink: '' }, saved).bankPayLink).toBe('');
    });

    it('are tidied and checked', () => {
        const out = sanitizeBank(
            { bankSortCode: '112233', bankAccountNumber: '1234 5678', bankPayLink: 'https://pay.example/ ca2e' },
            {}
        );
        expect(out).toMatchObject({
            bankSortCode: '11-22-33',
            bankAccountNumber: '12345678',
            bankPayLink: 'https://pay.example/ca2e',
        });
        expect(() => sanitizeBank({ bankSortCode: '123' }, {})).toThrow(/sort code/);
        expect(() => sanitizeBank({ bankAccountNumber: '123' }, {})).toThrow(/account number/);
        expect(() => sanitizeBank({ bankPayLink: 'http://pay.example' }, {})).toThrow(/https/);
        expect(bankDetails(out).sortCode).toBe('11-22-33');
    });
});

describe('was prices in the basket', () => {
    const product = { id: 'a', name: 'A', price: 300, previousPrice: 400 };

    it('remembers the was price and adds up the saving', () => {
        const { line } = buildCartLine(product);
        expect(line.wasPrice).toBe(400);
        expect(cartSaving([{ ...line, qty: 2 }])).toBe(200);
        expect(buildCartLine({ ...product, previousPrice: null }).line.wasPrice).toBeNull();
    });

    it('forgets it when the price changes', () => {
        const { line } = buildCartLine(product);
        const same = applyQuote([line], [{ id: 'a', selections: line.selections, unitPrice: 300, assemblyFee: 0 }]);
        const moved = applyQuote([line], [{ id: 'a', selections: line.selections, unitPrice: 400, assemblyFee: 0 }]);
        expect(same[0].wasPrice).toBe(400);
        expect(cartSaving(moved)).toBe(0);
    });
});

describe('sized photos', () => {
    it('asks Shopify for a smaller photo and leaves other links alone', () => {
        expect(sizedImage('https://cdn.shopify.com/s/a.jpg?v=1', 800)).toBe('https://cdn.shopify.com/s/a.jpg?v=1&width=800');
        expect(sizedImage('/api/img/abc', 800)).toBe('/api/img/abc');
        expect(sizedImage('javascript:alert(1)', 800)).toBe('');
    });
});
