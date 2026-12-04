import { useEffect, useState } from 'react';
import { Save, CheckCircle2, Upload, X, Loader2, Plus, Trash2, Crop, ArrowLeft, ArrowRight, GripVertical } from 'lucide-react';
import CropPhoto from '../products/CropPhoto';
import { validateSafeImageUrl } from '../../../utils/security';
import { compressImageFiles } from '../../../utils/image';
import { inputClass, labelClass, primaryButtonClass, sectionTitleClass } from '../adminUi';
import { DEFAULT_HOME_TEXT } from '../../../data/defaultSettings';
import PromoExtras from './PromoExtras';
import { deliveryPriceList, MAX_DELIVERY_BANDS } from '../../../../shared/delivery.js';
import { formatGBP } from '../../../../shared/pricing.js';
import { SORT_CHOICES, normaliseShopSorts } from '../../../../shared/sorts.js';

const cardClass = 'p-5 rounded-2xl bg-cream border border-stone-200 space-y-4';

function TextField({ id, label, value, onChange, hint, ...rest }) {
    return (
        <div>
            <label htmlFor={id} className={labelClass}>
                {label}
            </label>
            <input id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={inputClass} {...rest} />
            {hint && <p className="text-[11px] text-stone-500 mt-1">{hint}</p>}
        </div>
    );
}

function Toggle({ label, checked, onChange, hint }) {
    return (
        <label className="flex items-start gap-2.5 text-sm cursor-pointer">
            <input
                type="checkbox"
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-ink"
            />
            <span>
                <span className="font-semibold text-ink">{label}</span>
                {hint && <span className="block text-xs text-stone-500">{hint}</span>}
            </span>
        </label>
    );
}

/** Which sorts the shop's Sort menu offers. The first one ticked is the default. */
function ShopSortSettings({ form, set }) {
    const enabled = normaliseShopSorts(form.shopSorts);
    const toggle = (value, on) => {
        const next = on ? [...enabled, value] : enabled.filter((v) => v !== value);
        if (next.length) set({ shopSorts: normaliseShopSorts(next) });
    };
    const defaultLabel = SORT_CHOICES.find((s) => s.value === enabled[0])?.label;
    return (
        <fieldset className="space-y-2">
            <legend className={labelClass}>Sort options customers can choose</legend>
            <p className="text-xs text-stone-500 -mt-1">
                The shop opens sorted by the first one ticked (now: <strong>{defaultLabel}</strong>). At least one must stay on.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5">
                {SORT_CHOICES.map((choice) => {
                    const on = enabled.includes(choice.value);
                    return (
                        <Toggle
                            key={choice.value}
                            label={choice.label + (choice.value === enabled[0] ? ' (default)' : '')}
                            checked={on}
                            onChange={(v) => toggle(choice.value, v)}
                            hint={choice.hint}
                        />
                    );
                })}
            </div>
        </fieldset>
    );
}

