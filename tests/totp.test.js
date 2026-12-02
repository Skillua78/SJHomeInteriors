import { describe, it, expect } from 'vitest';
import { base32Encode, base32Decode, codeForStep, verifyCode, otpauthUrl, generateSecret } from '../server/totp.js';

// RFC 6238 appendix B test secret ("12345678901234567890"), SHA-1, 8-digit vectors truncated to 6.
const RFC_SECRET = base32Encode(new TextEncoder().encode('12345678901234567890'));

describe('authenticator codes (TOTP)', () => {
    it('round-trips base32', () => {
        const bytes = crypto.getRandomValues(new Uint8Array(20));
        expect(Array.from(base32Decode(base32Encode(bytes)))).toEqual(Array.from(bytes));
        expect(generateSecret()).toMatch(/^[A-Z2-7]{32}$/);
    });

    it('matches the RFC 6238 test vectors', async () => {
        // T = 59 s -> 94287082, T = 1111111109 s -> 07081804, T = 1234567890 s -> 89005924
        expect(await codeForStep(RFC_SECRET, Math.floor(59 / 30))).toBe('287082');
        expect(await codeForStep(RFC_SECRET, Math.floor(1111111109 / 30))).toBe('081804');
        expect(await codeForStep(RFC_SECRET, Math.floor(1234567890 / 30))).toBe('005924');
    });

    it('accepts the current code and one step of clock drift, but not reused or wrong codes', async () => {
        const now = 1234567890 * 1000;
        const step = Math.floor(1234567890 / 30);
        const code = await codeForStep(RFC_SECRET, step);
        expect(await verifyCode(RFC_SECRET, code, { now })).toBe(step);
        expect(await verifyCode(RFC_SECRET, ` ${code.slice(0, 3)} ${code.slice(3)} `, { now })).toBe(step);
        expect(await verifyCode(RFC_SECRET, await codeForStep(RFC_SECRET, step - 1), { now })).toBe(step - 1);
        expect(await verifyCode(RFC_SECRET, await codeForStep(RFC_SECRET, step - 3), { now })).toBeNull();
        expect(await verifyCode(RFC_SECRET, code, { now, lastStep: step })).toBeNull();
        expect(await verifyCode(RFC_SECRET, '12345', { now })).toBeNull();
    });

    it('builds the link authenticator apps scan', () => {
        expect(otpauthUrl('ABC', 'me@example.com')).toBe(
            'otpauth://totp/S%26J%20Home%20Interiors%3Ame%40example.com?secret=ABC&issuer=S%26J%20Home%20Interiors&algorithm=SHA1&digits=6&period=30'
        );
    });
});
