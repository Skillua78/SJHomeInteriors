/**
 * Time-based one-time codes (RFC 6238), as used by Google Authenticator, Microsoft
 * Authenticator, Authy and password managers. Web Crypto only: HMAC-SHA1, 30-second
 * steps, 6 digits.
 */
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const STEP_SECONDS = 30;

export function base32Encode(bytes) {
    let bits = 0;
    let value = 0;
    let out = '';
    for (const byte of bytes) {
        value = (value << 8) | byte;
        bits += 8;
        while (bits >= 5) {
            out += ALPHABET[(value >>> (bits - 5)) & 31];
            bits -= 5;
        }
    }
    if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
    return out;
}

export function base32Decode(text) {
    const clean = String(text || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
    let bits = 0;
    let value = 0;
    const out = [];
    for (const ch of clean) {
        value = (value << 5) | ALPHABET.indexOf(ch);
        bits += 5;
        if (bits >= 8) {
            out.push((value >>> (bits - 8)) & 255);
            bits -= 8;
        }
    }
    return new Uint8Array(out);
}

/** A new random secret (160 bits), base32 encoded. */
export function generateSecret() {
    return base32Encode(crypto.getRandomValues(new Uint8Array(20)));
}

/** The 6-digit code for one time step. */
export async function codeForStep(secret, step) {
    const key = await crypto.subtle.importKey(
        'raw',
        base32Decode(secret),
        { name: 'HMAC', hash: 'SHA-1' },
        false,
        ['sign']
    );
    const counter = new Uint8Array(8);
    let n = step;
    for (let i = 7; i >= 0; i -= 1) {
        counter[i] = n & 255;
        n = Math.floor(n / 256);
    }
    const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, counter));
    const offset = mac[mac.length - 1] & 15;
    const binary =
        ((mac[offset] & 127) << 24) | (mac[offset + 1] << 16) | (mac[offset + 2] << 8) | mac[offset + 3];
    return String(binary % 1_000_000).padStart(6, '0');
}

/**
 * Check a code, allowing one step either side for clock drift. Returns the matching
 * step (store it so the same code cannot be used twice) or null.
 * @param lastStep the last step already used; codes at or before it are refused
 */
export async function verifyCode(secret, code, { now = Date.now(), lastStep = 0 } = {}) {
    const clean = String(code || '').replace(/\s+/g, '');
    if (!/^\d{6}$/.test(clean)) return null;
    const current = Math.floor(now / 1000 / STEP_SECONDS);
    for (const step of [current, current - 1, current + 1]) {
        if (step <= lastStep) continue;
        // eslint-disable-next-line no-await-in-loop
        if ((await codeForStep(secret, step)) === clean) return step;
    }
    return null;
}

/** otpauth:// link that authenticator apps read from the QR code. */
export function otpauthUrl(secret, account, issuer = 'S&J Home Interiors') {
    const label = encodeURIComponent(`${issuer}:${account}`);
    return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=${STEP_SECONDS}`;
}