function PaymentSettings({ form, set, stripeReady }) {
    return (
        <section id="admin-payment" className={`${cardClass} scroll-mt-4 transition-shadow`}>
            <div className="flex items-center justify-between gap-3">
                <h3 className={sectionTitleClass}>Checkout &amp; payments</h3>
                <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        form.paymentEnabled !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                >
                    {form.paymentEnabled !== false ? 'Ordering open' : 'Ordering paused'}
                </span>
            </div>

            <Toggle
                label="Accept orders online"
                hint="Turn off to pause the checkout and show the message below."
                checked={form.paymentEnabled !== false}
                onChange={(v) => set({ paymentEnabled: v })}
            />
            <div>
                <label htmlFor="st-maint" className={labelClass}>
                    Message shown while ordering is paused
                </label>
                <textarea
                    id="st-maint"
                    rows={2}
                    maxLength={400}
                    value={form.paymentMaintenanceMessage || ''}
                    onChange={(e) => set({ paymentMaintenanceMessage: e.target.value })}
                    className={inputClass}
                />
            </div>

            <div className="p-4 rounded-xl bg-white border border-stone-200 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">Payment methods</p>
                {!stripeReady && (
                    <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                        Card and Klarna need your Stripe keys (STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET) to
                        be added in Cloudflare Pages → Settings → Variables. Until then customers will not
                        see these two options.
                    </p>
                )}
                <Toggle
                    label="Card (Stripe)"
                    checked={form.allowCardPayment !== false}
                    onChange={(v) => set({ allowCardPayment: v })}
                />
                <Toggle
                    label="Klarna (via Stripe)"
                    checked={form.allowKlarna !== false}
                    onChange={(v) => set({ allowKlarna: v })}
                />
                <Toggle
                    label="Pay on delivery"
                    checked={form.allowCashOnDelivery !== false}
                    onChange={(v) => set({ allowCashOnDelivery: v })}
                />
                <Toggle
                    label="Reserve online, pay in showroom"
                    checked={form.allowShowroomPayment !== false}
                    onChange={(v) => set({ allowShowroomPayment: v })}
                />
                <Toggle
                    label="Bank transfer"
                    checked={Boolean(form.allowBankTransfer)}
                    onChange={(v) => set({ allowBankTransfer: v })}
                />
                {form.allowBankTransfer && (
                    <div className="space-y-3">
                        <p className="text-xs text-stone-600">
                            Customers see these details, labelled, only after placing a bank transfer order. Their
                            order number is shown as the payment reference.
                        </p>
                        <TextField id="st-bank-name" label="Account name" maxLength={100} autoComplete="off" value={form.bankAccountName} onChange={(v) => set({ bankAccountName: v })} />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <TextField id="st-bank-sort" label="Sort code" maxLength={12} autoComplete="off" placeholder="00-00-00" value={form.bankSortCode} onChange={(v) => set({ bankSortCode: v })} />
                            <TextField id="st-bank-number" label="Account number" maxLength={12} autoComplete="off" value={form.bankAccountNumber} onChange={(v) => set({ bankAccountNumber: v })} />
                        </div>
                        <TextField id="st-bank-link" label="Payment link (optional)" maxLength={300} placeholder="https://…" value={form.bankPayLink} onChange={(v) => set({ bankPayLink: v })} hint="For example a Revolut link. Spaces are removed. Try it yourself after saving." />
                        <label htmlFor="st-bacs" className={labelClass}>
                            Extra note (optional)
                        </label>
                        <textarea
                            id="st-bacs"
                            rows={3}
                            maxLength={500}
                            value={form.bankTransferInstructions || ''}
                            onChange={(e) => set({ bankTransferInstructions: e.target.value })}
                            className={inputClass}
                        />
                    </div>
                )}
            </div>
        </section>
    );
}

