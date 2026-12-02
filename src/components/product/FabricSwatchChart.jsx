import { useState } from 'react';
import { FABRIC_INFOGRAPHICS } from '../../data/products';
import { validateSafeImageUrl } from '../../utils/security';

/** Plain colour name for matching, e.g. "Plush Velvet - Steel" -> "steel". */
const shadeKey = (name) => String(name || '').split(' - ').pop().trim().toLowerCase();

/**
 * Tappable colour chart for the selected fabric, showing ONLY the shades this product
 * comes in (not the fabric's whole range). Choosing a shade sets the colour.
 */
export default function FabricSwatchChart({ fabric, chosenColor, onChooseColor, customImages, colors = [] }) {
    const [imageFailed, setImageFailed] = useState({});
    const fullChart = fabric ? FABRIC_INFOGRAPHICS[fabric] : null;
    const offered = new Set((colors || []).map(shadeKey));
    const swatches = (fullChart?.swatches || []).filter((sw) => offered.has(shadeKey(sw.name)));
    // Three per row; a last row of one or two shades stretches to fill the width.
    const rest = swatches.length % 3;
    const lastRowStart = swatches.length - rest;
    const chart = swatches.length
        ? {
              ...fullChart,
              swatches: swatches.map((sw, i) => ({
                  ...sw,
                  span: i < lastRowStart || rest === 0 ? 1 : rest === 1 ? 3 : 1.5,
              })),
          }
        : null;
    // The admin's own fabric image shows the whole range, so it is only used when it is all there is.
    const customImage = fabric && !fullChart ? validateSafeImageUrl(customImages?.[fabric]) : '';
    const imageUrl = customImage || '';

    if (!chart && !imageUrl) return null;

    return (
        <div className="rounded-2xl overflow-hidden border border-stone-200 bg-white">
            {imageUrl && (
                <img
                    src={imageUrl}
                    alt={`${fabric} fabric colours`}
                    loading="lazy"
                    onError={() => setImageFailed((prev) => ({ ...prev, [fabric]: true }))}
                    className="w-full max-h-72 object-contain bg-stone-50 border-b border-stone-200"
                />
            )}

            {chart && (
                <>
                    <div className="grid grid-cols-6">
                        {chart.swatches.map((sw) => {
                            const shade = `${fabric} - ${sw.name}`;
                            const selected = chosenColor === sw.name || chosenColor === shade;
                            const spanClass =
                                sw.span === 3 ? 'col-span-6' : sw.span === 1.5 ? 'col-span-3' : 'col-span-2';
                            return (
                                <button
                                    key={sw.name}
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() => onChooseColor(shade)}
                                    title={`Select ${shade}`}
                                    style={{
                                        backgroundColor: sw.hex,
                                        backgroundImage: chart.textureStyle,
                                        backgroundSize: chart.textureSize,
                                    }}
                                    className={`${spanClass} h-14 flex items-center justify-center border border-black/10 cursor-pointer transition hover:brightness-110`}
                                >
                                    <span
                                        className={`text-xs font-bold px-2 py-0.5 rounded ${
                                            sw.textDark ? 'text-ink bg-white/70' : 'text-white bg-black/35'
                                        } ${selected ? 'ring-2 ring-white' : ''}`}
                                    >
                                        {sw.name}
                                        {selected ? ' ✓' : ''}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                    <p className="px-3 py-2 text-xs text-stone-600 text-center border-t border-stone-200">
                        <strong className="text-ink">{chart.title}</strong> · tap a shade to select it
                    </p>
                </>
            )}
        </div>
    );
}
