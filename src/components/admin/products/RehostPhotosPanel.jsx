import { useEffect, useRef, useState } from 'react';
import { ImageDown, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { api } from '../../../utils/api';
import { compressImageUrl } from '../../../utils/image';
import { productsWithOutsidePhotos, rehostProduct, isOutsidePhoto } from './rehostPhotos';

/**
 * Shows how many product photos are still linked from other websites and copies them
 * onto this site with one click. Hidden once there are none left.
 */
export default function RehostPhotosPanel({ refreshKey, onDone }) {
    const origin = window.location.origin;
    const [pending, setPending] = useState(null); // products still using outside photos
    const [running, setRunning] = useState(false);
    const [progress, setProgress] = useState({ done: 0, total: 0, copied: 0 });
    const [problems, setProblems] = useState([]);
    const [error, setError] = useState('');
    const stopRef = useRef(false);

    const check = async () => {
        try {
            const { products } = await api.exportProducts();
            setPending(productsWithOutsidePhotos(products, origin));
        } catch (err) {
            setError(err.message);
        }
    };

    useEffect(() => {
        if (!running) check();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [refreshKey]);

    const run = async () => {
        const list = pending || [];
        stopRef.current = false;
        setRunning(true);
        setError('');
        setProblems([]);
        setProgress({ done: 0, total: list.length, copied: 0 });
        let copied = 0;
        const failedNames = [];
        for (let i = 0; i < list.length; i += 1) {
            if (stopRef.current) break;
            const product = list[i];
            try {
                // eslint-disable-next-line no-await-in-loop
                const result = await rehostProduct(product, {
                    origin,
                    convert: (url) => compressImageUrl(url),
                    save: (payload) => api.updateProduct(payload),
                });
                copied += result.copied;
                if (result.failed.length) failedNames.push(`${product.name} (${result.failed.length} photo${result.failed.length === 1 ? '' : 's'})`);
            } catch (err) {
                failedNames.push(`${product.name}: ${err.message}`);
            }
            setProgress({ done: i + 1, total: list.length, copied });
        }
        setProblems(failedNames);
        setRunning(false);
        onDone?.();
        await check();
    };

    if (pending === null && !error) return null;
    const photoCount = (pending || []).reduce(
        (n, p) => n + (p.images || []).filter((url) => isOutsidePhoto(url, origin)).length,
        0
    );
    if (!running && photoCount === 0 && problems.length === 0 && !error) return null;

    return (
        <section className="lg:col-span-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-stone-800 space-y-2">
            <div className="flex flex-wrap items-center gap-3">
                <ImageDown className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
                <p className="flex-1 min-w-[16rem]">
                    {running ? (
                        <>
                            Copying photos… product {progress.done} of {progress.total} ({progress.copied} photos copied).
                            Keep this page open.
                        </>
                    ) : photoCount > 0 ? (
                        <>
                            <strong>{photoCount} photos</strong> on {pending.length} products are linked from other
                            websites. If those websites change them, they break here and in Google Shopping. Copy them
                            onto your own site (about a few seconds per product).
                        </>
                    ) : (
                        <>
                            <CheckCircle2 className="inline w-4 h-4 text-green-700 mr-1" aria-hidden="true" />
                            All product photos are now stored on your own site.
                        </>
                    )}
                </p>
                {running ? (
                    <button
                        type="button"
                        onClick={() => {
                            stopRef.current = true;
                        }}
                        className="min-h-10 px-4 rounded-full border border-stone-400 bg-white font-semibold flex items-center gap-2"
                    >
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Stop
                    </button>
                ) : (
                    photoCount > 0 && (
                        <button
                            type="button"
                            onClick={run}
                            className="min-h-10 px-4 rounded-full bg-ink text-white font-semibold"
                        >
                            Copy photos to my site
                        </button>
                    )
                )}
            </div>
            {error && <p className="text-red-700">{error}</p>}
            {problems.length > 0 && (
                <div className="flex gap-2 text-amber-900">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <p>
                        Some photos could not be copied and are still linked: {problems.join('; ')}. You can try
                        again, or replace them in the product editor.
                    </p>
                </div>
            )}
        </section>
    );
}
