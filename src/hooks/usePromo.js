import { useEffect, useState } from 'react';
import { promoState } from '../utils/storefront';
import { promoColours, promoBackground } from '../utils/promoThemes';

/**
 * Everything the promotion pieces share: whether it is running, a live countdown,
 * the honest "up to X% off" figure and the theme colours.
 * @param maxDiscountPercent biggest real "Was" price reduction; the % shown never exceeds it
 */
export function usePromo(siteSettings, maxDiscountPercent = null) {
    const [now, setNow] = useState(() => Date.now());
    const state = promoState(siteSettings, now);
    const ticking = Boolean(state?.parts);

    useEffect(() => {
        if (!ticking) return undefined;
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, [ticking]);

    if (!state) return null;

    const wanted = Number(siteSettings.promoDiscountPercent) || 0;
    const real = Number(maxDiscountPercent);
    const capped = Number.isFinite(real) && maxDiscountPercent !== null ? Math.min(wanted, real) : wanted;
    const colours = promoColours(siteSettings);

    return {
        parts: state.parts,
        percent: capped >= 5 ? capped : 0,
        colours,
        background: promoBackground(colours),
        endsText: siteSettings.promoEndDate
            ? new Date(siteSettings.promoEndDate).toLocaleString('en-GB', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
              })
            : '',
    };
}
