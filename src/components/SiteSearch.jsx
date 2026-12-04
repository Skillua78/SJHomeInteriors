import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, Loader2, Search } from 'lucide-react';
import { api, isApiUnavailable } from '../utils/api';
import { sizedImage } from '../utils/security';
import { formatGBP } from '../../shared/pricing.js';
import { isListingSoldOut } from '../../shared/stock.js';
import { initialProducts } from '../data/products';
import { localListProducts } from '../utils/catalogModel';

const PAGE = 5; // results shown at first, and added by "Show more"
const MIN_CHARS = 2;

/** Live results for the search box: a few best matches at a time. */
function useSuggestions(query) {
    const [state, setState] = useState({ items: [], total: 0, nextOffset: null, loading: false, error: '' });
    const requestId = useRef(0);
    const term = query.trim();

    const fetchPage = useCallback(
        async (offset) => {
            const params = { q: term, sort: 'relevance', limit: PAGE, offset };
            try {
                return await api.listProducts(params);
            } catch (err) {
                if (!isApiUnavailable(err)) throw err;
                return localListProducts(initialProducts, params); // plain `vite dev`: demo catalogue
            }
        },
        [term]
    );

    useEffect(() => {
        const id = ++requestId.current;
        if (term.length < MIN_CHARS) {
            setState({ items: [], total: 0, nextOffset: null, loading: false, error: '' });
            return undefined;
        }
        setState((s) => ({ ...s, loading: true, error: '' }));
        const timer = setTimeout(() => {
            fetchPage(0)
                .then((page) => {
                    if (id !== requestId.current) return;
                    setState({
                        items: page.items || [],
                        total: page.total ?? (page.items || []).length,
                        nextOffset: page.nextOffset ?? null,
                        loading: false,
                        error: '',
                    });
                })
                .catch(() => {
                    if (id !== requestId.current) return;
                    setState({ items: [], total: 0, nextOffset: null, loading: false, error: 'Search is not available right now.' });
                });
        }, 180);
        return () => clearTimeout(timer);
    }, [term, fetchPage]);

    const loadMore = useCallback(async () => {
        if (state.nextOffset === null || state.loading) return;
        const id = requestId.current;
        setState((s) => ({ ...s, loading: true }));
        try {
            const page = await fetchPage(state.nextOffset);
            if (id !== requestId.current) return;
            setState((s) => {
                const seen = new Set(s.items.map((p) => p.id));
                return {
                    ...s,
                    items: [...s.items, ...(page.items || []).filter((p) => !seen.has(p.id))],
                    nextOffset: page.nextOffset ?? null,
                    loading: false,
                };
            });
        } catch {
            if (id === requestId.current) setState((s) => ({ ...s, loading: false }));
        }
    }, [fetchPage, state.nextOffset, state.loading]);

    return { ...state, term, ready: term.length >= MIN_CHARS, loadMore };
}

/** The product name with the searched words in bold. */
function Highlight({ text, term }) {
    const words = term
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!words.length) return text;
    const parts = String(text).split(new RegExp(`(${words.join('|')})`, 'ig'));
    return parts.map((part, i) =>
        i % 2 === 1 ? (
            <strong key={i} className="font-bold text-ink">
                {part}
            </strong>
        ) : (
            part
        )
    );
}

/**
 * Header search with live results. Typing shows the best few matches (photo, name, price);
 * "Show more" adds a few more, and "See all" shows every match in the shop grid.
 *
 * @param variant  'desktop' (results float under the box) or 'mobile' (results sit in the menu)
 * @param onOpenProduct  open a product from a result
 * @param onSeeAll  show every match in the shop grid
 */
