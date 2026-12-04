import { useState } from 'react';
import { Upload, X, Loader2 } from 'lucide-react';
import { compressImageFiles } from '../../../utils/image';
import { validateSafeImageUrl } from '../../../utils/security';
import { PROMO_THEMES, PROMO_PRESETS, promoColours, promoBackground, promoTextContrast } from '../../../utils/promoThemes';
import { inputClass, labelClass } from '../adminUi';

/** Ready-made promotions, theme, colours, picture and where the promotion shows. */
export default function PromoExtras({ form, set }) {
    const [busy, setBusy] = useState(false);
    const colours = promoColours(form);
    const lowContrast = promoTextContrast(colours) < 4.5;
    const image = validateSafeImageUrl(form.promoImage || '');

    const applyPreset = (preset) =>
        set({
            promoTheme: preset.theme,
            promoText: preset.text,
            promoSubtext: preset.subtext,
            promoBadge: preset.badge,
            promoEndDate: preset.endDate(new Date()),
        });

    const upload = async (e) => {
        const files = Array.from(e.target.files || []).slice(0, 1);
        e.target.value = '';
        setBusy(true);
        const { images } = await compressImageFiles(files, 1600);
        setBusy(false);
        if (images[0]) set({ promoImage: images[0] });
    };

    const colourField = (key, label, fallback) => (
        <label className="flex items-center gap-2 text-xs font-semibold text-stone-700">
            <input
                type="color"
                value={form[key] || fallback}
                onChange={(e) => set({ [key]: e.target.value })}
                className="w-10 h-10 rounded-lg border border-stone-300 cursor-pointer"
            />
            {label}
        </label>
    );

    return (
        <div className="space-y-4 pt-2 border-t border-stone-200">
            <div>
                <p className={labelClass}>Ready-made promotions</p>
                <div className="flex flex-wrap gap-2">
                    {PROMO_PRESETS.map((preset) => (
                        <button
                            key={preset.id}
                            type="button"
                            onClick={() => applyPreset(preset)}
                            className="min-h-10 px-3.5 rounded-full border border-stone-300 bg-white hover:border-ink text-xs font-semibold"
                        >
                            {preset.label}
                        </button>
                    ))}
                </div>
                <p className="text-[11px] text-stone-500 mt-1">Fills in the theme, wording and end date. Edit anything afterwards.</p>
            </div>

            <div>
                <label htmlFor="st-promo-theme" className={labelClass}>Theme</label>
                <select
                    id="st-promo-theme"
                    value={form.promoTheme || 'brand'}
                    onChange={(e) => set({ promoTheme: e.target.value })}
                    className={inputClass}
                >
                    {Object.entries(PROMO_THEMES).map(([key, t]) => (
                        <option key={key} value={key}>{t.label}</option>
                    ))}
                </select>
            </div>

            {form.promoTheme === 'custom' && (
                <div className="grid grid-cols-2 gap-3">
                    {colourField('promoColor', 'Background', '#1d2a27')}
                    {colourField('promoColor2', 'Background (fade to)', '#33433f')}
                    {colourField('promoTextColor', 'Text', '#ffffff')}
                    {colourField('promoAccent', 'Highlight', '#f0c48e')}
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                    <label htmlFor="st-promo-sub" className={labelClass}>Message (home page panel)</label>
                    <input id="st-promo-sub" maxLength={200} value={form.promoSubtext || ''} onChange={(e) => set({ promoSubtext: e.target.value })} className={inputClass} />
                </div>
                <div>
                    <label htmlFor="st-promo-badge" className={labelClass}>Badge on sale items</label>
                    <input id="st-promo-badge" maxLength={30} value={form.promoBadge || ''} onChange={(e) => set({ promoBadge: e.target.value })} placeholder="Christmas Sale" className={inputClass} />
                </div>
                <div>
                    <label htmlFor="st-promo-btn" className={labelClass}>Button text</label>
                    <input id="st-promo-btn" maxLength={30} value={form.promoButtonText || ''} onChange={(e) => set({ promoButtonText: e.target.value })} placeholder="Shop the offers" className={inputClass} />
                </div>
            </div>

            <div>
                <p className={labelClass}>Picture (home page panel)</p>
                <div className="flex items-center gap-3">
                    {image && (
                        <span className="relative w-24 h-16 rounded-lg overflow-hidden border border-stone-200">
                            <img src={image} alt="" className="w-full h-full object-cover" />
                            <button type="button" onClick={() => set({ promoImage: '' })} aria-label="Remove picture" className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-red-600 text-white">
                                <X className="w-3 h-3" />
                            </button>
                        </span>
                    )}
                    <label className="min-h-10 px-3.5 rounded-xl bg-white border border-stone-300 hover:border-ink text-xs font-semibold cursor-pointer flex items-center gap-1.5">
                        {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <Upload className="w-3.5 h-3.5" aria-hidden="true" />}
                        {image ? 'Change picture' : 'Upload picture'}
                        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} className="hidden" />
                    </label>
                </div>
            </div>

            <fieldset className="space-y-2">
                <legend className={labelClass}>Show the promotion</legend>
                {[
                    ['promoShowTop', 'Strip across the top of every page'],
                    ['promoShowHome', 'Large panel on the home page (shown only when the top strip is off)'],
                    ['promoShowProducts', 'Badge on sale items (cards and product view)'],
                ].map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={form[key] !== false} onChange={(e) => set({ [key]: e.target.checked })} className="w-4 h-4 accent-ink" />
                        {label}
                    </label>
                ))}
            </fieldset>

            <div>
                <p className={labelClass}>Preview</p>
                <div className="rounded-2xl p-4" style={{ background: promoBackground(colours), color: colours.text }}>
                    <p className="font-bold">{form.promoText || 'Your headline'}</p>
                    {form.promoSubtext && <p className="text-sm opacity-90">{form.promoSubtext}</p>}
                    <span className="inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold" style={{ background: colours.accent, color: colours.from }}>
                        {form.promoBadge || 'Badge'}
                    </span>
                </div>
                {lowContrast && (
                    <p className="text-xs text-red-700 font-semibold mt-1">The text colour is hard to read on this background. Pick a lighter or darker text colour.</p>
                )}
            </div>
        </div>
    );
}
