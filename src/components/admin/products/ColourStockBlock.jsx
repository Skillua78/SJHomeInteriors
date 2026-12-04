import { splitColorsAndFinishes } from '../../../utils/colors';
import { inputClass, panelClass } from '../adminUi';

/**
 * Stock per colour. Blank = not tracked, 0 = that colour is sold out (customers can
 * only enquire), any other number is the count left.
 */
export default function ColourStockBlock({ form, update }) {
    const { colors, selectableFinishes } = splitColorsAndFinishes(form.selectedColors);
    const choices = colors.length > 0 ? colors : selectableFinishes;
    if (choices.length === 0) return null;

    const setCount = (colour, value) =>
        update((prev) => ({ colorStock: { ...(prev.colorStock || {}), [colour]: value } }));
    const soldOutCount = choices.filter((c) => String(form.colorStock?.[c] ?? '').trim() === '0').length;

    return (
        <section className={panelClass} aria-labelledby="pf-colour-stock-title">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 id="pf-colour-stock-title" className="text-sm font-semibold text-ink">
                    Stock per colour
                </h3>
                {soldOutCount > 0 && (
                    <span className="text-xs font-semibold text-stone-700">
                        {soldOutCount === choices.length ? 'Every colour sold out' : `${soldOutCount} sold out`}
                    </span>
                )}
            </div>
            <p className="text-[11px] text-stone-500 -mt-1">
                Leave blank if you do not track a colour. Enter 0 to mark it sold out: customers can still see it
                and send an enquiry, but cannot order it.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {choices.map((colour) => {
                    const value = form.colorStock?.[colour] ?? '';
                    const soldOut = String(value).trim() === '0';
                    const id = `pf-colour-stock-${colour.replace(/[^a-z0-9]+/gi, '-')}`;
                    return (
                        <div key={colour} className="flex items-center gap-2">
                            <label htmlFor={id} className="flex-1 min-w-0 text-xs font-medium text-stone-700 truncate">
                                {colour}
                                {soldOut && <span className="ml-1 text-[10px] font-bold uppercase text-red-700">Sold out</span>}
                            </label>
                            <input
                                id={id}
                                type="number"
                                min="0"
                                inputMode="numeric"
                                value={value}
                                onChange={(e) => setCount(colour, e.target.value)}
                                placeholder="-"
                                className={`${inputClass} !w-20 !py-1.5 text-center`}
                            />
                            <button
                                type="button"
                                onClick={() => setCount(colour, soldOut ? '' : '0')}
                                className="text-[11px] font-semibold text-bronze-deep hover:underline whitespace-nowrap"
                            >
                                {soldOut ? 'Clear' : 'Sold out'}
                            </button>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
