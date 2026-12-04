import { useEffect, useMemo, useState } from 'react';
import { Flame, Sparkles, Edit3, Images, Scale, Check } from 'lucide-react';
import { sizedImage } from '../utils/security';
import { resolveColorHex, splitColorsAndFinishes } from '../utils/colors';
import { formatGBP } from '../../shared/pricing.js';
import StarRating from './ui/StarRating';
import {
    colourStockOf,
    firstAvailableChoice,
    isColourSoldOut,
    isEntirelySoldOut,
    isSelectionSoldOut,
} from '../../shared/stock.js';

const FALLBACK_IMAGE =
    'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=85';
const MAX_SWATCHES = 5;

/**
 * Catalogue card: photo, name, colours, price, action. The price block is pinned to the
 * bottom so cards in a row line up. Picking a colour swaps the photo when the admin has
 * tagged a photo with that colour.
 */
export default function ProductCard({
    product,
    onOpenModal,
    onAddToCart,
    isAdmin,
    onEditProduct,
    customColors,
    promo = null,
    isCompared = false,
    onToggleCompare,
    preferredColors = [],
}) {
    const { colors, selectableFinishes, staticFinishes } = useMemo(
        () => splitColorsAndFinishes(product.colors),
        [product.colors]
    );
    const choices = colors.length > 0 ? colors : selectableFinishes;
    // When the shop is filtered by colour, show each product in that colour.
    const preferredChoice = preferredColors
        .map((wanted) => choices.find((c) => c.toLowerCase() === wanted.toLowerCase() && !isColourSoldOut(product, c)))
        .find(Boolean);
    const [selectedColor, setSelectedColor] = useState(() => preferredChoice || firstAvailableChoice(product, choices));
    useEffect(() => {
        if (preferredChoice) setSelectedColor(preferredChoice);
    }, [preferredChoice]);

    const colourPhoto = sizedImage(product.colorImages?.[selectedColor] || '', 800);
    const image = colourPhoto || sizedImage(product.image, 800) || FALLBACK_IMAGE;
    // 0 means sold out, for the whole product or for one colour.
    const soldOut = isEntirelySoldOut(product, choices);
    const selectionSoldOut = isSelectionSoldOut(product, selectedColor);
    const colourCount = colourStockOf(product, selectedColor);
    const tracked = colourCount !== null || (product.stock !== null && product.stock !== undefined);
    const stock = colourCount !== null ? colourCount : tracked ? Number(product.stock) : null;
    const lowStock = !selectionSoldOut && tracked && stock > 0 && stock <= 3;

    const wasPrice =
        product.previousPrice && Number(product.previousPrice) > Number(product.price)
            ? Number(product.previousPrice)
            : null;
    const saving = wasPrice ? wasPrice - Number(product.price) : 0;

    const sizeFabricParts = [
        product.sizeCount > 1 ? `${product.sizeCount} sizes` : '',
        product.fabricCount > 1 ? `${product.fabricCount} fabrics` : '',
    ].filter(Boolean);
    const finishParts =
        selectableFinishes.length > 1
            ? [`${selectableFinishes.length} finishes`]
            : sizeFabricParts.length === 0 && staticFinishes.length > 0
              ? staticFinishes.slice(0, 2)
              : [];
    const optionSummary = [...sizeFabricParts, ...finishParts].join(' · ');
    const requiresModal = product.hasOptions || selectableFinishes.length > 1;

    // At most two image badges so the photo stays the hero.
    const badges = [];
    if (product.isHidden) badges.push({ text: 'Hidden', className: 'bg-amber-300 text-ink' });
    if (soldOut) badges.push({ text: 'Sold out', className: 'bg-ink text-white' });
    else if (product.badge) badges.push({ text: product.badge, className: 'bg-ink text-white' });
    if (saving >= 1) {
        badges.push(
            promo
                ? { text: promo.label, className: '', style: { background: promo.colours.from, color: promo.colours.text } }
                : { text: 'Sale', className: 'bg-red-700 text-white' }
        );
    }
    // At most two badges on the photo.
    if (badges.length < 2 && product.isTrending) {
        badges.push({ text: 'Trending', icon: Flame, className: 'bg-white/95 text-ink' });
    } else if (badges.length < 2 && product.isPopular) {
        badges.push({ text: 'Popular', icon: Sparkles, className: 'bg-white/95 text-ink' });
    }

    const open = () => onOpenModal(product, selectedColor);

    return (
        <article
            aria-label={product.name}
            className="group bg-white rounded-3xl overflow-hidden border border-stone-200/80 shadow-[0_1px_2px_rgba(28,27,24,0.04)] hover:shadow-[0_18px_40px_-20px_rgba(28,27,24,0.35)] hover:-translate-y-0.5 hover:border-stone-300 transition duration-300 ease-out flex flex-col h-full"
        >
            {/* The photo is multiplied onto a warm stone colour, so cut-outs on plain white take the
                same soft backdrop as room photos and the grid looks even. */}
            <div className="relative aspect-[5/4] overflow-hidden bg-[#F1EDE6]">
                <button
                    type="button"
                    onClick={open}
                    aria-label={`View ${product.name}`}
                    className="block w-full h-full focus-visible:outline-offset-[-4px]"
                >
                    <img
                        key={image}
                        src={image}
                        alt={colourPhoto ? `${product.name} in ${selectedColor}` : product.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover object-center mix-blend-multiply group-hover:scale-105 transition duration-700 ease-out"
                    />
                </button>

                {badges.length > 0 && (
                    <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1 max-w-[75%] pointer-events-none">
                        {badges.map(({ text, icon: Icon, className, style }) => (
                            <span
                                key={text}
                                style={style}
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide flex items-center gap-1 shadow-xs backdrop-blur-xs ${className}`}
                            >
                                {Icon && <Icon className="w-3 h-3 text-bronze" aria-hidden="true" />}
                                {text}
                            </span>
                        ))}
                    </div>
                )}

                {isAdmin && onEditProduct && (
                    <button
                        type="button"
                        onClick={() => onEditProduct(product)}
                        className="absolute top-2 right-2 min-h-11 px-3.5 rounded-full bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1 shadow-md transition"
                    >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" /> Edit
                    </button>
                )}

                {product.imageCount > 1 && (
                    <span className="absolute bottom-3 left-3 px-2 py-1 rounded-md text-[11px] font-semibold bg-ink/70 text-white flex items-center gap-1 pointer-events-none">
                        <Images className="w-3 h-3" aria-hidden="true" />
                        {product.imageCount}
                        <span className="sr-only"> photos</span>
                    </span>
                )}
            </div>

            <div className="p-5 flex flex-col flex-1">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-bronze-deep truncate">
                    {product.subcategory || product.category}
                </span>

                <h3 className="font-serif text-[1.375rem] font-semibold text-ink leading-tight mt-1 line-clamp-2">
                    <button
                        type="button"
                        onClick={open}
                        className="text-left min-h-11 py-1 hover:text-bronze-deep transition-colors"
                    >
                        {product.name}
                    </button>
                </h3>

                {product.rating && (
                    <StarRating value={product.rating.average} count={product.rating.count} className="mt-0.5" />
                )}

                {product.description && (
                    <p className="text-sm text-stone-600 mt-1.5 line-clamp-2 leading-relaxed">
                        {product.description}
                    </p>
                )}

                {(colors.length > 0 || optionSummary) && (
                    <div className="flex items-center gap-2 mt-2 min-h-11">
                        {colors.length > 0 && (
                            <div className="flex items-center -ml-2.5" role="group" aria-label="Choose a colour">
                                {colors.slice(0, MAX_SWATCHES).map((color) => {
                                    const selected = selectedColor === color;
                                    const colourSoldOut = isColourSoldOut(product, color);
                                    return (
                                        <button
                                            key={color}
                                            type="button"
                                            onClick={() => setSelectedColor(color)}
                                            aria-label={`${color} colour${colourSoldOut ? ', sold out' : ''}`}
                                            aria-pressed={selected}
                                            title={colourSoldOut ? `${color} - sold out` : color}
                                            className="w-11 h-11 flex items-center justify-center rounded-full"
                                        >
                                            <span
                                                aria-hidden="true"
                                                className={`relative w-6 h-6 rounded-full border overflow-hidden transition ${
                                                    selected
                                                        ? 'ring-2 ring-offset-2 ring-bronze border-stone-500'
                                                        : 'border-stone-300 hover:border-stone-500'
                                                } ${colourSoldOut ? 'opacity-50' : ''}`}
                                                style={{ backgroundColor: resolveColorHex(color, customColors) }}
                                            >
                                                {colourSoldOut && (
                                                    <span className="absolute left-1/2 top-[-2px] bottom-[-2px] w-[2px] -translate-x-1/2 rotate-45 bg-stone-700" />
                                                )}
                                            </span>
                                        </button>
                                    );
                                })}
                                {colors.length > MAX_SWATCHES && (
                                    <button
                                        type="button"
                                        onClick={open}
                                        className="min-w-11 h-11 px-1 text-xs font-semibold text-stone-600 hover:text-ink"
                                        aria-label={`See all ${colors.length} colours`}
                                    >
                                        +{colors.length - MAX_SWATCHES}
                                    </button>
                                )}
                            </div>
                        )}
                        {optionSummary && (
                            <span
                                className={`text-xs font-medium text-stone-500 truncate ${
                                    colors.length > 0 ? 'pl-1' : ''
                                }`}
                            >
                                {optionSummary}
                            </span>
                        )}
                    </div>
                )}

                {/* Everything below is pinned to the bottom so cards in a row line up. */}
                <div className="mt-auto pt-4 border-t border-stone-100">
                    <div className="flex items-baseline gap-x-2 gap-y-1 flex-wrap">
                        {requiresModal && (
                            <span className="text-xs font-medium text-stone-500">From</span>
                        )}
                        <span className="text-[1.625rem] leading-none font-bold text-ink tabular-nums tracking-tight">
                            {formatGBP(product.price)}
                        </span>
                        {wasPrice && (
                            <span className="text-sm text-stone-500 line-through tabular-nums">
                                <span className="sr-only">Was </span>
                                {formatGBP(wasPrice)}
                            </span>
                        )}
                        {saving >= 1 && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-800 border border-red-200">
                                Save {formatGBP(saving).replace('.00', '')}
                                {wasPrice ? ` (${Math.round((saving / wasPrice) * 100)}%)` : ''}
                            </span>
                        )}
                    </div>

                    {lowStock && (
                        <p className="text-xs font-semibold text-amber-800 mt-1.5">Only {stock} left in stock</p>
                    )}
                    {selectionSoldOut && !soldOut && (
                        <p className="text-xs font-semibold text-stone-700 mt-1.5">{selectedColor} is sold out</p>
                    )}

                    <div className="flex gap-2 mt-4">
                        {requiresModal ? (
                            <button
                                type="button"
                                onClick={open}
                                className="press flex-1 min-h-12 px-4 rounded-full text-sm font-semibold bg-ink hover:bg-bronze-strong text-white"
                            >
                                {soldOut ? 'Sold out · Enquire' : 'Choose options'}
                            </button>
                        ) : (
                            <>
                                {selectionSoldOut ? (
                                    <button
                                        type="button"
                                        onClick={open}
                                        className="press flex-1 min-h-12 px-4 rounded-full text-sm font-semibold border border-ink text-ink hover:bg-ink hover:text-white"
                                    >
                                        Sold out · Enquire
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => onAddToCart(product, { color: selectedColor })}
                                        className="press flex-1 min-h-12 px-4 rounded-full text-sm font-semibold bg-ink hover:bg-bronze-strong text-white"
                                    >
                                        Add to basket
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={open}
                                    className="press min-h-12 px-5 rounded-full text-sm font-semibold border border-stone-300 hover:border-ink text-ink"
                                >
                                    Details
                                </button>
                            </>
                        )}
                    </div>

                    {onToggleCompare && (
                        <button
                            type="button"
                            role="checkbox"
                            aria-checked={isCompared}
                            onClick={() => onToggleCompare(product)}
                            className={`mt-2 -mb-1 min-h-11 inline-flex items-center gap-2 text-xs font-semibold transition-colors ${
                                isCompared ? 'text-ink' : 'text-stone-600 hover:text-ink'
                            }`}
                        >
                            <span
                                aria-hidden="true"
                                className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                                    isCompared ? 'bg-ink border-ink text-white' : 'border-stone-400 bg-white'
                                }`}
                            >
                                {isCompared && <Check className="w-3.5 h-3.5" />}
                            </span>
                            <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                            {isCompared ? 'Added to compare' : 'Compare'}
                        </button>
                    )}
                </div>
            </div>
        </article>
    );
}
