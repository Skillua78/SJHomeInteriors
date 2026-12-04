import { describe, it, expect } from 'vitest';
import {
    categorySlug,
    categoryPath,
    pathSlugs,
    findCategoryPage,
    categoryPageText,
} from '../shared/categoryPages.js';
import { categoryPageMeta } from '../server/categoryPage.js';

const tree = [
    {
        name: 'Sofas',
        count: 40,
        subcategories: [
            { name: 'Corner Sofas', count: 12 },
            { name: 'Recliners & Chairs', count: 20 },
            { name: 'Sofa Beds', count: 8 },
        ],
    },
    { name: 'Beds', count: 5, subcategories: [] },
];

describe('category pages', () => {
    it('makes readable addresses', () => {
        expect(categorySlug('Recliners & Chairs')).toBe('recliners-and-chairs');
        expect(categoryPath('Sofas', 'Corner Sofas')).toBe('/sofas/corner-sofas');
        expect(categoryPath('All')).toBe('/');
        expect(categoryPath('Sofas', 'All')).toBe('/sofas');
    });

    it('ignores paths that cannot be category pages', () => {
        expect(pathSlugs('/')).toBeNull();
        expect(pathSlugs('/assets/index.js')).toBeNull();
        expect(pathSlugs('/privacy')).toBeNull();
        expect(pathSlugs('/a/b/c')).toBeNull();
        expect(pathSlugs('/Sofas')).toBeNull();
        expect(pathSlugs('/sofas/')).toEqual({ category: 'sofas', subcategory: '' });
    });

    it('matches categories and subcategories, and nothing else', () => {
        expect(findCategoryPage('/sofas', tree)).toMatchObject({ category: 'Sofas', subcategory: 'All', count: 40 });
        expect(findCategoryPage('/sofas/recliners-and-chairs', tree)).toMatchObject({
            category: 'Sofas',
            subcategory: 'Recliners & Chairs',
            count: 20,
        });
        expect(findCategoryPage('/sofas/nope', tree)).toBeNull();
        expect(findCategoryPage('/tables', tree)).toBeNull();
    });

    it('writes a local title, description and intro', () => {
        const text = categoryPageText(findCategoryPage('/sofas', tree), { freeDeliveryMiles: 10 });
        expect(text.title).toBe('Sofas in Rotherham & Maltby | S&J Home Interiors');
        expect(text.intro).toContain('40 sofas to choose from, including recliners & chairs, corner sofas and sofa beds.');
        expect(text.intro).toContain('free delivery within 10 miles of Maltby');
        expect(categoryPageText(findCategoryPage('/beds', tree)).intro).toMatch(/^5 beds to choose from\. /);
        const one = categoryPageText({ category: 'Rugs', subcategory: 'All', count: 1, subcategories: [] });
        expect(one.intro).toMatch(/^Our rugs\. /);
        expect(one.description).toMatch(/^Shop our rugs\. /);
    });

    it('builds the breadcrumb and canonical link for a subcategory', () => {
        const meta = categoryPageMeta(findCategoryPage('/sofas/corner-sofas', tree), 10);
        expect(meta.url).toBe('https://sjhomeinteriors.co.uk/sofas/corner-sofas');
        expect(meta.route).toEqual({ category: 'Sofas', subcategory: 'Corner Sofas' });
        expect(meta.breadcrumb.itemListElement.map((c) => c.name)).toEqual(['Home', 'Sofas', 'Corner Sofas']);
    });
});