/** Extra charges for longer distances, plus the price list customers will see. */
function DeliveryBands({ form, set }) {
    const bands = Array.isArray(form.deliveryBands) ? form.deliveryBands : [];
    const update = (index, patch) =>
        set({ deliveryBands: bands.map((band, i) => (i === index ? { ...band, ...patch } : band)) });
    const remove = (index) => set({ deliveryBands: bands.filter((_, i) => i !== index) });
    const add = () => {
        const last = bands[bands.length - 1];
        const lastMiles = Number(last?.overMiles) || Number(form.freeDeliveryMiles) || 20;
        const lastExtra = Number(last?.extra) || 0;
        set({ deliveryBands: [...bands, { overMiles: lastMiles + 20, extra: lastExtra + 15 }] });
    };
    const priceList = deliveryPriceList(form);

    return (
        <div className="space-y-3 pt-1">
            <div>
                <p className="text-sm font-semibold text-ink">Longer distances</p>
                <p className="text-[11px] text-stone-500">
                    Add an extra charge for deliveries further away. The furthest band a customer reaches
                    applies, on top of the standard charge (bands do not add together).
                </p>
            </div>

            {bands.length > 0 && (
                <ul className="space-y-2">
                    {bands.map((band, index) => (
                        <li key={index} className="flex flex-wrap items-end gap-2">
                            <div className="w-28">
                                <label htmlFor={`st-band-miles-${index}`} className={labelClass}>
                                    Over (miles)
                                </label>
                                <input
                                    id={`st-band-miles-${index}`}
                                    type="number"
                                    min="0.5"
                                    step="0.5"
                                    value={band.overMiles ?? ''}
                                    onChange={(e) => update(index, { overMiles: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                            <div className="w-28">
                                <label htmlFor={`st-band-extra-${index}`} className={labelClass}>
                                    Add (£)
                                </label>
                                <input
                                    id={`st-band-extra-${index}`}
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={band.extra ?? ''}
                                    onChange={(e) => update(index, { extra: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                            <button
                                type="button"
                                onClick={() => remove(index)}
                                aria-label={`Remove the band over ${band.overMiles || '?'} miles`}
                                className="w-11 h-11 rounded-xl border border-stone-300 bg-white text-stone-500 hover:text-red-700 hover:border-red-300 flex items-center justify-center"
                            >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            {bands.length < MAX_DELIVERY_BANDS && (
                <button
                    type="button"
                    onClick={add}
                    className="min-h-11 px-4 rounded-xl border border-dashed border-stone-400 text-sm font-semibold text-ink hover:border-ink hover:bg-white flex items-center gap-2"
                >
                    <Plus className="w-4 h-4" aria-hidden="true" /> Add a distance band
                </button>
            )}

            <div className="rounded-xl bg-white border border-stone-200 p-3">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-600 mb-2">
                    What customers pay for delivery
                </p>
                <table className="w-full text-sm">
                    <tbody>
                        {priceList.map((row) => (
                            <tr key={row.label} className="border-t border-stone-100 first:border-t-0">
                                <td className="py-1.5 text-stone-700">{row.label}</td>
                                <td className="py-1.5 text-right font-semibold tabular-nums text-ink">
                                    {row.pence > 0 ? formatGBP(row.pence / 100) : 'Free'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function DeliverySettings({ form, set }) {
    return (
        <section id="admin-delivery" className={`${cardClass} scroll-mt-4 transition-shadow`}>
            <h3 className={sectionTitleClass}>Delivery &amp; assembly</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <TextField
                    id="st-free-miles"
                    label="Free delivery within (miles)"
                    type="number"
                    min="0"
                    step="0.5"
                    value={form.freeDeliveryMiles ?? 10}
                    onChange={(v) => set({ freeDeliveryMiles: v })}
                />
                <TextField
                    id="st-fee"
                    label="Standard charge beyond that (£)"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.defaultDeliveryFee ?? 50}
                    onChange={(v) => set({ defaultDeliveryFee: v })}
                />
                <TextField
                    id="st-store-postcode"
                    label="Measured from postcode"
                    maxLength={10}
                    value={form.storePostcode ?? 'S66 8JE'}
                    onChange={(v) => set({ storePostcode: v })}
                />
            </div>
            <p className="text-[11px] text-stone-500 -mt-2">
                Distance is measured in a straight line from this postcode to the customer's postcode at
                checkout. Orders inside the radius, and showroom collections, are never charged for
                delivery. Set the charge to 0 and remove the distance bands to make all delivery free.
            </p>
            <DeliveryBands form={form} set={set} />
            <TextField
                id="st-assembly-fee"
                label="Standard assembly fee (£)"
                type="number"
                min="0"
                step="0.01"
                value={form.assemblyFee ?? 50}
                onChange={(v) => set({ assemblyFee: v })}
                hint="Assembly is optional: the customer ticks a box at checkout to add it, one charge per order. A product can have its own assembly fee (Essentials step); 0 on a product means it needs no assembly."
            />
        </section>
    );
}

/** ISO date-time -> value for <input type="datetime-local"> in the browser's time zone. */
function toLocalInput(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function PromoSettings({ form, set }) {
    const end = form.promoEndDate ? new Date(form.promoEndDate) : null;
    const ended = end && !Number.isNaN(end.getTime()) && end.getTime() <= Date.now();
    return (
        <section id="admin-promo" className={`${cardClass} scroll-mt-4 transition-shadow`}>
            <h3 className={sectionTitleClass}>Promotion banner</h3>
            <Toggle
                label="Show the promotion banner"
                checked={Boolean(form.promoEnabled)}
                onChange={(v) => set({ promoEnabled: v })}
                hint="A strip across the top of the shop with a live countdown. It hides itself when the end date passes."
            />
            <TextField
                id="st-promo-text"
                label="Headline"
                maxLength={120}
                value={form.promoText}
                onChange={(v) => set({ promoText: v })}
                placeholder="Black Friday Showroom Event"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label htmlFor="st-promo-end" className={labelClass}>
                        Ends
                    </label>
                    <input
                        id="st-promo-end"
                        type="datetime-local"
                        value={toLocalInput(form.promoEndDate)}
                        onChange={(e) => {
                            const d = e.target.value ? new Date(e.target.value) : null;
                            set({ promoEndDate: d && !Number.isNaN(d.getTime()) ? d.toISOString() : '' });
                        }}
                        className={inputClass}
                    />
                    <p className={`text-[11px] mt-1 ${ended ? 'text-red-700 font-semibold' : 'text-stone-500'}`}>
                        {ended
                            ? 'This date has passed, so the banner is not showing.'
                            : 'Required: the date the offer really ends. The banner hides itself then.'}
                    </p>
                </div>
                <TextField
                    id="st-promo-pct"
                    label="Up to … % off"
                    type="number"
                    min="0"
                    max="90"
                    step="1"
                    value={form.promoDiscountPercent ?? 0}
                    onChange={(v) => set({ promoDiscountPercent: v })}
                    hint="The banner never shows more than your biggest real saving, even if this is higher; 0 hides it. Prices change through each product's “Was” price."
                />
            </div>
            <PromoExtras form={form} set={set} />
        </section>
    );
}

function ContactSettings({ form, set }) {
    return (
        <section id="admin-contact" className={`${cardClass} scroll-mt-4 transition-shadow`}>
            <h3 className={sectionTitleClass}>Showroom contact &amp; social</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextField id="st-phone" label="Phone number" value={form.phone} onChange={(v) => set({ phone: v })} />
                <TextField id="st-email" label="Email address" type="email" value={form.email} onChange={(v) => set({ email: v })} />
            </div>
            <TextField id="st-address" label="Address" value={form.address} onChange={(v) => set({ address: v })} />
            <TextField id="st-hours" label="Opening hours" value={form.openingHours} onChange={(v) => set({ openingHours: v })} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextField
                    id="st-fb"
                    label="Facebook page link"
                    type="url"
                    placeholder="https://facebook.com/…"
                    value={form.facebookUrl}
                    onChange={(v) => set({ facebookUrl: v })}
                />
                <TextField
                    id="st-wa"
                    label="WhatsApp number"
                    placeholder="e.g. 07830 141250"
                    value={form.whatsappNumber}
                    onChange={(v) => set({ whatsappNumber: v })}
                />
            </div>
            <div className="pt-2 space-y-3">
                <TextField
                    id="st-maps"
                    label="Google Maps link (optional)"
                    maxLength={300}
                    value={form.mapsUrl}
                    onChange={(v) => set({ mapsUrl: v })}
                    placeholder="https://maps.app.goo.gl/..."
                    hint="Used for the footer's Get directions link. Leave empty to search for your address."
                />
                <p className="text-sm font-semibold text-ink">Business details for the footer</p>
                <p className="text-[11px] text-stone-500 -mt-2">
                    A limited company must show its registered name, company number and registered office on its
                    website. Leave any you do not have empty.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <TextField id="st-legal" label="Registered business name" maxLength={120} value={form.legalName} onChange={(v) => set({ legalName: v })} placeholder="S&J Home Interiors Ltd" />
                    <TextField id="st-company-no" label="Company number" maxLength={20} value={form.companyNumber} onChange={(v) => set({ companyNumber: v })} />
                    <TextField id="st-office" label="Registered office address" maxLength={200} value={form.registeredOffice} onChange={(v) => set({ registeredOffice: v })} />
                    <TextField id="st-vat" label="VAT number" maxLength={20} value={form.vatNumber} onChange={(v) => set({ vatNumber: v })} />
                </div>
            </div>
        </section>
    );
}

function HomepageSettings({ form, set }) {
    return (
        <section id="admin-homepage" className={`${cardClass} scroll-mt-4 transition-shadow`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className={sectionTitleClass}>Home page text</h3>
                <button
                    type="button"
                    onClick={() => set({ ...DEFAULT_HOME_TEXT })}
                    className="text-xs font-bold text-bronze-deep hover:underline cursor-pointer"
                >
                    Restore default text
                </button>
            </div>
            <Toggle
                label="Show customer reviews on the home page"
                checked={form.showHomeReviews !== false}
                onChange={(v) => set({ showHomeReviews: v })}
                hint="When off, customers can still write a review from any product, or with the “Write a review” button at the bottom of the page. New reviews still wait for you in Reviews."
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextField
                    id="st-cat-sub"
                    label="Product section label"
                    maxLength={80}
                    value={form.catalogSubtitle}
                    onChange={(v) => set({ catalogSubtitle: v })}
                    placeholder="Showroom & Online Collection"
                />
                <TextField
                    id="st-cat-title"
                    label="Product section heading"
                    maxLength={100}
                    value={form.catalogTitle}
                    onChange={(v) => set({ catalogTitle: v })}
                    placeholder="Explore Our Furniture"
                />
            </div>
            <ShopSortSettings form={form} set={set} />
            <TextField id="st-ann" label="Announcement bar" maxLength={200} value={form.announcementText} onChange={(v) => set({ announcementText: v })} />
            <TextField id="st-badge" label="Hero badge" maxLength={80} value={form.heroBadge} onChange={(v) => set({ heroBadge: v })} />
            <TextField id="st-title" label="Hero headline" maxLength={140} value={form.heroTitle} onChange={(v) => set({ heroTitle: v })} />
            <div>
                <label htmlFor="st-sub" className={labelClass}>
                    Hero paragraph
                </label>
                <textarea
                    id="st-sub"
                    rows={3}
                    maxLength={500}
                    value={form.heroSubtitle || ''}
                    onChange={(e) => set({ heroSubtitle: e.target.value })}
                    className={inputClass}
                />
            </div>
        </section>
    );
}

// The slideshow fills a wide banner, so wide shapes come first.
const SLIDE_SHAPES = [
    { label: 'Wide 16:9', value: 16 / 9 },
    { label: 'Extra wide 2:1', value: 2 },
    { label: '4:3', value: 4 / 3 },
];

function HeroSlidesSettings({ form, set, onError }) {
    const [url, setUrl] = useState('');
    const [busy, setBusy] = useState(false);
    const [cropIndex, setCropIndex] = useState(null);
    const [dragFrom, setDragFrom] = useState(null);
    const [dragOver, setDragOver] = useState(null);
    const slides = form.heroImages || [];

    /** Move the slide at `from` to position `to`, shifting the others along. */
    const moveTo = (from, to) => {
        if (to < 0 || to >= slides.length || from === to) return;
        const next = [...slides];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        set({ heroImages: next });
    };

    const endDrag = () => {
        setDragFrom(null);
        setDragOver(null);
    };

    const saveCrop = (dataUrl) => {
        const idx = cropIndex;
        setCropIndex(null);
        set({ heroImages: slides.map((src, i) => (i === idx ? dataUrl : src)) });
    };

    const addUrl = () => {
        const safe = validateSafeImageUrl(url);
        if (!safe || safe.startsWith('data:') || slides.length >= 10) return;
        set({ heroImages: [...slides, safe] });
        setUrl('');
    };

    const upload = async (e) => {
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        setBusy(true);
        const { images, errors } = await compressImageFiles(files, 1800);
        setBusy(false);
        onError(errors[0] || '');
        if (images.length) set({ heroImages: [...slides, ...images].slice(0, 10) });
    };

    return (
        <section id="admin-hero-photos" className={`${cardClass} scroll-mt-4 transition-shadow`}>
            <h3 className={sectionTitleClass}>Home page slideshow</h3>
            <div className="flex flex-wrap gap-2">
                <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="Paste an https:// image link…"
                    aria-label="Slideshow image link"
                    className={`${inputClass} flex-1 min-w-[180px] w-auto`}
                />
                <button type="button" onClick={addUrl} className={primaryButtonClass}>
                    Add link
                </button>
                <label className="px-3.5 py-2.5 rounded-xl bg-white border border-stone-300 hover:border-bronze text-xs font-semibold cursor-pointer flex items-center gap-1.5">
                    {busy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                        <Upload className="w-3.5 h-3.5 text-bronze" aria-hidden="true" />
                    )}
                    Upload
                    <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        disabled={busy}
                        onChange={upload}
                        className="hidden"
                    />
                </label>
            </div>
            {slides.length > 1 && (
                <p className="text-xs text-stone-500 -mt-1">
                    Drag photos to change the order (or use the arrows). The first photo shows first.
                </p>
            )}
            <ul className="grid grid-cols-2 xl:grid-cols-3 gap-3">
                {slides.map((src, idx) => (
                    <li
                        key={`${idx}-${src.slice(-24)}`}
                        draggable
                        onDragStart={(e) => {
                            setDragFrom(idx);
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', String(idx));
                        }}
                        onDragOver={(e) => {
                            if (dragFrom === null) return;
                            e.preventDefault();
                            if (dragOver !== idx) setDragOver(idx);
                        }}
                        onDrop={(e) => {
                            e.preventDefault();
                            if (dragFrom !== null) moveTo(dragFrom, idx);
                            endDrag();
                        }}
                        onDragEnd={endDrag}
                        className={`group relative aspect-video rounded-xl overflow-hidden border bg-stone-100 cursor-grab active:cursor-grabbing transition ${
                            dragFrom === idx ? 'opacity-40' : ''
                        } ${dragOver === idx && dragFrom !== idx ? 'border-bronze ring-2 ring-bronze' : 'border-stone-200'}`}
                    >
                        <img src={src} alt="" draggable={false} className="w-full h-full object-cover pointer-events-none" />
                        <span className="absolute top-1.5 left-1.5 h-6 px-1.5 rounded-md bg-black/70 text-white text-[11px] font-bold inline-flex items-center gap-0.5">
                            <GripVertical className="w-3 h-3 opacity-70" aria-hidden="true" />
                            {idx === 0 ? 'First' : idx + 1}
                        </span>
                        <div className="absolute top-1.5 right-1.5 flex gap-1">
                            <button
                                type="button"
                                onClick={() => setCropIndex(idx)}
                                aria-label={`Crop slide ${idx + 1}`}
                                title="Crop"
                                className="w-7 h-7 rounded-full bg-black/70 hover:bg-black text-white inline-flex items-center justify-center cursor-pointer"
                            >
                                <Crop className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                                type="button"
                                onClick={() => set({ heroImages: slides.filter((_, i) => i !== idx) })}
                                aria-label={`Remove slide ${idx + 1}`}
                                title="Remove"
                                className="w-7 h-7 rounded-full bg-red-600 hover:bg-red-700 text-white inline-flex items-center justify-center cursor-pointer"
                            >
                                <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                        </div>
                        {slides.length > 1 && (
                            <div className="absolute bottom-1.5 inset-x-1.5 flex justify-between">
                                <button
                                    type="button"
                                    onClick={() => moveTo(idx, idx - 1)}
                                    disabled={idx === 0}
                                    aria-label={`Move slide ${idx + 1} earlier`}
                                    className="w-7 h-7 rounded-full bg-black/70 hover:bg-black text-white inline-flex items-center justify-center cursor-pointer disabled:invisible"
                                >
                                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => moveTo(idx, idx + 1)}
                                    disabled={idx === slides.length - 1}
                                    aria-label={`Move slide ${idx + 1} later`}
                                    className="w-7 h-7 rounded-full bg-black/70 hover:bg-black text-white inline-flex items-center justify-center cursor-pointer disabled:invisible"
                                >
                                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                            </div>
                        )}
                    </li>
                ))}
            </ul>
            {cropIndex !== null && slides[cropIndex] && (
                <CropPhoto
                    src={slides[cropIndex]}
                    aspects={SLIDE_SHAPES}
                    maxSide={1800}
                    onSave={saveCrop}
                    onClose={() => setCropIndex(null)}
                />
            )}
        </section>
    );
}

/** Site-wide settings. Nothing is saved until "Save settings" is pressed. */
export default function SettingsPanel({ siteSettings, onSave }) {
    const [form, setForm] = useState(siteSettings || {});
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (siteSettings) setForm(siteSettings);
    }, [siteSettings]);

    const set = (patch) => {
        setForm((prev) => ({ ...prev, ...patch }));
        setSaved(false);
    };

    const submit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError('');
        try {
            await onSave(form);
            setSaved(true);
        } catch (err) {
            setError(err.message || 'Settings could not be saved.');
        } finally {
            setSaving(false);
        }
    };

    const stripeReady = Boolean(siteSettings?.stripeConfigured);

    return (
        <form onSubmit={submit} className="p-4 sm:p-6 overflow-y-auto custom-scrollbar space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <PaymentSettings form={form} set={set} stripeReady={stripeReady} />
                <div className="space-y-5">
                    <PromoSettings form={form} set={set} />
                    <DeliverySettings form={form} set={set} />
                    <ContactSettings form={form} set={set} />
                </div>
                <HomepageSettings form={form} set={set} />
                <HeroSlidesSettings form={form} set={set} onError={setError} />
            </div>

            <div className="sticky bottom-0 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-white/95 backdrop-blur border-t border-stone-200 flex flex-wrap items-center justify-end gap-3">
                {error && (
                    <span role="alert" className="text-sm text-red-700">
                        {error}
                    </span>
                )}
                {saved && (
                    <span role="status" className="text-sm font-semibold text-emerald-800 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Settings saved
                    </span>
                )}
                <button
                    type="submit"
                    disabled={saving}
                    className="px-7 py-3 rounded-full bg-ink hover:bg-bronze-strong disabled:bg-stone-400 text-white text-sm font-semibold flex items-center gap-2 transition cursor-pointer"
                >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Save className="w-4 h-4" aria-hidden="true" />}
                    Save settings
                </button>
            </div>
        </form>
    );
}
