import { describe, it, expect } from 'vitest';
import { priceSelection, isFacingChoice, sizeGroupLabel } from '../shared/pricing.js';
import { productEnquiryMessage } from '../src/utils/storefront.js';

const FACING = ['Left hand facing', 'Right hand facing'];
const options = FACING.map((name) => ({ grp: 'size', name, deltaPence: 0 }));

describe('left/right-hand sofas', () => {
    it('call the choice Facing, and real sizes Size', () => {
        expect(sizeGroupLabel(FACING)).toBe('Facing');
        expect(sizeGroupLabel(['King', 'Single'])).toBe('Size');
        expect(isFacingChoice([])).toBe(false);
        expect(isFacingChoice(undefined)).toBe(false);
        expect(isFacingChoice(['King', 'Left hand facing'])).toBe(false);
    });

    it('put the facing on the order and refuse an order without one', () => {
        expect(priceSelection(119900, options, { color: 'Grey', size: 'Right hand facing' }).label).toBe(
            'Grey • Facing: Right hand facing'
        );
        expect(priceSelection(119900, options, { color: 'Grey' })).toMatchObject({
            ok: false,
            error: 'Please choose a facing option.',
        });
    });

    it('name the facing in a WhatsApp enquiry', () => {
        expect(productEnquiryMessage({ name: 'Ghent' }, { size: 'Left hand facing' }, 1199)).toContain(
            'Facing: Left hand facing'
        );
    });
});
