/**
 * The ways customers can sort the shop. The admin picks which of them the Sort menu offers
 * (settings.shopSorts); the first one offered is the default.
 * The orders themselves are in server/products.js (SORTS) and src/utils/catalogModel.js.
 */
export const SORT_CHOICES = [
    { value: 'recommended', label: 'Recommended', hint: 'On sale, popular, trending and badged products first; sold out last.' },
    { value: 'bestsellers', label: 'Best sellers', hint: 'Most units sold in the last 12 months (paid and pay-later orders, not cancelled).' },
    { value: 'featured', label: 'Newest first', hint: 'Most recently added first.' },
    { value: 'discount', label: 'Biggest savings', hint: 'Largest % off the was price first.' },
    { value: 'low', label: 'Price: low to high' },
    { value: 'high', label: 'Price: high to low' },
    { value: 'rating', label: 'Top rated', hint: 'Highest average verified review score first.' },
    { value: 'name', label: 'Name: A to Z' },
];

const KNOWN = new Set(SORT_CHOICES.map((s) => s.value));

/** Offered unless the admin changes it. Best sellers stays off until switched on. */
export const DEFAULT_SHOP_SORTS = SORT_CHOICES.map((s) => s.value).filter((v) => v !== 'bestsellers');

/** Known sorts only, no repeats, in the menu's order; never empty. */
export function normaliseShopSorts(raw) {
    const wanted = new Set(Array.isArray(raw) ? raw.map(String) : DEFAULT_SHOP_SORTS);
    const list = SORT_CHOICES.map((s) => s.value).filter((v) => KNOWN.has(v) && wanted.has(v));
    return list.length ? list : [...DEFAULT_SHOP_SORTS];
}

/** The Sort menu's options for these settings. */
export function shopSortOptions(settings) {
    const enabled = new Set(normaliseShopSorts(settings?.shopSorts));
    return SORT_CHOICES.filter((s) => enabled.has(s.value));
}
