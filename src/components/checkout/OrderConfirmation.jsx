import { useEffect } from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { trackPurchase, showCustomerReviewsOptIn } from '../../utils/analytics';
import { formatGBP } from '../../../shared/pricing.js';
import { validateSafeHttpsUrl } from '../../utils/security';

const NEXT_STEPS = {
    card: 'Your payment has been received.',
    klarna: 'Your Klarna payment has been approved.',
    cod: 'Please have payment ready for our delivery team (cash or card).',
    showroom: 'Your items are reserved. Please pay at our showroom, 62 High Street, Maltby.',
    bacs: 'Please send your bank transfer using your order reference so we can match your payment.',
};

/** Labelled bank details, with the order number as the reference. */
function BankDetails({ order, bank }) {
    const payLink = validateSafeHttpsUrl(bank?.payLink);
    const hasAccount = Boolean(bank?.sortCode && bank?.accountNumber);
    const rows = [
        ['Account name', bank?.accountName],
        ['Sort code', bank?.sortCode],
        ['Account number', bank?.accountNumber],
        ['Payment reference', order.id],
        ['Amount', formatGBP(order.total)],
    ].filter(([, value]) => value);

    return (
        <div className="text-sm text-left bg-cream p-4 sm:p-5 rounded-2xl border border-stone-200 space-y-3">
            <h2 className="font-semibold text-ink">Bank transfer details</h2>
            <dl className="space-y-1.5">
                {rows.map(([label, value]) => (
                    <div key={label} className="flex flex-wrap justify-between gap-x-4">
                        <dt className="text-stone-600">{label}</dt>
                        <dd className="font-semibold text-ink select-all break-all">{value}</dd>
                    </div>
                ))}
            </dl>
            {bank?.note && <p className="text-stone-700 whitespace-pre-line break-words">{bank.note}</p>}
            {payLink && (
                <a
                    href={payLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center min-h-11 font-semibold text-bronze-deep underline underline-offset-4"
                >
                    Pay using our payment link
                </a>
            )}
            <p className="text-xs text-stone-600">
                {hasAccount || bank?.note || payLink
                    ? 'Please save or screenshot these details before leaving this page.'
                    : 'We will give you our bank details when we call to confirm your order.'}
            </p>
        </div>
    );
}

/**
 * Final screen of the checkout. `order` is the server's record of the order,
 * so what is shown here is exactly what was charged.
 */
export default function OrderConfirmation({ order, onBackToShop, bank }) {
    const paidOnline = ['card', 'klarna'].includes(order.paymentMethod);
    const pending = paidOnline && order.paymentStatus === 'pending';
    const failed = paidOnline && ['failed', 'expired'].includes(order.paymentStatus);

    // A placed order (paid online, or pay on delivery / bank transfer / showroom) counts as a purchase.
    const placed = !failed && !pending;
    useEffect(() => {
        if (!placed) return;
        trackPurchase(order);
        showCustomerReviewsOptIn(order);
    }, [placed, order]);

    const Icon = failed ? XCircle : pending ? Clock : CheckCircle2;
    const tone = failed
        ? 'bg-red-100 text-red-700'
        : pending
            ? 'bg-amber-100 text-amber-800'
            : 'bg-emerald-100 text-emerald-800';

    const heading = failed
        ? 'Payment was not completed'
        : pending
            ? 'We are confirming your payment'
            : `Thank you, ${order.customerName.split(' ')[0]}`;

    return (
        <div className="max-w-2xl mx-auto px-4 py-12 sm:py-16">
            <div className="bg-white rounded-3xl p-6 sm:p-10 border border-stone-200 shadow-lg space-y-6 text-center">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${tone}`}>
                    <Icon className="w-9 h-9" aria-hidden="true" />
                </div>

                <div>
                    <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">{heading}</h1>
                    <p className="text-sm text-stone-600 mt-3">
                        Order reference{' '}
                        <strong className="font-mono text-ink bg-stone-100 px-2 py-1 rounded">
                            {order.id}
                        </strong>
                    </p>
                </div>

                <p className="text-sm text-stone-700 leading-relaxed">
                    {failed &&
                        'No money has been taken. Your basket has been kept so you can try again or choose another way to pay.'}
                    {pending &&
                        'This usually takes a few moments. You can safely close this page - we will contact you as soon as it is confirmed.'}
                    {!failed && !pending && (
                        <>
                            {NEXT_STEPS[order.paymentMethod] || ''} Our Maltby showroom team will call you on{' '}
                            <strong>{order.phone}</strong> to{' '}
                            {order.deliveryMethod === 'delivery'
                                ? 'arrange your delivery slot.'
                                : 'arrange your collection.'}
                        </>
                    )}
                </p>

                {order.paymentMethod === 'bacs' && <BankDetails order={order} bank={bank} />}

                <div className="p-4 sm:p-5 rounded-2xl bg-cream border border-stone-200 text-left text-sm space-y-2">
                    {order.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between gap-4">
                            <span className="text-stone-700">
                                {item.qty} × {item.name}
                                {item.label && item.label !== 'Standard' && (
                                    <span className="block text-xs text-stone-500">{item.label}</span>
                                )}
                            </span>
                            <span className="font-semibold shrink-0">{formatGBP(item.lineTotal)}</span>
                        </div>
                    ))}
                    <div className="flex justify-between pt-2 border-t border-stone-200 text-stone-700">
                        <span>
                            {order.deliveryMethod === 'delivery' ? 'Home delivery' : 'Showroom collection'}
                        </span>
                        <span className="font-semibold">
                            {order.delivery > 0 ? formatGBP(order.delivery) : 'Free'}
                        </span>
                    </div>
                    {order.assembly > 0 && (
                        <div className="flex justify-between text-stone-700">
                            <span>Assembly service</span>
                            <span className="font-semibold">{formatGBP(order.assembly)}</span>
                        </div>
                    )}
                    <div className="flex justify-between font-bold text-ink text-base">
                        <span>{failed ? 'Order total' : paidOnline && !pending ? 'Total paid' : 'Total'}</span>
                        <span>{formatGBP(order.total)}</span>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onBackToShop}
                    className="px-8 py-3.5 rounded-full bg-ink hover:bg-bronze-strong text-white text-sm font-semibold transition cursor-pointer"
                >
                    {failed ? 'Back to basket' : 'Continue shopping'}
                </button>
            </div>
        </div>
    );
}