export default function SiteSearch({
    value,
    onChange,
    onOpenProduct,
    onSeeAll,
    variant = 'desktop',
    inputRef: outerRef,
    inputClassName = '',
}) {
    const [open, setOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const wrapRef = useRef(null);
    const ownRef = useRef(null);
    const inputRef = outerRef || ownRef;
    const listId = useId();
    const results = useSuggestions(value);
    const showPanel = open && results.ready;
    const isDesktop = variant === 'desktop';

    useEffect(() => setActiveIndex(-1), [results.term]);

    useEffect(() => {
        if (!open) return undefined;
        const onPointerDown = (e) => {
            if (!wrapRef.current?.contains(e.target)) setOpen(false);
        };
        document.addEventListener('pointerdown', onPointerDown);
        return () => document.removeEventListener('pointerdown', onPointerDown);
    }, [open]);

    const openProduct = (product) => {
        setOpen(false);
        inputRef.current?.blur();
        onOpenProduct(product);
    };

    const seeAll = () => {
        setOpen(false);
        inputRef.current?.blur();
        onSeeAll();
    };

    const onKeyDown = (e) => {
        if (e.key === 'Escape') {
            setOpen(false);
            return;
        }
        if (e.key === 'Enter') {
            e.preventDefault();
            if (showPanel && results.items[activeIndex]) openProduct(results.items[activeIndex]);
            else if (value.trim()) seeAll();
            return;
        }
        if (!showPanel || !results.items.length) return;
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setOpen(true);
            setActiveIndex((i) => Math.min(results.items.length - 1, i + 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIndex((i) => Math.max(-1, i - 1));
        }
    };

    // Keep the highlighted result in view when moving with the arrow keys.
    useEffect(() => {
        if (activeIndex < 0) return;
        document.getElementById(`${listId}-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
    }, [activeIndex, listId]);

    const remaining = Math.max(0, results.total - results.items.length);

    return (
        <div ref={wrapRef} className="relative">
            <label className="relative block">
                <span className="sr-only">Search furniture</span>
                <input
                    ref={inputRef}
                    type="search"
                    maxLength={80}
                    value={value}
                    onChange={(e) => {
                        onChange(e.target.value);
                        setOpen(true);
                    }}
                    onFocus={() => setOpen(true)}
                    onKeyDown={onKeyDown}
                    role="combobox"
                    aria-expanded={showPanel}
                    aria-controls={listId}
                    aria-autocomplete="list"
                    aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
                    placeholder="Search sofas, beds, tables…"
                    autoComplete="off"
                    className={inputClassName}
                />
                <Search
                    className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                />
            </label>

            {showPanel && (
                <div
                    className={
                        isDesktop
                            ? 'absolute right-0 top-full mt-2 w-[26rem] max-w-[calc(100vw-2rem)] rounded-2xl bg-white border border-stone-200 shadow-2xl z-50 overflow-hidden'
                            : 'mt-2 rounded-2xl bg-white border border-stone-200 overflow-hidden'
                    }
                >
                    <p className="sr-only" role="status" aria-live="polite">
                        {results.loading ? 'Searching' : `${results.total} ${results.total === 1 ? 'result' : 'results'}`}
                    </p>

                    {results.error ? (
                        <p className="px-4 py-5 text-sm text-stone-600">{results.error}</p>
                    ) : results.items.length === 0 ? (
                        <div className="px-4 py-5 text-sm text-stone-600 flex items-center gap-2">
                            {results.loading ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin text-bronze" aria-hidden="true" /> Searching…
                                </>
                            ) : (
                                <>No furniture matches “{results.term}”. Try a simpler word, like “sofa” or “bed”.</>
                            )}
                        </div>
                    ) : (
                        <>
                            <ul
                                id={listId}
                                role="listbox"
                                aria-label="Search results"
                                className={`overflow-y-auto overscroll-contain p-1.5 ${isDesktop ? 'max-h-[26rem]' : 'max-h-[50svh]'}`}
                            >
                                {results.items.map((product, index) => {
                                    const was =
                                        Number(product.previousPrice) > Number(product.price)
                                            ? Number(product.previousPrice)
                                            : null;
                                    const soldOut = isListingSoldOut(product);
                                    const image = sizedImage(product.image, 160);
                                    return (
                                        <li
                                            key={product.id}
                                            id={`${listId}-${index}`}
                                            role="option"
                                            aria-selected={index === activeIndex}
                                        >
                                            <button
                                                type="button"
                                                tabIndex={-1}
                                                onClick={() => openProduct(product)}
                                                onMouseEnter={() => setActiveIndex(index)}
                                                className={`w-full p-2 rounded-xl flex items-center gap-3 text-left transition ${
                                                    index === activeIndex ? 'bg-cream' : 'hover:bg-cream'
                                                }`}
                                            >
                                                <span className="w-14 h-14 rounded-lg bg-stone-100 overflow-hidden shrink-0">
                                                    {image && (
                                                        <img
                                                            src={image}
                                                            alt=""
                                                            loading="lazy"
                                                            decoding="async"
                                                            className="w-full h-full object-cover"
                                                        />
                                                    )}
                                                </span>
                                                <span className="flex-1 min-w-0">
                                                    <span className="block text-sm text-stone-700 leading-snug line-clamp-2">
                                                        <Highlight text={product.name} term={results.term} />
                                                    </span>
                                                    <span className="block text-xs text-stone-500 truncate mt-0.5">
                                                        {product.subcategory || product.category}
                                                        {soldOut && <span className="ml-1.5 font-semibold text-stone-700">· Sold out</span>}
                                                    </span>
                                                </span>
                                                <span className="text-right shrink-0">
                                                    {product.hasOptions && (
                                                        <span className="block text-[11px] text-stone-500 leading-none">From</span>
                                                    )}
                                                    <span className="block text-sm font-bold text-ink tabular-nums">
                                                        {formatGBP(product.price)}
                                                    </span>
                                                    {was && (
                                                        <span className="block text-xs text-stone-500 line-through tabular-nums">
                                                            <span className="sr-only">Was </span>
                                                            {formatGBP(was)}
                                                        </span>
                                                    )}
                                                </span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>

                            <div className="flex items-center justify-between gap-2 px-3 py-2 border-t border-stone-100 bg-stone-50/60">
                                {results.nextOffset !== null ? (
                                    <button
                                        type="button"
                                        onClick={results.loadMore}
                                        disabled={results.loading}
                                        className="min-h-11 px-3 rounded-full text-sm font-semibold text-bronze-deep hover:bg-white inline-flex items-center gap-1.5 disabled:opacity-60"
                                    >
                                        {results.loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                                        Show {Math.min(PAGE, remaining) || PAGE} more
                                    </button>
                                ) : (
                                    <span />
                                )}
                                <button
                                    type="button"
                                    onClick={seeAll}
                                    className="min-h-11 px-4 rounded-full text-sm font-semibold bg-ink text-white hover:bg-bronze-strong inline-flex items-center gap-1.5"
                                >
                                    See all {results.total}
                                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                                </button>
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
