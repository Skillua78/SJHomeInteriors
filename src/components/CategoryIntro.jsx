import { ChevronRight } from 'lucide-react';
import { categoryPath } from '../../shared/categoryPages.js';
import { inAppClick } from '../utils/productLink';

/**
 * Header of a category page (/sofas): breadcrumb, heading and a short intro, shown in
 * place of the home page slideshow when a visitor arrives on a category's own address.
 */
export default function CategoryIntro({ page, text, onSelectCategory, onHome }) {
    if (!page || !text) return null;
    const isSub = page.subcategory !== 'All';
    return (
        <section className="bg-white border-b border-stone-200/80">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-8 sm:pb-10">
                <nav aria-label="Breadcrumb">
                    <ol className="flex flex-wrap items-center gap-1 text-sm text-stone-600">
                        <li>
                            <a href="/" onClick={inAppClick(onHome)} className="hover:text-bronze-deep underline-offset-4 hover:underline">
                                Home
                            </a>
                        </li>
                        <li aria-hidden="true">
                            <ChevronRight className="w-3.5 h-3.5" />
                        </li>
                        <li>
                            {isSub ? (
                                <a
                                    href={categoryPath(page.category)}
                                    onClick={inAppClick(() => onSelectCategory(page.category))}
                                    className="hover:text-bronze-deep underline-offset-4 hover:underline"
                                >
                                    {page.category}
                                </a>
                            ) : (
                                <span aria-current="page" className="font-semibold text-ink">
                                    {page.category}
                                </span>
                            )}
                        </li>
                        {isSub && (
                            <>
                                <li aria-hidden="true">
                                    <ChevronRight className="w-3.5 h-3.5" />
                                </li>
                                <li>
                                    <span aria-current="page" className="font-semibold text-ink">
                                        {page.subcategory}
                                    </span>
                                </li>
                            </>
                        )}
                    </ol>
                </nav>
                <h1 className="mt-3 font-serif text-[2rem] sm:text-5xl font-semibold leading-tight text-ink">
                    {text.heading}
                </h1>
                <p className="mt-3 max-w-3xl text-base sm:text-lg text-stone-700 leading-relaxed">{text.intro}</p>
            </div>
        </section>
    );
}
