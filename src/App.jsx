import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Loader2 } from 'lucide-react';
import { api, isApiUnavailable } from './utils/api';
import { useCatalog } from './hooks/useCatalog';
import { useCart } from './hooks/useCart';
import { DEFAULT_SETTINGS, readCachedSettings, cacheSettings } from './data/defaultSettings';
import AnnouncementBar from './components/AnnouncementBar';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import TrustBar from './components/TrustBar';
import PromoBanner from './components/PromoBanner';
import PromoFeature from './components/PromoFeature';
import { promoState } from './utils/storefront';
import { shopSortOptions } from '../shared/sorts.js';
import { promoColours } from './utils/promoThemes';
import WhatsAppButton from './components/WhatsAppButton';
import CompareDrawer from './components/CompareDrawer';
import { useCompare } from './hooks/useCompare';
import CategoryGrid from './components/CategoryGrid';
import CategoryIntro from './components/CategoryIntro';
import { categoryPageText, categoryPath, categoryUrl, findCategoryPage, pathSlugs } from '../shared/categoryPages.js';
import ProductCard from './components/ProductCard';
import ColourFilter from './components/ColourFilter';
import ProductModal from './components/product/ProductModal';
import CartDrawer from './components/CartDrawer';
import BasketPage from './components/checkout/BasketPage';
import OrderStatusPage from './components/checkout/OrderStatusPage';
import ContactPage from './components/ContactPage';
import AuthPage from './components/AuthPage';
import ReviewsSection from './components/ReviewsSection';
import FeedbackBar from './components/FeedbackBar';
import CookieBanner from './components/CookieBanner';
import LegalModals from './components/LegalModals';
import Footer from './components/Footer';
import { trackAddToCart } from './utils/analytics';
import AdminEditButton from './components/admin/AdminEditButton';
import {
    productIdFromUrl,
    viewFromUrl,
    pushUrl,
    replaceUrl,
    setProductTitle,
    routeFromPage,
    setCategoryPath,
    setCategoryHead,
} from './utils/productLink';

// The admin dashboard is only downloaded when an administrator opens it.
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard'));

const MIN_MENU_PRODUCTS = 4;


const VISIBILITY_OPTIONS = [
    { value: 'visible', label: 'On website only' },
    { value: 'all', label: 'On website + hidden' },
    { value: 'hidden', label: 'Hidden only' },
];

