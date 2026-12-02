import { describe, it, expect } from 'vitest';
import { dimensionRows, extractDiagramMetrics } from '../src/components/product/dimensionDiagramModel.js';
import { isFinishLabel, splitColorsAndFinishes } from '../src/utils/colors.js';
import { normaliseImportedProduct } from '../src/components/admin/products/importModel.js';

const rows = (shape, dims) => dimensionRows(extractDiagramMetrics({ ...dims, shape }));

describe('size boxes match the drawing (W x D x H; beds W x L x H; mattresses W x L x depth)', () => {
    it('reads an old-style dining chair the same as a new one', () => {
        const legacy = rows('chair-dining', { length: '50 cm', width: '55 cm', depth: '96 cm' });
        const current = rows('chair-dining', { width: '55 cm', depth: '50 cm', height: '96 cm' });
        expect(legacy).toEqual([['Width', '55 cm'], ['Depth', '50 cm'], ['Height', '96 cm']]);
        expect(current).toEqual(legacy);
    });

    it('labels beds, mattresses and tables the retail way', () => {
        expect(rows('bed-ottoman', { width: '148 cm', length: '205 cm', height: '137 cm' })).toEqual([
            ['Width', '148 cm'],
            ['Length', '205 cm'],
            ['Height', '137 cm'],
        ]);
        expect(rows('bed-mattress', { width: '135 cm', length: '190 cm', height: '25 cm' })).toEqual([
            ['Width', '135 cm'],
            ['Length', '190 cm'],
            ['Depth', '25 cm'],
        ]);
        expect(rows('table-dining', { width: '160 cm', depth: '90 cm', height: '76 cm' })).toEqual([
            ['Width', '160 cm'],
            ['Depth', '90 cm'],
            ['Height', '76 cm'],
        ]);
    });

    it('leaves out measurements that are missing', () => {
        expect(rows('sofa-standard', { width: '210 cm', height: '88 cm' })).toEqual([
            ['Width', '210 cm'],
            ['Height', '88 cm'],
        ]);
    });
});

describe('colours vs finishes', () => {
    it('treats legs, wood, metal and chrome as finishes, not colours', () => {
        for (const name of ['Chrome Legs', 'Black Wood', 'Black Metal', 'Gold Feet', 'Chrome Accents', 'High Gloss', 'Brushed Oak Finish']) {
            expect(isFinishLabel(name), name).toBe(true);
        }
        for (const name of ['Dark Grey', 'Silver Grey', 'Cream', 'Grey Oak', 'Navy Blue']) {
            expect(isFinishLabel(name), name).toBe(false);
        }
        expect(splitColorsAndFinishes(['Dark Grey', 'Light Grey', 'Black Wood', 'Black Metal']).colors).toEqual([
            'Dark Grey',
            'Light Grey',
        ]);
    });

    it('the importer never lets a finish pass as a colour', () => {
        const { product } = normaliseImportedProduct({
            name: 'Test Chair',
            price: 99,
            category: 'Chairs',
            colors: ['Dark Grey', 'Silver Grey'],
            finishes: ['Chrome Legs', 'Chrome'],
        });
        const split = splitColorsAndFinishes(product.colors);
        expect(split.colors).toEqual(['Dark Grey', 'Silver Grey']);
        expect(split.finishes).toEqual(['Chrome Legs', 'Chrome']);
    });
});
