import { ArrowRight, Clock } from 'lucide-react';
import { usePromo } from '../hooks/usePromo';
import { validateSafeImageUrl } from '../utils/security';
import AdminEditButton from './admin/AdminEditButton';

const pad = (n) => String(n).padStart(2, '0');

/**
 * The promotion as a large panel on the home page, with the admin's own picture,
 * message, countdown and a button to the offers. Shown while the promotion runs.
 */
export default function PromoFeature({ siteSettings, onShopNow, onAdminEdit, maxDiscountPercent = null }) {
    const promo = usePromo(siteSettings, maxDiscountPercent);
    if (!promo || siteSettings.promoShowHome === false) return null;

    const { parts, percent, colours, background, endsText } = promo;
    const image = validateSafeImageUrl(siteSettings.promoImage);

    return (
        <section aria-label="Current offer" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10">
            <div
                className="relative overflow-hidden rounded-3xl shadow-lg grid grid-cols-1 md:grid-cols-5"
                style={{ background, color: colours.text }}
            >
                <div className="md:col-span-3 p-6 sm:p-10 flex flex-col justify-center gap-4">
                    <div className="flex flex-wrap items-center gap-2">
                        {siteSettings.promoBadge && (
                            <span
                                className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
                                style={{ background: colours.accent, color: colours.from }}
                            >
                                {siteSettings.promoBadge}
                            </span>
                        )}
                        <AdminEditButton onEdit={onAdminEdit} view={{ tab: 'settings', section: 'promo' }} tone="dark" />
                    </div>
                    <h2 className="font-serif text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight">
                        {siteSettings.promoText}
                        {percent > 0 && (
                            <span className="block mt-1" style={{ color: colours.accent }}>
                                Up to {percent}% off
                            </span>
                        )}
                    </h2>
                    {siteSettings.promoSubtext && (
                        <p className="text-base sm:text-lg opacity-90 max-w-xl leading-relaxed">{siteSettings.promoSubtext}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
                        {onShopNow && (
                            <button
                                type="button"
                                onClick={onShopNow}
                                className="press min-h-12 px-6 rounded-xl text-sm font-bold flex items-center gap-2 shadow-md"
                                style={{ background: colours.accent, color: colours.from }}
                            >
                                {siteSettings.promoButtonText || 'Shop the offers'}
                                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                            </button>
                        )}
                        {parts && (
                            <p className="flex items-center gap-2 text-sm font-semibold">
                                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span aria-hidden="true" className="tabular-nums">
                                    Ends in {parts.days}d {pad(parts.hours)}h {pad(parts.minutes)}m {pad(parts.seconds)}s
                                </span>
                                <span className="sr-only">Offer ends {endsText}</span>
                            </p>
                        )}
                    </div>
                </div>
                {image && (
                    <div className="md:col-span-2 relative min-h-[200px] sm:min-h-[260px]">
                        <img src={image} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
                    </div>
                )}
            </div>
        </section>
    );
}
