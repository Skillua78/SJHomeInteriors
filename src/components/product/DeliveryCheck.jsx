import { useState } from 'react';
import { Truck, Loader2 } from 'lucide-react';
import { api } from '../../utils/api';
import { formatGBP } from '../../../shared/pricing.js';
import { deliveryShortText } from '../../../shared/delivery.js';

const UK_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;

/**
 * "Check delivery to your postcode" on the product view, so customers see the delivery
 * cost before they reach checkout. Uses the same server calculation as checkout.
 */
export default function DeliveryCheck({ siteSettings }) {
    const [postcode, setPostcode] = useState('');
    const [state, setState] = useState({ status: 'idle' });

    const check = async (e) => {
        e.preventDefault();
        const value = postcode.trim().toUpperCase();
        if (!UK_POSTCODE.test(value)) {
            setState({ status: 'error', message: 'Please enter a full UK postcode, e.g. S66 8JE.' });
            return;
        }
        setState({ status: 'loading' });
        try {
            const result = await api.checkDelivery(value);
            setState({ status: 'ok', ...result, postcode: value });
        } catch (err) {
            setState({ status: 'error', message: err.message });
        }
    };

    let answer = null;
    if (state.status === 'ok') {
        const distance = state.miles !== null ? ` (${state.miles} miles from our showroom)` : '';
        answer = !state.checked
            ? 'We could not measure the distance just now. We will confirm delivery with you by phone.'
            : state.delivery > 0
              ? `Delivery to ${state.postcode}: ${formatGBP(state.delivery)}${distance}.`
              : `Free delivery to ${state.postcode}${distance}.`;
    }

    return (
        <form onSubmit={check} className="rounded-2xl border border-stone-200 p-4 space-y-2.5" noValidate>
            <p className="text-sm font-semibold text-ink flex items-center gap-2">
                <Truck className="w-4 h-4 text-bronze" aria-hidden="true" />
                Check delivery to your postcode
            </p>
            <p className="text-xs text-stone-500">{deliveryShortText(siteSettings)}. Collection from our Maltby showroom is free.</p>
            <div className="flex gap-2">
                <label htmlFor="pv-postcode" className="sr-only">
                    Your postcode
                </label>
                <input
                    id="pv-postcode"
                    value={postcode}
                    onChange={(e) => setPostcode(e.target.value)}
                    placeholder="e.g. S66 8JE"
                    autoComplete="postal-code"
                    maxLength={9}
                    className="flex-1 min-w-0 min-h-11 px-3.5 rounded-xl border border-stone-300 text-base sm:text-sm uppercase"
                />
                <button
                    type="submit"
                    disabled={state.status === 'loading'}
                    className="press min-h-11 px-4 rounded-xl bg-ink hover:bg-bronze-strong text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60"
                >
                    {state.status === 'loading' && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                    Check
                </button>
            </div>
            <p role="status" className={`text-sm ${state.status === 'error' ? 'text-red-700' : 'text-ink font-semibold'}`}>
                {state.status === 'error' ? state.message : answer}
            </p>
        </form>
    );
}
