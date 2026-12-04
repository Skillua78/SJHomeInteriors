import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { resolveColorHex } from '../utils/colors';

const MAX_CHOSEN = 12; // matches MAX_COLOUR_FILTERS in server/products.js

/**
 * Colour filter for the shop: one "Colour" button that opens a searchable list where
 * customers tick one or more colours (products in any of them are shown).
 * The list only holds the colours offered by the products in the current category,
 * subcategory or search (worked out by the API), most common first.
 * On phones it opens as a sheet from the bottom of the screen.
 *
 * @param colours  [{ name, count }] from the catalogue
 * @param value    the chosen colour names ([] = all colours)
 * @param onChange a state setter: called with the new list, or with an updater function
 */
export default function ColourFilter({ colours = [], value = [], onChange, customColors }) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const wrapRef = useRef(null);
    const buttonRef = useRef(null);
    const inputRef = useRef(null);
    const listRef = useRef(null);

    const chosen = value;
    const isChosen = (name) => chosen.some((c) => c.toLowerCase() === name.toLowerCase());

    const options = useMemo(() => {
        const list = [...colours];
        // Keep chosen colours listed (so they can be unticked) even when nothing matches them any more.
        for (const name of chosen) {
            if (!list.some((c) => c.name.toLowerCase() === name.toLowerCase())) list.push({ name, count: 0 });
        }
        return list;
    }, [colours, chosen]);

    // Chosen colours stay at the top while the list is open, so they are easy to find again.
    const [pinned, setPinned] = useState([]);
    const shown = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (q) return options.filter((c) => c.name.toLowerCase().includes(q));
        const top = pinned.map((name) => options.find((c) => c.name === name)).filter(Boolean);
        return [...top, ...options.filter((c) => !pinned.includes(c.name))];
    }, [options, query, pinned]);

    const openList = () => {
        setPinned(options.filter((c) => isChosen(c.name)).map((c) => c.name));
        setOpen(true);
    };

    const close = (refocus = false) => {
        setOpen(false);
        setQuery('');
        if (refocus) buttonRef.current?.focus();
    };

    // Works from the latest list (onChange is a state setter), so quick taps never undo each other.
    const toggle = (name) =>
        onChange((prev) => {
            const has = prev.some((c) => c.toLowerCase() === name.toLowerCase());
            if (has) return prev.filter((c) => c.toLowerCase() !== name.toLowerCase());
            return prev.length < MAX_CHOSEN ? [...prev, name] : prev;
        });

    useEffect(() => {
        if (!open) return undefined;
        const onPointerDown = (e) => {
            if (!wrapRef.current?.contains(e.target)) close();
        };
        const onKeyDown = (e) => {
            if (e.key === 'Escape') close(true);
        };
        document.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('keydown', onKeyDown);
        // Type straight away on a computer; on a phone wait for a tap so the keyboard does not cover the list.
        if (window.matchMedia?.('(min-width: 640px)').matches) inputRef.current?.focus();
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('keydown', onKeyDown);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    // Arrow keys move between the search box and the colours.
    const onListKeyDown = (e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        const buttons = [...(listRef.current?.querySelectorAll('button[data-option]') || [])];
        const index = buttons.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') buttons[Math.min(buttons.length - 1, index + 1)]?.focus();
        else if (index <= 0) inputRef.current?.focus();
        else buttons[index - 1]?.focus();
    };

    if (options.length < 2 && chosen.length === 0) return null;

    const swatch = (name, extra = '') => (
        <span
            aria-hidden="true"
            className={`w-5 h-5 rounded-full border border-stone-300 shrink-0 ${extra}`}
            style={{ backgroundColor: resolveColorHex(name, customColors) }}
        />
    );

    const label =
        chosen.length === 0 ? 'Colour' : chosen.length === 1 ? chosen[0] : `${chosen.length} colours`;

    return (
        <div ref={wrapRef} className="relative">
            <div
                className={`h-11 rounded-full text-sm font-semibold border inline-flex items-center transition ${
                    chosen.length ? 'bg-ink border-ink text-white' : 'bg-white border-stone-300 text-ink hover:border-ink'
                }`}
            >
                <button
                    ref={buttonRef}
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={open}
                    aria-label={chosen.length ? `Colours: ${chosen.join(', ')}. Change colours` : 'Filter by colour'}
                    onClick={() => (open ? close() : openList())}
                    className={`press h-full inline-flex items-center gap-2 rounded-full ${chosen.length ? 'pl-2.5 pr-1.5' : 'pl-4 pr-3.5'}`}
                >
                    {chosen.length > 0 && (
                        <span className="flex items-center">
                            {chosen.slice(0, 3).map((name, i) => swatch(name, i ? '-ml-2 ring-2 ring-ink' : 'ring-2 ring-ink'))}
                        </span>
                    )}
                    <span className="max-w-[9rem] truncate">{label}</span>
                    {chosen.length === 0 && (
                        <ChevronDown
                            className={`w-4 h-4 opacity-70 transition-transform ${open ? 'rotate-180' : ''}`}
                            aria-hidden="true"
                        />
                    )}
                </button>
                {chosen.length > 0 && (
                    <button
                        type="button"
                        onClick={() => onChange([])}
                        aria-label="Clear the colour filter"
                        className="press h-11 w-10 inline-flex items-center justify-center rounded-full hover:bg-white/15"
                    >
                        <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                )}
            </div>

            {open && (
                <>
                    {/* Phones: dim the page behind the sheet. */}
                    <div className="fixed inset-0 bg-ink/40 z-40 sm:hidden" aria-hidden="true" onClick={() => close()} />
                    <div
                        className="fixed inset-x-0 bottom-0 z-50 max-h-[75vh] flex flex-col rounded-t-3xl bg-white shadow-2xl
                                   sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-0 sm:top-full sm:mt-1.5 sm:w-72 sm:max-h-none sm:rounded-2xl sm:border sm:border-stone-200 sm:shadow-xl sm:z-30"
                        onKeyDown={onListKeyDown}
                    >
                        <div className="flex items-center justify-between px-4 pt-4 pb-1 sm:hidden">
                            <span className="font-semibold text-ink">Colour</span>
                            <button
                                type="button"
                                onClick={() => close(true)}
                                aria-label="Close"
                                className="w-11 h-11 -mr-2 inline-flex items-center justify-center rounded-full hover:bg-stone-100"
                            >
                                <X className="w-5 h-5" aria-hidden="true" />
                            </button>
                        </div>
                        <div className="p-2 sm:p-1.5 sm:pb-0">
                            <label className="relative block">
                                <span className="sr-only">Search colours</span>
                                <Search
                                    className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                                    aria-hidden="true"
                                />
                                <input
                                    ref={inputRef}
                                    type="search"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && shown[0]) {
                                            e.preventDefault();
                                            toggle(shown[0].name);
                                            setQuery('');
                                        }
                                    }}
                                    placeholder={`Search ${options.length} colours`}
                                    className="w-full h-11 pl-9 pr-3 rounded-xl bg-stone-100 text-base sm:text-sm text-ink placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-bronze"
                                />
                            </label>
                        </div>
                        <ul
                            ref={listRef}
                            role="listbox"
                            aria-label="Colours"
                            aria-multiselectable="true"
                            className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2 sm:p-1.5 sm:max-h-80"
                        >
                            {shown.map((c) => {
                                const selected = isChosen(c.name);
                                return (
                                    <li key={c.name} role="option" aria-selected={selected}>
                                        <button
                                            type="button"
                                            data-option
                                            onClick={() => toggle(c.name)}
                                            className={`w-full min-h-11 px-3 rounded-xl text-left text-sm flex items-center gap-3 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-bronze ${
                                                selected ? 'bg-cream font-semibold text-ink' : 'text-stone-700 hover:bg-stone-100'
                                            }`}
                                        >
                                            <span
                                                aria-hidden="true"
                                                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                                                    selected ? 'bg-ink border-ink text-white' : 'bg-white border-stone-400'
                                                }`}
                                            >
                                                {selected && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                                            </span>
                                            {swatch(c.name)}
                                            <span className="flex-1 min-w-0 truncate">{c.name}</span>
                                            <span className="text-xs text-stone-500 tabular-nums">{c.count}</span>
                                        </button>
                                    </li>
                                );
                            })}
                            {shown.length === 0 && (
                                <li className="px-3 py-4 text-sm text-stone-500">No colours match “{query.trim()}”.</li>
                            )}
                        </ul>
                        <div className="flex items-center justify-between gap-2 p-2 sm:p-1.5 border-t border-stone-100">
                            <button
                                type="button"
                                onClick={() => onChange([])}
                                disabled={chosen.length === 0}
                                className="min-h-11 px-3 rounded-full text-sm font-semibold text-bronze-deep hover:bg-stone-100 disabled:opacity-40 disabled:hover:bg-transparent"
                            >
                                Clear
                            </button>
                            <button
                                type="button"
                                onClick={() => close(true)}
                                className="min-h-11 px-5 rounded-full text-sm font-semibold bg-ink text-white hover:bg-bronze-strong"
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
