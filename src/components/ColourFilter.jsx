import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { resolveColorHex } from '../utils/colors';

/**
 * Colour filter for the shop: one compact "Colour" button that opens a searchable list.
 * The list only holds the colours offered by the products in the current category,
 * subcategory or search (worked out by the API), most common first.
 * On phones it opens as a sheet from the bottom of the screen.
 *
 * @param colours  [{ name, count }] from the catalogue
 * @param value    the chosen colour, or 'All'
 */
export default function ColourFilter({ colours = [], value = 'All', onChange, customColors }) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const wrapRef = useRef(null);
    const buttonRef = useRef(null);
    const inputRef = useRef(null);
    const listRef = useRef(null);

    const active = value && value !== 'All' ? value : '';
    const options = useMemo(() => {
        const list = [...colours];
        // Keep the chosen colour listed (so it shows as ticked) even when nothing matches it any more.
        if (active && !list.some((c) => c.name.toLowerCase() === active.toLowerCase())) {
            list.unshift({ name: active, count: 0 });
        }
        return list;
    }, [colours, active]);

    const shown = useMemo(() => {
        const q = query.trim().toLowerCase();
        return q ? options.filter((c) => c.name.toLowerCase().includes(q)) : options;
    }, [options, query]);

    const close = (refocus = false) => {
        setOpen(false);
        setQuery('');
        if (refocus) buttonRef.current?.focus();
    };

    const choose = (name) => {
        onChange(name);
        close(true);
    };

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
    const optionButtons = () => [...(listRef.current?.querySelectorAll('button[data-option]') || [])];
    const onListKeyDown = (e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        const buttons = optionButtons();
        const index = buttons.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') buttons[Math.min(buttons.length - 1, index + 1)]?.focus();
        else if (index <= 0) inputRef.current?.focus();
        else buttons[index - 1]?.focus();
    };

    if (options.length < 2 && !active) return null;

    const swatch = (name, size = 'w-5 h-5') => (
        <span
            aria-hidden="true"
            className={`${size} rounded-full border border-stone-300 shrink-0`}
            style={{ backgroundColor: resolveColorHex(name, customColors) }}
        />
    );

    const option = (name, label, count, selected) => (
        <li key={name || 'all'} role="option" aria-selected={selected}>
            <button
                type="button"
                data-option
                onClick={() => choose(name || 'All')}
                className={`w-full min-h-11 px-3 rounded-xl text-left text-sm flex items-center gap-3 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-bronze ${
                    selected ? 'bg-cream font-semibold text-ink' : 'text-stone-700 hover:bg-stone-100'
                }`}
            >
                {name ? swatch(name) : <span aria-hidden="true" className="w-5 h-5 rounded-full shrink-0 bg-[conic-gradient(#b8a38a,#5b6b4e,#2f4a6b,#8f8f8f,#e9e2d6,#b8a38a)]" />}
                <span className="flex-1 min-w-0 truncate">{label}</span>
                {count !== null && <span className="text-xs text-stone-500 tabular-nums">{count}</span>}
                <Check
                    className={`w-4 h-4 text-bronze shrink-0 ${selected ? '' : 'invisible'}`}
                    aria-hidden="true"
                />
            </button>
        </li>
    );

    return (
        <div ref={wrapRef} className="relative">
            <div
                className={`h-11 rounded-full text-sm font-semibold border inline-flex items-center transition ${
                    active ? 'bg-ink border-ink text-white' : 'bg-white border-stone-300 text-ink hover:border-ink'
                }`}
            >
                <button
                    ref={buttonRef}
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={open}
                    aria-label={active ? `Colour: ${active}. Change colour` : 'Filter by colour'}
                    onClick={() => (open ? close() : setOpen(true))}
                    className={`press h-full inline-flex items-center gap-2 rounded-full ${active ? 'pl-2.5 pr-1.5' : 'pl-4 pr-3.5'}`}
                >
                    {active && swatch(active)}
                    <span className="max-w-[9rem] truncate">{active || 'Colour'}</span>
                    {!active && (
                        <ChevronDown
                            className={`w-4 h-4 opacity-70 transition-transform ${open ? 'rotate-180' : ''}`}
                            aria-hidden="true"
                        />
                    )}
                </button>
                {active && (
                    <button
                        type="button"
                        onClick={() => onChange('All')}
                        aria-label={`Clear the ${active} colour filter`}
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
                                            choose(shown[0].name);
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
                            className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2 sm:p-1.5 sm:max-h-80"
                        >
                            {!query.trim() && option('', 'All colours', null, !active)}
                            {shown.map((c) =>
                                option(c.name, c.name, c.count, active.toLowerCase() === c.name.toLowerCase())
                            )}
                            {shown.length === 0 && (
                                <li className="px-3 py-4 text-sm text-stone-500">No colours match “{query.trim()}”.</li>
                            )}
                        </ul>
                    </div>
                </>
            )}
        </div>
    );
}
