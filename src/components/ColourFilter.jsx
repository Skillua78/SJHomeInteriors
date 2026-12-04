import { resolveColorHex } from '../utils/colors';

/**
 * Colour filter for the shop. Only lists the colours offered by the products in the
 * current category / subcategory / search (worked out by the API), never every colour.
 *
 * @param colours  [{ name, count }] from the catalogue
 * @param value    the chosen colour, or 'All'
 */
export default function ColourFilter({ colours = [], value = 'All', onChange, customColors }) {
    const active = value && value !== 'All' ? value : '';
    const list = [...colours];
    // Keep the chosen colour visible (so it can be cleared) even when nothing matches it any more.
    if (active && !list.some((c) => c.name.toLowerCase() === active.toLowerCase())) {
        list.unshift({ name: active, count: 0 });
    }
    if (list.length < 2 && !active) return null;

    const pillClass = (selected) =>
        `press min-h-11 pl-2.5 pr-4 rounded-full text-sm font-semibold shrink-0 flex items-center gap-2 border ${
            selected
                ? 'bg-ink text-white border-ink'
                : 'bg-white text-stone-700 border-stone-300 hover:border-bronze'
        }`;

    return (
        <div className="relative mt-2 -mx-4 sm:mx-0 after:pointer-events-none after:content-[''] after:absolute after:inset-y-0 after:right-0 after:w-10 after:bg-gradient-to-l after:from-cream after:to-transparent sm:after:hidden">
            <div
                className="flex items-center gap-2 px-4 pr-10 sm:px-0 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:overflow-visible"
                role="group"
                aria-label="Filter by colour"
            >
                <span className="text-xs font-bold uppercase tracking-widest text-stone-500 shrink-0 mr-1">Colour</span>
                <button
                    type="button"
                    aria-pressed={!active}
                    onClick={() => onChange('All')}
                    className={`${pillClass(!active)} !pl-4`}
                >
                    All colours
                </button>
                {list.map((colour) => {
                    const selected = active.toLowerCase() === colour.name.toLowerCase();
                    return (
                        <button
                            key={colour.name}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => onChange(selected ? 'All' : colour.name)}
                            className={pillClass(selected)}
                        >
                            <span
                                aria-hidden="true"
                                className={`w-5 h-5 rounded-full border ${selected ? 'border-white/70' : 'border-stone-300'}`}
                                style={{ backgroundColor: resolveColorHex(colour.name, customColors) }}
                            />
                            {colour.name}
                            <span className={`text-xs font-medium ${selected ? 'text-white/70' : 'text-stone-500'}`}>
                                {colour.count}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
