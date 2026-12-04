import { Tag } from 'lucide-react';
import { usePromo } from '../hooks/usePromo';
import AdminEditButton from './admin/AdminEditButton';

const pad = (n) => String(n).padStart(2, '0');

/**
 * Sale strip above the header, set up in Admin -> Settings -> Promotion (theme, colours,
 * text, end date). The countdown runs to a real end date and the strip disappears then
 * (UK rules prohibit fake or resetting urgency timers).
 * @param maxDiscountPercent biggest real "Was" price reduction; "Up to X% off" never exceeds it
 */
export default function PromoBanner({ siteSettings, onShopNow, onAdminEdit, maxDiscountPercent = null }) {
    const promo = usePromo(siteSettings, maxDiscountPercent);
    if (!promo || siteSettings.promoShowTop === false) return null;

    const { parts, percent, colours, endsText } = promo;
    const units = parts
        ? [
              ['days', parts.days],
              ['hrs', parts.hours],
              ['mins', parts.minutes],
              ['secs', parts.seconds],
          ]
        : [];

    return (
        // A plain deep colour from the theme (no pattern or gradient) so it sits quietly with the shop colours.
        <section aria-label="Current offer" style={{ background: colours.from, color: colours.text }}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 sm:py-2 flex items-center justify-center gap-x-3 sm:gap-x-5 text-center">
                <p className="flex items-center gap-2 text-[13px] sm:text-sm font-semibold min-w-0">
                    <Tag className="hidden min-[400px]:block w-4 h-4 shrink-0" style={{ color: colours.accent }} aria-hidden="true" />
                    <span className="truncate">{siteSettings.promoText}</span>
                    {percent > 0 && (
                        <span
                            className="px-2 py-0.5 rounded-full text-xs font-bold whitespace-nowrap"
                            style={{ background: colours.accent, color: colours.from }}
                        >
                            <span className="hidden min-[480px]:inline">Up to </span>
                            {percent}% off
                        </span>
                    )}
                </p>

                <div className="flex items-center justify-center gap-3 sm:gap-5 shrink-0">
                    {parts && (
                        <div className="flex items-center gap-2">
                            {/* Phones keep to one line: the countdown shows from tablet width up. */}
                            <span className="hidden sm:inline text-xs opacity-80">Ends in</span>
                            {/* Visual countdown; screen readers get the end date once instead of every second. */}
                            <ol className="hidden sm:flex items-center gap-1" aria-hidden="true">
                                {units.map(([label, value]) => (
                                    <li key={label} className="min-w-[2.75rem] px-1.5 py-0.5 rounded-md bg-black/25 leading-tight">
                                        <span className="block text-sm font-bold tabular-nums">
                                            {label === 'days' ? value : pad(value)}
                                        </span>
                                        <span className="block text-[9px] uppercase tracking-wider opacity-75">{label}</span>
                                    </li>
                                ))}
                            </ol>
                            <span className="sr-only">Offer ends {endsText}</span>
                        </div>
                    )}

                    <AdminEditButton onEdit={onAdminEdit} view={{ tab: 'settings', section: 'promo' }} tone="dark" />
                    {onShopNow && (
                        <button
                            type="button"
                            onClick={onShopNow}
                            className="press -my-1.5 min-h-11 px-4 rounded-full text-xs font-bold uppercase tracking-wider transition flex items-center"
                        >
                            <span className="px-3 py-1.5 -mx-3 rounded-full bg-black/40 hover:bg-black/60 whitespace-nowrap">
                                <span className="min-[480px]:hidden">Shop now</span>
                                <span className="hidden min-[480px]:inline">
                                    {siteSettings.promoButtonText || 'Shop the offers'}
                                </span>
                            </span>
                        </button>
                    )}
                </div>
            </div>
        </section>
    );
}
