import { useState } from 'react';
import { inputClass, labelClass, primaryButtonClass } from '../adminUi';
import RefText from '../RefText';

/** Step 1: title, category, pricing, delivery & assembly fee, description. */
export default function EssentialsStep({ form, update, library, manageMode, defaultAssemblyFee }) {
    const [newCategory, setNewCategory] = useState(null); // null = picker shown
    const [newSubcategory, setNewSubcategory] = useState(null);

    const addCategory = async () => {
        const name = await library.saveCategory(newCategory);
        if (name) update({ category: name, subcategory: '' });
        setNewCategory(null);
    };

    const addSubcategory = async () => {
        const name = await library.saveSubcategory(form.category, newSubcategory);
        if (name) update({ subcategory: name });
        setNewSubcategory(null);
    };

    const removeCategory = async () => {
        await library.removeCategory(form.category);
        update({ category: '', subcategory: '' });
    };

    return (
        <div className="space-y-4">
            <div>
                <label htmlFor="pf-name" className={labelClass}>
                    Product title *
                </label>
                <input
                    id="pf-name"
                    required
                    type="text"
                    maxLength={120}
                    value={form.name}
                    onChange={(e) => update({ name: e.target.value })}
                    placeholder="e.g. Kensington Wingback Ottoman Bed"
                    className={inputClass}
                />
            </div>

            <div>
                <label htmlFor="pf-admin-ref" className={labelClass}>
                    Your reference (only shown in the admin)
                </label>
                <textarea
                    id="pf-admin-ref"
                    rows={3}
                    maxLength={500}
                    value={form.adminRef ?? ''}
                    onChange={(e) => update({ adminRef: e.target.value })}
                    placeholder="e.g. Supplier code, warehouse bay, cost note, or the link to the source page"
                    className={inputClass}
                />
                {/https?:\/\//i.test(form.adminRef || '') && (
                    <p className="mt-1 text-xs text-stone-600">
                        Links: <RefText text={form.adminRef} />
                    </p>
                )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label htmlFor="pf-category" className="text-xs font-semibold text-stone-700">
                            Category *
                        </label>
                        <div className="flex items-center gap-2">
                            {manageMode && form.category && (
                                <button
                                    type="button"
                                    onClick={removeCategory}
                                    className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                                >
                                    Remove “{form.category}”
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => setNewCategory(newCategory === null ? '' : null)}
                                className="text-[11px] font-bold text-bronze-deep hover:underline cursor-pointer"
                            >
                                {newCategory === null ? '+ New category' : 'Cancel'}
                            </button>
                        </div>
                    </div>
                    {newCategory === null ? (
                        <select
                            id="pf-category"
                            required
                            value={form.category}
                            onChange={(e) => update({ category: e.target.value, subcategory: '' })}
                            className={inputClass}
                        >
                            <option value="">Select furniture type…</option>
                            {library.categoryNames.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>
                    ) : (
                        <div className="flex gap-1.5">
                            <input
                                id="pf-category"
                                type="text"
                                autoFocus
                                maxLength={40}
                                value={newCategory}
                                onChange={(e) => setNewCategory(e.target.value)}
                                placeholder="e.g. Mirrors"
                                className={inputClass}
                            />
                            <button type="button" onClick={addCategory} className={primaryButtonClass}>
                                Save
                            </button>
                        </div>
                    )}
                </div>

                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label htmlFor="pf-subcategory" className="text-xs font-semibold text-stone-700">
                            Subcategory
                        </label>
                        {form.category && (
                            <button
                                type="button"
                                onClick={() => setNewSubcategory(newSubcategory === null ? '' : null)}
                                className="text-[11px] font-bold text-bronze-deep hover:underline cursor-pointer"
                            >
                                {newSubcategory === null ? '+ New subcategory' : 'Cancel'}
                            </button>
                        )}
                    </div>
                    {newSubcategory === null ? (
                        <select
                            id="pf-subcategory"
                            value={form.subcategory}
                            onChange={(e) => update({ subcategory: e.target.value })}
                            disabled={!form.category}
                            className={inputClass}
                        >
                            <option value="">None</option>
                            {(library.taxonomy[form.category] || []).map((sub) => (
                                <option key={sub} value={sub}>
                                    {sub}
                                </option>
                            ))}
                        </select>
                    ) : (
                        <div className="flex gap-1.5">
                            <input
                                id="pf-subcategory"
                                type="text"
                                autoFocus
                                maxLength={40}
                                value={newSubcategory}
                                onChange={(e) => setNewSubcategory(e.target.value)}
                                placeholder="e.g. Velvet Beds"
                                className={inputClass}
                            />
                            <button type="button" onClick={addSubcategory} className={primaryButtonClass}>
                                Save
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                    <label htmlFor="pf-price" className={labelClass}>
                        Base price (£) *
                    </label>
                    <input
                        id="pf-price"
                        required
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.price}
                        onChange={(e) => update({ price: e.target.value })}
                        placeholder="649.00"
                        className={inputClass}
                    />
                </div>
                <div>
                    <label htmlFor="pf-was" className={labelClass}>
                        Was price (£)
                    </label>
                    <input
                        id="pf-was"
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.previousPrice}
                        onChange={(e) => update({ previousPrice: e.target.value })}
                        placeholder="Optional"
                        className={inputClass}
                    />
                </div>
                <div>
                    <label htmlFor="pf-delivery-fee" className={labelClass}>
                        Assembly fee (£)
                    </label>
                    <input
                        id="pf-delivery-fee"
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.assemblyFee}
                        onChange={(e) => update({ assemblyFee: e.target.value })}
                        placeholder={`Standard £${defaultAssemblyFee}`}
                        aria-describedby="pf-delivery-fee-hint"
                        className={inputClass}
                    />
                </div>
                <div>
                    <label htmlFor="pf-stock" className={labelClass}>
                        Stock
                    </label>
                    <input
                        id="pf-stock"
                        type="number"
                        min="0"
                        value={form.stock}
                        onChange={(e) => update({ stock: e.target.value })}
                        placeholder="Blank = not shown"
                        className={inputClass}
                    />
                </div>
            </div>
            <p id="pf-delivery-fee-hint" className="text-[11px] text-stone-500 -mt-2">
                Assembly is an optional extra the customer can add at checkout: one charge per order (the
                highest fee among the items in the basket). Leave blank to use the standard £
                {defaultAssemblyFee}; enter 0 if this item needs no assembly. Delivery is charged
                separately, by distance.
            </p>

            <div>
                <label htmlFor="pf-description" className={labelClass}>
                    Description
                </label>
                <textarea
                    id="pf-description"
                    rows={4}
                    maxLength={4000}
                    value={form.description}
                    onChange={(e) => update({ description: e.target.value })}
                    placeholder="Describe the craftsmanship, comfort, upholstery and styling…"
                    className={inputClass}
                />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label htmlFor="pf-eta" className={labelClass}>
                        Delivery estimate
                    </label>
                    <input
                        id="pf-eta"
                        type="text"
                        maxLength={60}
                        value={form.delivery}
                        onChange={(e) => update({ delivery: e.target.value })}
                        placeholder="e.g. 2–7 days"
                        className={inputClass}
                    />
                </div>
                <div>
                    <label htmlFor="pf-badge" className={labelClass}>
                        Corner badge
                    </label>
                    <input
                        id="pf-badge"
                        type="text"
                        maxLength={40}
                        value={form.badge}
                        onChange={(e) => update({ badge: e.target.value })}
                        placeholder="e.g. Bestseller"
                        className={inputClass}
                    />
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-5">
                <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                    <input
                        type="checkbox"
                        checked={form.isPopular}
                        onChange={(e) => update({ isPopular: e.target.checked })}
                        className="w-4 h-4 accent-ink"
                    />
                    Popular
                </label>
                <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                    <input
                        type="checkbox"
                        checked={form.isTrending}
                        onChange={(e) => update({ isTrending: e.target.checked })}
                        className="w-4 h-4 accent-ink"
                    />
                    Trending
                </label>
            </div>

            <label
                className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition ${
                    form.isHidden ? 'border-amber-400 bg-amber-50' : 'border-stone-200 bg-white'
                }`}
            >
                <input
                    type="checkbox"
                    checked={Boolean(form.isHidden)}
                    onChange={(e) => update({ isHidden: e.target.checked })}
                    className="mt-0.5 w-4 h-4 accent-ink"
                />
                <span>
                    <span className="block text-sm font-semibold text-ink">Hide from the website</span>
                    <span className="block text-xs text-stone-600 mt-0.5">
                        Customers cannot see, search for or buy it. It stays here in the admin so you can
                        edit it and show it again later.
                    </span>
                </span>
            </label>
        </div>
    );
}
