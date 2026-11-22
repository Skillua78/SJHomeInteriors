import { Lock, Banknote, Store, Landmark } from 'lucide-react';
import { siVisa, siMastercard, siAmericanexpress, siApplepay, siGooglepay, siKlarna } from 'simple-icons';

/**
 * Accepted payment methods, built only from what the shop has switched on
 * (siteSettings.paymentOptions from the API), so we never advertise a method
 * the customer cannot actually use.
 *
 * Apple Pay / Google Pay appear inside Stripe's card checkout on supported
 * devices when they are enabled in the Stripe Dashboard (Settings -> Payment methods).
 * Brand marks come from Simple Icons (CC0).
 */
export function acceptedPaymentLabels(paymentOptions) {
    const options = paymentOptions || {};
    const labels = [];
    if (options.card) labels.push('Visa', 'Mastercard', 'Amex', 'Apple Pay', 'Google Pay');
    if (options.klarna) labels.push('Klarna');
    if (options.cod) labels.push('Pay on delivery');
    if (options.showroom) labels.push('Pay in showroom');
    if (options.bacs) labels.push('Bank transfer');
    return labels;
}

// Brand logos: drawn in their brand colour on a white (Klarna: pink) card.
const BRANDS = {
    // Wide wordmarks sit in the middle of a square drawing, so they get a larger square.
    Visa: { icon: siVisa, size: 'w-11 h-11 -my-2' },
    Mastercard: { icon: siMastercard, size: 'w-7 h-7' },
    Amex: { icon: siAmericanexpress, size: 'w-6 h-6' },
    'Apple Pay': { icon: siApplepay, size: 'w-11 h-11 -my-2' },
    'Google Pay': { icon: siGooglepay, size: 'w-11 h-11 -my-2' },
    Klarna: { icon: siKlarna, size: 'w-5 h-5', background: '#FFB3C7', colour: '#0B051D' },
};

// Ways to pay that are not card brands: an icon and a short label.
const OTHER = {
    'Pay on delivery': Banknote,
    'Pay in showroom': Store,
    'Bank transfer': Landmark,
};

const TEXT_STYLES = {
    light: 'bg-white border-stone-200 text-ink',
    dark: 'bg-white/5 border-white/15 text-stone-200',
};

function BrandMark({ label }) {
    const { icon, size, background = '#FFFFFF', colour } = BRANDS[label];
    return (
        <li
            className="h-8 min-w-12 px-1.5 rounded-md border border-stone-200 flex items-center justify-center overflow-hidden"
            style={{ background }}
            title={label}
        >
            <svg role="img" viewBox="0 0 24 24" className={`${size} shrink-0`} aria-label={label}>
                <path d={icon.path} fill={colour || `#${icon.hex}`} />
            </svg>
        </li>
    );
}

export default function PaymentBadges({ paymentOptions, tone = 'light', showSecureNote = true, className = '' }) {
    const labels = acceptedPaymentLabels(paymentOptions);
    if (labels.length === 0) return null;
    const online = Boolean(paymentOptions?.card || paymentOptions?.klarna);

    return (
        <div className={className}>
            <ul aria-label="Ways to pay" className="flex flex-wrap items-center gap-1.5">
                {labels.map((label) => {
                    if (BRANDS[label]) return <BrandMark key={label} label={label} />;
                    const Icon = OTHER[label];
                    return (
                        <li
                            key={label}
                            className={`h-8 px-2.5 rounded-md border text-[11px] font-semibold tracking-tight inline-flex items-center gap-1.5 ${TEXT_STYLES[tone]}`}
                        >
                            {Icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                            {label}
                        </li>
                    );
                })}
            </ul>
            {showSecureNote && online && (
                <p
                    className={`mt-2 text-[11px] flex items-center gap-1.5 ${
                        tone === 'dark' ? 'text-stone-400' : 'text-stone-500'
                    }`}
                >
                    <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                    Secure checkout by Stripe. We never see or store your card details.
                </p>
            )}
        </div>
    );
}