function PillDropdown({ id, label, value, options, onChange, tone = 'default', title }) {
    const [open, setOpen] = useState(false);
    const wrapRef = useRef(null);
    const active = options.find((o) => o.value === value) || options[0];

    useEffect(() => {
        if (!open) return undefined;
        const onPointerDown = (e) => {
            if (!wrapRef.current?.contains(e.target)) setOpen(false);
        };
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    const buttonTone =
        tone === 'amber'
            ? 'bg-amber-50 border-amber-300 text-amber-950 hover:border-amber-600'
            : 'bg-white border-stone-300 text-ink hover:border-ink';

    return (
        <div ref={wrapRef} className="relative">
            <button
                id={id}
                type="button"
                title={title}
                aria-label={`${label}: ${active.label}`}
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className={`press h-11 pl-4 pr-3.5 rounded-full text-sm font-semibold border inline-flex items-center gap-2 transition ${buttonTone}`}
            >
                <span>{active.label}</span>
                <ChevronDown
                    className={`w-4 h-4 opacity-70 transition-transform ${open ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                />
            </button>
            {open && (
                <ul
                    role="listbox"
                    aria-label={label}
                    className="absolute right-0 mt-1.5 min-w-48 p-1.5 rounded-2xl bg-white border border-stone-200 shadow-xl z-30"
                >
                    {options.map((opt) => {
                        const selected = opt.value === value;
                        return (
                            <li key={opt.value} role="option" aria-selected={selected}>
                                <button
                                    type="button"
                                    onClick={() => {
                                        onChange(opt.value);
                                        setOpen(false);
                                    }}
                                    className={`w-full px-3 py-2.5 rounded-xl text-left text-sm flex items-center justify-between gap-3 transition ${
                                        selected
                                            ? 'bg-cream font-semibold text-ink'
                                            : 'text-stone-700 hover:bg-stone-100'
                                    }`}
                                >
                                    <span>{opt.label}</span>
                                    {selected && <Check className="w-4 h-4 text-bronze shrink-0" aria-hidden="true" />}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}

/** Read (and then remove) the query string Stripe Checkout sends the customer back with. */
function readCheckoutReturn() {
    const params = new URLSearchParams(window.location.search);
    const outcome = params.get('checkout');
    if (!outcome) return null;
    const result = { outcome, sessionId: params.get('session_id') || '' };
    window.history.replaceState({}, '', window.location.pathname);
    return result;
}

export default function App() {
    const [checkoutReturn] = useState(readCheckoutReturn);
    // A shared product link (/?product=id) opens that product.
    const [linkedProductId] = useState(productIdFromUrl);
    const [currentPage, setCurrentPage] = useState(() => {
        if (checkoutReturn?.outcome === 'success' && checkoutReturn.sessionId) return 'order';
        if (checkoutReturn?.outcome === 'cancelled') return 'basket';
        return viewFromUrl();
    });

    // A category page (/sofas): the server says which category; without it (local
    // development) the path is matched once the categories have loaded.
    const [initialRoute] = useState(routeFromPage);
    const [routePending, setRoutePending] = useState(() => !initialRoute && Boolean(pathSlugs(window.location.pathname)));
    const [categoryLanding, setCategoryLanding] = useState(() => Boolean(initialRoute) || routePending);
    const [activeCategory, setActiveCategory] = useState(initialRoute?.category || 'All');
    const [activeSubcategory, setActiveSubcategory] = useState(initialRoute?.subcategory || 'All');
    const [activeColours, setActiveColours] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState('recommended');

    const [modalData, setModalData] = useState(null);

    // Did we add the history entry for the open product? Then closing it goes Back.
    const productPushed = useRef(false);
    const openProductId = useRef('');

    // While a linked product loads, keep the title and canonical link the server sent for it.
    const linkPending = useRef(Boolean(linkedProductId));

    useEffect(() => {
        if (!linkedProductId) return;
        let cancelled = false;
        const settled = (product) => {
            if (cancelled) return;
            linkPending.current = false;
            if (product) setModalData({ product });
            else setProductTitle(null, viewFromUrl());
        };
        // Put the shop page behind a shared product link, so Back lands on the shop.
        replaceUrl({ product: null });
        api.getProduct(linkedProductId)
            .then(settled)
            .catch(() => settled(null)); // unknown or hidden product: just show the shop
        return () => {
            cancelled = true;
        };
    }, [linkedProductId]);

    // Keep the address bar in step with the open product.
    useEffect(() => {
        const id = modalData?.product?.id || '';
        const urlId = productIdFromUrl();
        openProductId.current = id;
        if (id || !linkPending.current) setProductTitle(modalData?.product || null, currentPage);
        if (id === urlId) return;
        if (id && !urlId) {
            pushUrl({ product: id });
            productPushed.current = true;
        } else if (id) {
            replaceUrl({ product: id }); // switched to another product inside the view
        } else if (productPushed.current) {
            productPushed.current = false;
            window.history.back();
        } else {
            replaceUrl({ product: null });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [modalData]);

    useEffect(() => {
        if (!modalData?.product && !linkPending.current) setProductTitle(null, currentPage);
    }, [currentPage, modalData]);

    // The phone's Back / Forward buttons: follow the address bar.
    useEffect(() => {
        const onPop = () => {
            setCurrentPage(viewFromUrl());
            const urlId = productIdFromUrl();
            if (!urlId) {
                productPushed.current = false;
                setModalData(null);
            } else if (urlId !== openProductId.current) {
                productPushed.current = true;
                api.getProduct(urlId)
                    .then((product) => product && setModalData({ product }))
                    .catch(() => {});
            }
        };
        window.addEventListener('popstate', onPop);
        return () => window.removeEventListener('popstate', onPop);
    }, []);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [isAdminOpen, setIsAdminOpen] = useState(false);
    const [adminLoaded, setAdminLoaded] = useState(false); // stays mounted so a half-filled form survives closing
    const [adminEditTarget, setAdminEditTarget] = useState(null);
    const [activeLegalDoc, setActiveLegalDoc] = useState(null);

    // Start from what this browser saw last time. On a first visit the editable home page
    // text stays hidden until the real settings arrive, so it never flashes the defaults.
    const [cachedSettings] = useState(readCachedSettings);
    const [siteSettings, setSiteSettings] = useState({ ...DEFAULT_SETTINGS, ...(cachedSettings || {}) });
    const [settingsReady, setSettingsReady] = useState(Boolean(cachedSettings));
    const [currentUser, setCurrentUser] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [reviewStats, setReviewStats] = useState(null);

    // Admins only: show hidden products on the shop page as well ('visible' | 'all' | 'hidden').
    const [adminVisibility, setAdminVisibility] = useState('visible');
    const [adminView, setAdminView] = useState(null); // { tab, section } to open the dashboard on

    // The Sort menu offers what the admin switched on; a choice that was switched off falls back to the first.
    const sortOptions = useMemo(() => shopSortOptions(siteSettings), [siteSettings]);
    const activeSort = sortOptions.some((o) => o.value === sortBy) ? sortBy : sortOptions[0].value;

    const catalog = useCatalog({
        category: activeCategory,
        subcategory: activeSubcategory,
        colors: activeColours,
        search: searchQuery,
        sort: activeSort,
        visibility: currentUser?.role === 'admin' ? adminVisibility : 'visible',
    });
    const { cart, count: cartCount, addItem, updateQty, removeItem, clear: clearCart, repriceFromQuote } =
        useCart();
    const compare = useCompare();

    const isAdmin = currentUser?.role === 'admin';

    const loadReviews = useCallback(async () => {
        try {
            const data = await api.getReviews();
            setReviews(data.items || []);
            setReviewStats(data.stats || null);
        } catch {
            // Reviews are optional; the section simply shows its empty state.
        }
    }, []);

    // Session, settings and reviews are independent: load them in parallel.
    useEffect(() => {
        let active = true;
        api.me()
            .then((data) => active && setCurrentUser(data.user))
            .catch(() => {});
        api.getSettings()
            .then((data) => {
                if (!active) return;
                setSiteSettings({ ...DEFAULT_SETTINGS, ...data });
                cacheSettings(data);
            })
            .catch((err) => {
                if (!isApiUnavailable(err)) console.warn('Settings unavailable:', err.message);
            })
            .finally(() => active && setSettingsReady(true));
        loadReviews();
        return () => {
            active = false;
        };
    }, [loadReviews]);

    // Admin notification tally (new orders, unread messages, reviews awaiting moderation).
    const [notifications, setNotifications] = useState(null);
    const refreshNotifications = useCallback(async () => {
        try {
            setNotifications(await api.getNotifications());
        } catch {
            // Not signed in as admin any more, or offline: keep the last known tally.
        }
    }, []);

    useEffect(() => {
        if (currentUser?.role !== 'admin') {
            setNotifications(null);
            return undefined;
        }
        refreshNotifications();
        const timer = setInterval(() => {
            if (document.visibilityState === 'visible') refreshNotifications();
        }, 60000);
        return () => clearInterval(timer);
    }, [currentUser, refreshNotifications]);

    // The bank details in Settings are only sent to admins, so fetch settings again after signing in.
    useEffect(() => {
        if (currentUser?.role !== 'admin') return undefined;
        let active = true;
        api.getSettings()
            .then((data) => active && setSiteSettings({ ...DEFAULT_SETTINGS, ...data }))
            .catch(() => {});
        return () => {
            active = false;
        };
    }, [currentUser]);

    // Admins also see unpublished reviews, so reload when the signed-in user changes.
    useEffect(() => {
        if (currentUser) loadReviews();
    }, [currentUser, loadReviews]);

    /* ----- navigation ----- */

    const navigate = useCallback((page) => {
        setCurrentPage(page);
        window.scrollTo({ top: 0 });
        // Basket, contact and account pages get a history entry, so Back returns to the shop.
        pushUrl({ view: page === 'home' || page === 'order' ? null : page, product: null });
    }, []);

    const handleSelectCategory = (category, subcategory = 'All') => {
        setActiveCategory(category);
        setActiveSubcategory(typeof subcategory === 'string' ? subcategory : 'All');
        setActiveColours([]);
    };

    // While a promotion runs, sale items carry its badge (e.g. "Christmas Sale") in its colours.
    const productPromo =
        settingsReady && siteSettings.promoShowProducts !== false && promoState(siteSettings)
            ? {
                  label: siteSettings.promoBadge || siteSettings.promoText || 'Sale',
                  colours: promoColours(siteSettings),
              }
            : null;

    const shopTheOffers = () => {
        navigate('home');
        handleSelectCategory('All');
        setSortBy(sortOptions.some((o) => o.value === 'discount') ? 'discount' : sortOptions[0].value);
        setTimeout(scrollToCatalog, 50);
    };

    const scrollToCatalog = () =>
        document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });

    const categoryNames = useMemo(
        () => catalog.facets.categories.map((c) => c.name),
        [catalog.facets]
    );

    // The top menu only has room for the main categories; small ones stay in the catalogue filters.
    const menuCategories = useMemo(() => {
        const main = catalog.facets.categories.filter((c) => c.count >= MIN_MENU_PRODUCTS).map((c) => c.name);
        return main.length ? main : categoryNames;
    }, [catalog.facets, categoryNames]);

    const categoryPills = useMemo(() => {
        const pills = [{ id: 'All', label: 'All' }];
        if (catalog.facets.popular > 0) pills.push({ id: 'Popular', label: 'Popular' });
        if (catalog.facets.trending > 0) pills.push({ id: 'Trending', label: 'Trending' });
        catalog.facets.categories.forEach((c) => pills.push({ id: c.name, label: c.name }));
        return pills;
    }, [catalog.facets]);

    const subcategories = useMemo(
        () => catalog.facets.categories.find((c) => c.name === activeCategory)?.subcategories || [],
        [catalog.facets, activeCategory]
    );

    /* ----- category pages (/sofas) ----- */

    const facetsLoaded = catalog.facets.categories.length > 0;
    const categoryPage = useMemo(
        () =>
            facetsLoaded
                ? findCategoryPage(categoryPath(activeCategory, activeSubcategory), catalog.facets.categories)
                : null,
        [facetsLoaded, catalog.facets, activeCategory, activeSubcategory]
    );
    const categoryText = useMemo(
        () => (categoryPage ? categoryPageText(categoryPage, { freeDeliveryMiles: siteSettings.freeDeliveryMiles }) : null),
        [categoryPage, siteSettings.freeDeliveryMiles]
    );

    // Local development: match the path once the categories are known.
    useEffect(() => {
        if (!routePending || !facetsLoaded) return;
        setRoutePending(false);
        const page = findCategoryPage(window.location.pathname, catalog.facets.categories);
        if (page) {
            setActiveCategory(page.category);
            setActiveSubcategory(page.subcategory);
        } else {
            setCategoryLanding(false);
        }
    }, [routePending, facetsLoaded, catalog.facets]);

    // The address bar, tab title and canonical link follow the chosen category.
    useEffect(() => {
        if (routePending || !facetsLoaded) return;
        if (categoryPage) setCategoryPath(categoryPage.category, categoryPage.subcategory);
        else setCategoryPath('All');
        setCategoryHead(
            categoryPage && categoryText
                ? { title: categoryText.title, url: categoryUrl(categoryPage.category, categoryPage.subcategory) }
                : null,
            currentPage
        );
        if (!categoryPage) setCategoryLanding(false);
    }, [routePending, categoryPage, categoryText, facetsLoaded, currentPage]);

    /* ----- basket ----- */

    const handleAddToCart = (product, selections) => {
        const result = addItem(product, selections);
        if (result.ok) {
            trackAddToCart(result.line);
            setIsCartOpen(true);
        }
        return result;
    };

    /* ----- session ----- */

    const handleLogout = async () => {
        try {
            await api.logout();
        } catch {
            // Even if the request fails, drop the local view of the session.
        }
        setCurrentUser(null);
        setIsAdminOpen(false);
        setAdminLoaded(false);
    };

    /** @param view optional { tab, section } - ignored when called as a click handler. */
    const openAdmin = (view) => {
        if (!isAdmin) return;
        setAdminView(view && typeof view.tab === 'string' ? view : null);
        setAdminLoaded(true);
        setIsAdminOpen(true);
    };
    // Passed to editable parts of the shop; undefined for customers, so no Edit buttons show.
    const onAdminEdit = isAdmin ? openAdmin : undefined;

    const handleEditProduct = (product) => {
        if (!isAdmin) return;
        setAdminEditTarget(product);
        setAdminLoaded(true);
        setIsAdminOpen(true);
    };

    /** Saves settings and adopts the server's validated copy. Throws on failure. */
    const handleSaveSiteSettings = useCallback(async (next) => {
        const { settings } = await api.updateSettings(next);
        setSiteSettings({ ...DEFAULT_SETTINGS, ...settings });
        cacheSettings(settings);
    }, []);

    /* ----- reviews ----- */

    const handleAddReview = async (review) => {
        try {
            await api.submitReview(review);
            return { ok: true };
        } catch (err) {
            return { ok: false, error: err.message };
        }
    };

    const reviewAction = async (action) => {
        try {
            await action();
        } catch (err) {
            window.alert(err.message);
        }
        loadReviews();
        refreshNotifications();
    };

    const handleToggleVerifyReview = (id) => {
        const review = reviews.find((r) => r.id === id);
        if (review) reviewAction(() => api.setReviewVerified(id, !review.verified));
    };

    const { refresh: refreshCatalog } = catalog;
    const handlePaid = useCallback(() => {
        clearCart();
        refreshCatalog();
    }, [clearCart, refreshCatalog]);

    return (
        <div className="min-h-screen flex flex-col overflow-x-clip">
            <a
                href="#main"
                className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-full focus:bg-white focus:text-ink focus:shadow-lg"
            >
                Skip to content
            </a>

            {settingsReady && (
                <PromoBanner
                    siteSettings={siteSettings}
                    onAdminEdit={onAdminEdit}
                    maxDiscountPercent={catalog.facets?.maxDiscountPercent ?? null}
                    onShopNow={shopTheOffers}
                />
            )}
            <AnnouncementBar
                onNavigate={navigate}
                siteSettings={siteSettings}
                ready={settingsReady}
                onAdminEdit={onAdminEdit}
            />

            <Navbar
                currentPage={currentPage}
                onNavigate={navigate}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                onOpenProduct={(product) => setModalData({ product })}
                onSelectCategory={handleSelectCategory}
                cartCount={cartCount}
                onOpenCart={() => setIsCartOpen(true)}
                onOpenStockManager={openAdmin}
                currentUser={currentUser}
                availableCategories={menuCategories}
                categoryFacets={catalog.facets.categories}
                notificationCount={notifications?.total || 0}
            />

            <main id="main" className="flex-1">
                {currentPage === 'home' && (
                    <>
                        {categoryLanding ? (
                            <CategoryIntro
                                page={categoryPage}
                                text={categoryText}
                                onSelectCategory={handleSelectCategory}
                                onHome={() => {
                                    handleSelectCategory('All');
                                    window.scrollTo({ top: 0 });
                                }}
                            />
                        ) : (
                        <>
                        <Hero
                            onNavigate={navigate}
                            siteSettings={siteSettings}
                            ready={settingsReady}
                            onAdminEdit={onAdminEdit}
                        />
                        <TrustBar siteSettings={siteSettings} ready={settingsReady} onAdminEdit={onAdminEdit} />
                        {/* One sale message at a time: the large panel only when the top strip is switched off. */}
                        {settingsReady && siteSettings.promoShowTop === false && (
                            <PromoFeature
                                siteSettings={siteSettings}
                                onShopNow={shopTheOffers}
                                onAdminEdit={onAdminEdit}
                                maxDiscountPercent={catalog.facets?.maxDiscountPercent ?? null}
                            />
                        )}
                        <CategoryGrid
                            categories={catalog.facets.categories}
                            customCategories={siteSettings.customCategories}
                            onSelectCategory={(cat) => {
                                handleSelectCategory(cat);
                                scrollToCatalog();
                            }}
                        />
                        </>
                        )}

                        <section
                            id="catalog"
                            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 scroll-mt-32"
                        >
                            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200">
                                <div>
                                    <span className="text-xs font-bold uppercase tracking-widest text-bronze-deep">
                                        {siteSettings.catalogSubtitle || 'Showroom & Online Collection'}
                                    </span>
                                    <h2 className="font-serif text-3xl sm:text-4xl font-semibold mt-1 flex flex-wrap items-center gap-3">
                                        {siteSettings.catalogTitle || 'Explore Our Furniture'}
                                        <AdminEditButton
                                            onEdit={onAdminEdit}
                                            view={{ tab: 'settings', section: 'homepage' }}
                                            label="Edit heading"
                                        />
                                    </h2>
                                </div>

                                <div className="flex flex-wrap items-center gap-3">
                                    {isAdmin && (
                                        <PillDropdown
                                            id="admin-visibility"
                                            label="Admin visibility"
                                            value={adminVisibility}
                                            options={VISIBILITY_OPTIONS}
                                            onChange={setAdminVisibility}
                                            tone="amber"
                                            title="Admin only: include products hidden from customers"
                                        />
                                    )}
                                    {!catalog.loading && (
                                        <span className="text-sm text-stone-500 whitespace-nowrap" role="status">
                                            {catalog.total} {catalog.total === 1 ? 'item' : 'items'}
                                        </span>
                                    )}
                                    <ColourFilter
                                        colours={catalog.colours}
                                        value={activeColours}
                                        onChange={setActiveColours}
                                        customColors={siteSettings.customColors}
                                    />
                                    <PillDropdown
                                        id="sort-select"
                                        label="Sort products"
                                        value={activeSort}
                                        options={sortOptions}
                                        onChange={setSortBy}
                                    />
                                </div>
                            </div>

                            <div className="relative mt-5 -mx-4 sm:mx-0 after:pointer-events-none after:content-[''] after:absolute after:inset-y-0 after:right-0 after:w-10 after:bg-gradient-to-l after:from-cream after:to-transparent sm:after:hidden">
                                <div className="flex items-center gap-2 px-4 pr-10 sm:px-0 overflow-x-auto no-scrollbar pb-2 sm:flex-wrap sm:overflow-visible">
                                    {categoryPills.map((pill) => (
                                        <button
                                            key={pill.id}
                                            type="button"
                                            aria-pressed={activeCategory === pill.id}
                                            onClick={() => handleSelectCategory(pill.id)}
                                            className={`press min-h-11 px-5 rounded-full text-sm font-semibold shrink-0 ${
                                                activeCategory === pill.id
                                                    ? 'bg-ink text-white'
                                                    : 'bg-white border border-stone-300 text-stone-700 hover:border-bronze'
                                            }`}
                                        >
                                            {pill.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {subcategories.length > 0 && (
                                <div className="relative mt-2 -mx-4 sm:mx-0 after:pointer-events-none after:content-[''] after:absolute after:inset-y-0 after:right-0 after:w-10 after:bg-gradient-to-l after:from-cream after:to-transparent sm:after:hidden">
                                    <div className="flex items-center gap-2 px-4 pr-10 sm:px-0 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:overflow-visible">
                                        {[{ name: 'All' }, ...subcategories].map((sub) => (
                                            <button
                                                key={sub.name}
                                                type="button"
                                                aria-pressed={activeSubcategory === sub.name}
                                                onClick={() => setActiveSubcategory(sub.name)}
                                                className={`press min-h-11 px-4 rounded-full text-sm font-semibold shrink-0 ${
                                                    activeSubcategory === sub.name
                                                        ? 'bg-bronze-strong text-white'
                                                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                                                }`}
                                            >
                                                {sub.name === 'All' ? `All ${activeCategory}` : sub.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {searchQuery.trim() && (
                                <p className="mt-4 text-sm text-stone-600">
                                    Results for “{searchQuery.trim()}” ·{' '}
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery('')}
                                        className="inline-flex items-center min-h-11 font-semibold text-bronze-deep underline underline-offset-4"
                                    >
                                        clear search
                                    </button>
                                </p>
                            )}

                            {catalog.error && (
                                <div
                                    role="alert"
                                    className="mt-8 p-5 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-800 flex flex-wrap items-center justify-between gap-3"
                                >
                                    <span>{catalog.error}</span>
                                    <button
                                        type="button"
                                        onClick={catalog.refresh}
                                        className="press min-h-11 px-5 rounded-full bg-ink hover:bg-bronze-strong text-white text-sm font-semibold"
                                    >
                                        Try again
                                    </button>
                                </div>
                            )}

                            {catalog.loading ? (
                                <div
                                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8"
                                    aria-busy="true"
                                    aria-label="Loading products"
                                >
                                    {[0, 1, 2].map((i) => (
                                        <div
                                            key={i}
                                            className="rounded-3xl border border-stone-200 bg-white overflow-hidden animate-pulse"
                                        >
                                            <div className="aspect-[4/3] bg-stone-200" />
                                            <div className="p-5 space-y-3">
                                                <div className="h-3 w-1/3 bg-stone-200 rounded" />
                                                <div className="h-5 w-3/4 bg-stone-200 rounded" />
                                                <div className="h-8 w-1/2 bg-stone-200 rounded" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
                                        {catalog.items.map((product) => (
                                            <ProductCard
                                                key={product.id}
                                                product={product}
                                                onOpenModal={(prod, color) =>
                                                    setModalData({ product: prod, initialColor: color })
                                                }
                                                onAddToCart={handleAddToCart}
                                                isAdmin={isAdmin}
                                                onEditProduct={handleEditProduct}
                                                customColors={siteSettings.customColors}
                                                preferredColors={activeColours}
                                                promo={productPromo}
                                                isCompared={compare.has(product.id)}
                                                onToggleCompare={compare.toggle}
                                            />
                                        ))}
                                    </div>

                                    {catalog.items.length === 0 && !catalog.error && (
                                        <div className="mt-8 p-10 text-center bg-white rounded-3xl border border-stone-200 space-y-3">
                                            <p className="text-base text-stone-700">
                                                We could not find anything matching that.
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSearchQuery('');
                                                    handleSelectCategory('All');
                                                }}
                                                className="press min-h-11 px-6 rounded-full bg-ink hover:bg-bronze-strong text-white text-sm font-semibold"
                                            >
                                                Show all furniture
                                            </button>
                                        </div>
                                    )}

                                    {catalog.hasMore && (
                                        <div className="mt-10 text-center">
                                            <button
                                                type="button"
                                                onClick={catalog.loadMore}
                                                disabled={catalog.loadingMore}
                                                className="px-8 py-3.5 rounded-full border border-ink text-ink hover:bg-ink hover:text-white text-sm font-semibold transition cursor-pointer inline-flex items-center gap-2"
                                            >
                                                {catalog.loadingMore && (
                                                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                                )}
                                                Show more ({catalog.items.length} of {catalog.total})
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}
                        </section>

                        {siteSettings.showHomeReviews !== false && (
                            <ReviewsSection
                                reviews={reviews}
                                stats={reviewStats}
                                onAddReview={handleAddReview}
                                products={catalog.items}
                                currentUser={currentUser}
                                onOpenAdmin={() => openAdmin({ tab: 'reviews' })}
                            />
                        )}
                    </>
                )}

                {currentPage === 'basket' && (
                    <BasketPage
                        cart={cart}
                        onUpdateQty={updateQty}
                        onRemoveItem={removeItem}
                        onClearCart={clearCart}
                        onRepriceCart={repriceFromQuote}
                        onOrderPlaced={catalog.refresh}
                        onBackToShop={() => navigate('home')}
                        onNavigate={navigate}
                        onOpenLegal={setActiveLegalDoc}
                        siteSettings={siteSettings}
                        currentUser={currentUser}
                        notice={
                            checkoutReturn?.outcome === 'cancelled'
                                ? 'Your payment was cancelled and nothing has been charged. Your basket is still here when you are ready.'
                                : ''
                        }
                    />
                )}

                {currentPage === 'order' && (
                    <OrderStatusPage
                        sessionId={checkoutReturn?.sessionId}
                        onPaid={handlePaid}
                        onBackToShop={() => navigate('home')}
                        onBackToBasket={() => navigate('basket')}
                    />
                )}

                {currentPage === 'contact' && <ContactPage siteSettings={siteSettings} />}

                {currentPage === 'auth' && (
                    <AuthPage
                        currentUser={currentUser}
                        onLogin={setCurrentUser}
                        onLogout={handleLogout}
                        onBackToShop={() => navigate('home')}
                        onOpenAdmin={openAdmin}
                        siteSettings={siteSettings}
                    />
                )}
            </main>

            <Footer
                onSelectCategory={handleSelectCategory}
                onNavigate={navigate}
                onOpenLegal={setActiveLegalDoc}
                onOpenStockManager={openAdmin}
                currentUser={currentUser}
                siteSettings={siteSettings}
                availableCategories={categoryNames}
            />

            <FeedbackBar
                renderReviewForm={
                    siteSettings.showHomeReviews === false
                        ? (close) => (
                              <ReviewsSection
                                  variant="form"
                                  onClose={close}
                                  reviews={[]}
                                  onAddReview={handleAddReview}
                                  products={catalog.items}
                                  currentUser={currentUser}
                              />
                          )
                        : undefined
                }
            />

            <ProductModal
                modalData={modalData}
                onClose={() => setModalData(null)}
                onAddToCart={handleAddToCart}
                isAdmin={isAdmin}
                onEditProduct={handleEditProduct}
                siteSettings={siteSettings}
                promo={productPromo}
                onOpenProduct={(product) => setModalData({ product })}
            />

            <CompareDrawer
                items={compare.list}
                onRemove={compare.remove}
                onClear={compare.clear}
                onView={(product) => setModalData({ product })}
                message={compare.message}
                onDismissMessage={compare.clearMessage}
            />

            <WhatsAppButton
                siteSettings={siteSettings}
                hidden={Boolean(modalData) || isCartOpen || isAdminOpen}
                raised={compare.list.length > 0}
            />

            <CartDrawer
                isOpen={isCartOpen}
                onClose={() => setIsCartOpen(false)}
                cart={cart}
                onUpdateQty={updateQty}
                onRemoveItem={removeItem}
                siteSettings={siteSettings}
                onGoToBasketPage={() => {
                    setIsCartOpen(false);
                    navigate('basket');
                }}
            />

            {isAdmin && adminLoaded && (
                <Suspense fallback={null}>
            <AdminDashboard
                isOpen={isAdminOpen}
                onClose={() => setIsAdminOpen(false)}
                currentUser={currentUser}
                siteSettings={siteSettings}
                onSaveSiteSettings={handleSaveSiteSettings}
                facets={catalog.facets}
                onCatalogChanged={catalog.refresh}
                notifications={notifications}
                onRefreshNotifications={refreshNotifications}
                reviews={reviews}
                onToggleVerifyReview={handleToggleVerifyReview}
                onRespondToReview={(id, text) => reviewAction(() => api.respondToReview(id, text))}
                onDeleteReview={(id) => reviewAction(() => api.deleteReview(id))}
                initialEditProduct={adminEditTarget}
                onClearInitialEdit={() => setAdminEditTarget(null)}
                initialView={adminView}
                onClearInitialView={() => setAdminView(null)}
            />
                </Suspense>
            )}

            <LegalModals activeDoc={activeLegalDoc} onClose={() => setActiveLegalDoc(null)} />
            <CookieBanner onOpenLegal={setActiveLegalDoc} />
        </div>
    );
}
