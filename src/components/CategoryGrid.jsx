import { ArrowUpRight } from 'lucide-react';
import { sizedImage, validateSafeImageUrl } from '../utils/security';
import { categoryPath } from '../../shared/categoryPages.js';
import { inAppClick } from '../utils/productLink';

const DEFAULT_CATEGORY_IMAGES = {
    Sofas: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80',
    Beds: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80',
    Tables: 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=800&q=80',
    Chairs: 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?auto=format&fit=crop&w=800&q=80',
    Wardrobes: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80',
    Cabinets: 'https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=800&q=80',
    Outdoor: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=80',
};
const FALLBACK = DEFAULT_CATEGORY_IMAGES.Sofas;

// Full class names so Tailwind can see them; the grid adapts to how many categories exist.
const LG_COLUMNS = {
    1: 'lg:grid-cols-2',
    2: 'lg:grid-cols-2',
    3: 'lg:grid-cols-3',
    4: 'lg:grid-cols-4',
    5: 'lg:grid-cols-5',
};

/** Category tiles. `categories` comes from the catalogue facets: [{ name, count, image }]. */
export default function CategoryGrid({ categories = [], customCategories = {}, onSelectCategory }) {
    if (categories.length === 0) return null;

    const few = categories.length <= 4;
    const oddMobile = categories.length > 1 && categories.length % 2 === 1;

    return (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 border-b border-stone-200/80">
            <div className="mb-6 sm:mb-8">
                <span className="text-xs font-bold uppercase tracking-widest text-bronze-deep">
                    Browse by department
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">
                    Shop our collections
                </h2>
            </div>

            <div
                className={`grid grid-cols-2 sm:grid-cols-3 ${
                    LG_COLUMNS[categories.length] || 'lg:grid-cols-6'
                } gap-3 sm:gap-4`}
            >
                {categories.map((cat) => {
                    const coverSrc =
                        validateSafeImageUrl(customCategories?.[cat.name]) ||
                        sizedImage(cat.image, 800) ||
                        DEFAULT_CATEGORY_IMAGES[cat.name] ||
                        FALLBACK;
                    return (
                        <a
                            key={cat.name}
                            href={categoryPath(cat.name)}
                            onClick={inAppClick(() => onSelectCategory(cat.name))}
                            className={`group block relative ${
                                few ? 'aspect-[4/3]' : 'aspect-[4/5]'
                            } ${
                                oddMobile
                                    ? `last:col-span-2 sm:last:col-span-1 last:aspect-[2/1] ${
                                          few ? 'sm:last:aspect-[4/3]' : 'sm:last:aspect-[4/5]'
                                      }`
                                    : ''
                            } rounded-2xl overflow-hidden bg-stone-900 text-left cursor-pointer shadow-xs hover:shadow-xl transition`}
                        >
                            <img
                                src={coverSrc}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                onError={(e) => {
                                    if (e.currentTarget.src !== FALLBACK) e.currentTarget.src = FALLBACK;
                                }}
                                className="w-full h-full object-cover opacity-85 group-hover:scale-110 transition duration-500"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                            <div className="absolute bottom-3 left-3 right-3 sm:bottom-3.5 sm:left-3.5 sm:right-3.5 flex items-end justify-between gap-2 text-white">
                                <div className="min-w-0">
                                    <span className="block font-serif text-lg sm:text-xl font-semibold leading-tight truncate">
                                        {cat.name}
                                    </span>
                                    <span className="text-xs text-stone-200 font-medium">
                                        {cat.count} {cat.count === 1 ? 'item' : 'items'}
                                    </span>
                                </div>
                                <span className="shrink-0 w-8 h-8 rounded-full bg-white/25 border border-white/25 text-white flex items-center justify-center group-hover:bg-bronze-strong group-hover:border-bronze-strong transition">
                                    <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                                </span>
                            </div>
                        </a>
                    );
                })}
            </div>
        </section>
    );
}
