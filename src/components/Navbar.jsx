import { useEffect, useRef, useState } from 'react';
import { Search, ShoppingBag, User, ShieldAlert, MapPin, Menu, X, ArrowRight } from 'lucide-react';
import Logo from './Logo';
import SiteSearch from './SiteSearch';
import { categoryPath } from '../../shared/categoryPages.js';
import { inAppClick } from '../utils/productLink';

export default function Navbar({
    currentPage,
    onNavigate,
    searchQuery,
    setSearchQuery,
    onOpenProduct,
    onSelectCategory,
    cartCount,
    onOpenCart,
    onOpenStockManager,
    currentUser,
    availableCategories = [],
    categoryFacets = [],
    notificationCount = 0,
}) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const mobileSearchRef = useRef(null);
    const isAdmin = currentUser?.role === 'admin';

    useEffect(() => {
        if (!mobileMenuOpen) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setMobileMenuOpen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [mobileMenuOpen]);

    const openMobileSearch = () => {
        setMobileMenuOpen(true);
        setTimeout(() => mobileSearchRef.current?.focus(), 40);
    };

    // Desktop: hovering (or focusing) a category shows its subcategories in a row underneath.
    const [openCat, setOpenCat] = useState(null);
    const closeTimer = useRef(null);
    const subsFor = (cat) =>
        cat === 'All' ? [] : categoryFacets.find((c) => c.name === cat)?.subcategories || [];
    const showSubs = (cat) => {
        clearTimeout(closeTimer.current);
        setOpenCat(subsFor(cat).length ? cat : null);
    };
    const hideSubsSoon = () => {
        clearTimeout(closeTimer.current);
        closeTimer.current = setTimeout(() => setOpenCat(null), 150);
    };
    useEffect(() => () => clearTimeout(closeTimer.current), []);
    const openSubs = openCat ? subsFor(openCat) : [];

    const handleCategoryNav = (cat, sub) => {
        setMobileMenuOpen(false);
        setOpenCat(null);
        onNavigate('home');
        onSelectCategory(cat, sub);
        setTimeout(() => {
            document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
        }, 50);
    };

    // Every match in the shop grid (Enter or "See all" in the search results).
    const showAllResults = () => {
        setMobileMenuOpen(false);
        if (currentPage !== 'home') onNavigate('home');
        setTimeout(() => {
            document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
        }, 50);
    };

    const openFromSearch = (product) => {
        setMobileMenuOpen(false);
        onOpenProduct(product);
    };

    const navCategories = ['All', ...availableCategories];

    return (
        <>
            {mobileMenuOpen && (
                <div
                    aria-hidden="true"
                    onClick={() => setMobileMenuOpen(false)}
                    className="fixed inset-0 z-30 bg-ink/35 backdrop-blur-[2px] lg:hidden"
                />
            )}
            <header className="sticky top-0 z-40 relative bg-cream/95 backdrop-blur-md border-b border-stone-200/80">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-[4.5rem] flex items-center justify-between gap-2.5 sm:gap-5">
                    <div className="flex items-center gap-2 min-w-0 flex-1 lg:flex-none">
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            aria-label="Toggle navigation menu"
                            aria-expanded={mobileMenuOpen}
                            className="lg:hidden shrink-0 w-11 h-11 flex items-center justify-center rounded-xl border border-stone-200 bg-white text-ink hover:border-bronze transition"
                        >
                            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setMobileMenuOpen(false);
                                onNavigate('home');
                            }}
                            aria-label="S&J Home Interiors home"
                            className="cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-bronze rounded-lg min-w-0"
                        >
                            <Logo variant="dark" />
                        </button>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <div className="hidden lg:block lg:w-72 xl:w-96">
                            <SiteSearch
                                value={searchQuery}
                                onChange={setSearchQuery}
                                onOpenProduct={openFromSearch}
                                onSeeAll={showAllResults}
                                inputClassName="w-full h-11 pl-9 pr-4 text-sm bg-white border border-stone-300 rounded-full focus:outline-none focus:border-bronze focus:ring-2 focus:ring-bronze/20 transition"
                            />
                        </div>

                        <button
                            type="button"
                            onClick={openMobileSearch}
                            aria-label="Search furniture"
                            className="press hidden sm:flex lg:hidden h-11 w-11 rounded-full bg-white border border-stone-300 text-stone-700 hover:border-bronze items-center justify-center transition"
                        >
                            <Search className="w-4 h-4" aria-hidden="true" />
                        </button>

                        {isAdmin && (
                            <button
                                type="button"
                                onClick={onOpenStockManager}
                                aria-label={
                                    notificationCount > 0
                                        ? `Open admin dashboard, ${notificationCount} new notifications`
                                        : 'Open admin dashboard'
                                }
                                className="press relative h-11 rounded-full bg-amber-700 hover:bg-amber-800 text-white transition cursor-pointer flex items-center gap-1.5 px-3 text-xs font-semibold whitespace-nowrap"
                            >
                                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                                <span className="hidden sm:inline">Admin</span>
                                {notificationCount > 0 && (
                                    <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-cream">
                                        {notificationCount > 99 ? '99+' : notificationCount}
                                    </span>
                                )}
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={() => {
                                setMobileMenuOpen(false);
                                onNavigate('auth');
                            }}
                            aria-label={currentUser ? 'Your account' : 'Sign in or register'}
                            className={`press h-11 min-w-11 justify-center rounded-full border transition cursor-pointer flex items-center gap-1.5 px-3 text-xs font-semibold whitespace-nowrap ${
                                currentPage === 'auth'
                                    ? 'bg-bronze-strong text-white border-bronze'
                                    : 'bg-white border-stone-300 text-stone-700 hover:border-bronze'
                            }`}
                        >
                            <User className="w-4 h-4" aria-hidden="true" />
                            <span className="hidden sm:inline max-w-[6rem] truncate">
                                {currentUser ? (currentUser.name || 'Account').split(' ')[0] : 'Sign in'}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={onOpenCart}
                            aria-label={`Open basket, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
                            className="press h-11 min-w-11 justify-center rounded-full bg-ink text-white hover:bg-bronze-strong transition flex items-center gap-2 px-3.5 cursor-pointer whitespace-nowrap"
                        >
                            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                            <span className="hidden lg:inline text-xs font-semibold">Basket</span>
                            <span className="text-xs font-bold bg-white/20 rounded-full min-w-5 h-5 px-1.5 flex items-center justify-center">
                                {cartCount}
                            </span>
                        </button>
                    </div>
                </div>

                {/* Desktop category bar: its own row, scrolls sideways if there are many departments */}
                <nav
                    aria-label="Main navigation"
                    className="hidden lg:block relative border-t border-stone-200/70 bg-white/60"
                    onMouseEnter={() => clearTimeout(closeTimer.current)}
                    onMouseLeave={hideSubsSoon}
                    onKeyDown={(e) => {
                        if (e.key === 'Escape') setOpenCat(null);
                    }}
                    onBlur={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget)) setOpenCat(null);
                    }}
                >
                    <div className="max-w-7xl mx-auto px-8 h-11 flex items-center gap-x-6 overflow-x-auto text-xs font-semibold uppercase tracking-wider text-stone-700 whitespace-nowrap">
                        {navCategories.map((cat) => {
                            const hasSubs = subsFor(cat).length > 0;
                            const isOpen = openCat === cat;
                            return (
                                <a
                                    key={cat}
                                    href={categoryPath(cat)}
                                    onClick={inAppClick(() => handleCategoryNav(cat))}
                                    onMouseEnter={() => showSubs(cat)}
                                    onFocus={() => showSubs(cat)}
                                    aria-expanded={hasSubs ? isOpen : undefined}
                                    aria-controls={hasSubs ? 'nav-subcategories' : undefined}
                                    className={`relative h-11 px-1.5 flex items-center hover:text-bronze-deep focus-visible:-outline-offset-2 transition-colors shrink-0 ${
                                        isOpen ? 'text-bronze-deep' : ''
                                    }`}
                                >
                                    {cat === 'All' ? 'All furniture' : cat}
                                    <span
                                        aria-hidden="true"
                                        className={`absolute inset-x-1.5 bottom-0 h-0.5 rounded-full bg-bronze transition-opacity ${
                                            isOpen ? 'opacity-100' : 'opacity-0'
                                        }`}
                                    />
                                </a>
                            );
                        })}
                        <button
                            type="button"
                            onMouseEnter={() => setOpenCat(null)}
                            onClick={() => onNavigate('contact')}
                            className={`h-9 px-1.5 rounded-md hover:text-bronze-deep focus-visible:-outline-offset-2 transition-colors flex items-center gap-1 shrink-0 ml-auto ${
                                currentPage === 'contact' ? 'text-bronze-deep' : ''
                            }`}
                        >
                            <MapPin className="w-3.5 h-3.5" aria-hidden="true" /> Visit our showroom
                        </button>
                    </div>

                    {openCat && openSubs.length > 0 && (
                        <div
                            id="nav-subcategories"
                            className="absolute inset-x-0 top-full bg-white border-y border-stone-200 shadow-lg"
                        >
                            <ul className="max-w-7xl mx-auto px-8 min-h-12 py-1.5 flex flex-wrap items-center gap-x-1 gap-y-0.5 whitespace-nowrap text-sm">
                                <li className="shrink-0">
                                    <a
                                        href={categoryPath(openCat)}
                                        onClick={inAppClick(() => handleCategoryNav(openCat))}
                                        className="h-9 px-3 rounded-full font-semibold text-ink hover:bg-cream inline-flex items-center gap-1 transition-colors"
                                    >
                                        All {openCat.toLowerCase()}
                                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                                    </a>
                                </li>
                                <li aria-hidden="true" className="w-px h-5 bg-stone-200 mx-1.5 shrink-0" />
                                {openSubs.map((sub) => (
                                    <li key={sub.name} className="shrink-0">
                                        <a
                                            href={categoryPath(openCat, sub.name)}
                                            onClick={inAppClick(() => handleCategoryNav(openCat, sub.name))}
                                            className="h-9 px-3 rounded-full text-stone-700 hover:bg-cream hover:text-ink inline-flex items-center transition-colors"
                                        >
                                            {sub.name}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </nav>

                {mobileMenuOpen && (
                    <div className="lg:hidden absolute inset-x-0 top-full max-h-[calc(100svh-4.5rem)] overflow-y-auto overscroll-contain bg-white border-b border-stone-200 px-4 pt-3.5 pb-5 space-y-3.5 shadow-2xl">
                        <SiteSearch
                            variant="mobile"
                            inputRef={mobileSearchRef}
                            value={searchQuery}
                            onChange={setSearchQuery}
                            onOpenProduct={openFromSearch}
                            onSeeAll={showAllResults}
                            inputClassName="w-full h-12 pl-10 pr-4 text-base bg-cream border border-stone-300 rounded-full focus:outline-none focus:border-bronze"
                        />

                        <div className="space-y-2 text-sm font-semibold">
                            <a
                                href="/"
                                onClick={inAppClick(() => handleCategoryNav('All'))}
                                className="w-full px-4 py-3 rounded-xl bg-ink hover:bg-bronze-strong text-white text-left flex items-center justify-between transition cursor-pointer"
                            >
                                <span>All collections</span>
                                <ArrowRight className="w-4 h-4 text-gold" aria-hidden="true" />
                            </a>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                {availableCategories.map((cat) => (
                                    <a
                                        key={cat}
                                        href={categoryPath(cat)}
                                        onClick={inAppClick(() => handleCategoryNav(cat))}
                                        className={`block px-3.5 py-3 rounded-xl bg-cream hover:bg-ink hover:text-white text-left transition cursor-pointer ${
                                            availableCategories.length % 2 === 1 ? 'last:col-span-2 sm:last:col-span-1' : ''
                                        }`}
                                    >
                                        {cat}
                                    </a>
                                ))}
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                setMobileMenuOpen(false);
                                onNavigate('contact');
                            }}
                            className="pt-3 border-t border-stone-100 w-full text-left text-sm font-semibold text-bronze-deep flex items-center gap-1.5 cursor-pointer"
                        >
                            <MapPin className="w-4 h-4" aria-hidden="true" /> Visit our High Street, Maltby
                            showroom
                        </button>
                    </div>
                )}
            </header>
        </>
    );
}
