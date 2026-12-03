/**
 * The product id Google sees (Merchant Center feed and Analytics purchase events).
 * Google allows at most 50 characters, so longer ids are shortened to their first
 * 41 characters plus a hash of the full id. The same product always gets the same id.
 */
export function feedId(id) {
    const s = String(id);
    if (s.length <= 50) return s;
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i += 1) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
    }
    return `${s.slice(0, 41)}-${h.toString(16).padStart(8, '0')}`;
}
