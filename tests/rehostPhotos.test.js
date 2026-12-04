import { describe, it, expect } from 'vitest';
import { isOutsidePhoto, productsWithOutsidePhotos, rehostProduct } from '../src/components/admin/products/rehostPhotos.js';

const origin = 'https://sjhomeinteriors.co.uk';
const product = {
    id: 'venice',
    name: 'Venice 3 Seater',
    price: 499,
    category: 'Sofas',
    colors: ['Grey', 'Navy'],
    images: ['https://cdn.shopify.com/a.jpg', '/api/img/abcdefghijklmnop', 'https://cdn.shopify.com/b.jpg'],
    variations: { photoColors: ['Grey', '', 'Navy'] },
};

describe('copying outside photos', () => {
    it('only treats photos on other websites as outside', () => {
        expect(isOutsidePhoto('https://cdn.shopify.com/a.jpg', origin)).toBe(true);
        expect(isOutsidePhoto(`${origin}/showroom/x.jpg`, origin)).toBe(false);
        expect(isOutsidePhoto('/api/img/abcdefghijklmnop', origin)).toBe(false);
        expect(isOutsidePhoto('data:image/webp;base64,AAAA', origin)).toBe(false);
        expect(productsWithOutsidePhotos([product, { images: ['/showroom/x.jpg'] }], origin)).toEqual([product]);
    });

    it('replaces photos in place, keeps their colours and leaves failures as links', async () => {
        let saved = null;
        const result = await rehostProduct(product, {
            origin,
            convert: async (url) => (url.endsWith('a.jpg') ? { dataUrl: 'data:image/webp;base64,QUFB' } : { error: 'x' }),
            save: async (payload) => {
                saved = payload;
            },
        });
        expect(result).toEqual({ copied: 1, failed: ['https://cdn.shopify.com/b.jpg'] });
        expect(saved.id).toBe('venice');
        expect(saved.images).toEqual(['data:image/webp;base64,QUFB', '/api/img/abcdefghijklmnop', 'https://cdn.shopify.com/b.jpg']);
        expect(saved.variations.photoColors).toEqual(['Grey', '', 'Navy']);
    });

    it('does not save when nothing could be copied', async () => {
        let calls = 0;
        const result = await rehostProduct(product, {
            origin,
            convert: async () => ({ error: 'x' }),
            save: async () => {
                calls += 1;
            },
        });
        expect(result.copied).toBe(0);
        expect(calls).toBe(0);
    });
});
