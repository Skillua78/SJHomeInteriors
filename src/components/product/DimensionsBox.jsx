import { Ruler } from 'lucide-react';
import DimensionDiagram from './DimensionDiagram';
import { dimensionRows, extractDiagramMetrics, resolveFurnitureShape } from './dimensionDiagramModel';

/** Dimensions for the chosen size (falling back to the product's defaults), plus a visual diagram. */
export default function DimensionsBox({
    variations,
    chosenSize,
    legacyDimensions = [],
    category = '',
    subcategory = '',
    productName = '',
}) {
    const structured = variations?.structuredDimensions || {};
    const forSize = (chosenSize && structured.bySize?.[chosenSize]) || {};
    const fallback = structured.default || {};

    const length = forSize.length || fallback.length || '';
    const width = forSize.width || fallback.width || '';
    const depth = forSize.depth || fallback.depth || '';
    const height = forSize.height || fallback.height || '';

    const note = forSize.custom || fallback.custom || '';
    // Same reading as the drawing below, so the boxes and the drawing always agree.
    const shape = resolveFurnitureShape(category, subcategory, productName);
    const cells = dimensionRows(
        extractDiagramMetrics({ length, width, depth, height, custom: note, legacyDimensions, shape })
    );

    if (cells.length === 0 && !note && legacyDimensions.length === 0) return null;

    const gridCols =
        cells.length >= 4
            ? 'grid-cols-2 sm:grid-cols-4'
            : cells.length === 3
              ? 'grid-cols-3'
              : cells.length === 2
                ? 'grid-cols-2'
                : 'grid-cols-1';

    return (
        <div className="p-4 rounded-2xl bg-cream border border-stone-200/80 space-y-2.5">
            <h4 className="font-sans text-xs font-bold uppercase tracking-wider text-ink flex items-center gap-1.5">
                <Ruler className="w-4 h-4 text-bronze" aria-hidden="true" />
                Dimensions{chosenSize ? ` · ${chosenSize}` : ''}
            </h4>

            {cells.length > 0 && (
                <dl className={`grid ${gridCols} gap-2 text-center`}>
                    {cells.map(([label, value]) => (
                        <div key={label} className="p-2 rounded-xl bg-white border border-stone-200/80">
                            <dt className="text-[10px] uppercase text-stone-500 font-bold">{label}</dt>
                            <dd className="text-sm font-bold text-ink">{value}</dd>
                        </div>
                    ))}
                </dl>
            )}

            {note && (
                <p className="text-sm text-stone-700 bg-white p-2.5 rounded-xl border border-stone-200/60">
                    {note}
                </p>
            )}

            {cells.length === 0 && !note && (
                <ul className="space-y-1 text-sm text-stone-700 list-disc pl-5">
                    {legacyDimensions.map((line, i) => (
                        <li key={i}>{line}</li>
                    ))}
                </ul>
            )}

            <DimensionDiagram
                category={category}
                subcategory={subcategory}
                productName={productName}
                length={length}
                width={width}
                depth={depth}
                height={height}
                custom={note}
                legacyDimensions={legacyDimensions}
            />
        </div>
    );
}
