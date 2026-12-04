import { useEffect, useState } from 'react';
import Cropper from 'react-easy-crop';
import { Loader2, X } from 'lucide-react';

const ASPECTS = [
    { label: '4:3', value: 4 / 3 },
    { label: 'Square', value: 1 },
    { label: '3:4', value: 3 / 4 },
    { label: '16:9', value: 16 / 9 },
];
const MAX_SIDE = 1600;

/**
 * Load a photo so it can be drawn on a canvas. Our own and uploaded photos always work;
 * photos linked from another website only work if that site allows it.
 */
async function loadImage(src) {
    let url = src;
    let revoke = null;
    if (!src.startsWith('data:')) {
        const res = await fetch(src, { mode: 'cors', credentials: 'same-origin' });
        if (!res.ok) throw new Error('fetch');
        url = URL.createObjectURL(await res.blob());
        revoke = url;
    }
    const img = new Image();
    img.decoding = 'async';
    await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = url;
    });
    return { img, url, revoke };
}

/** Cut out the chosen area, at most 1600px on its longest side, as a JPEG data URL. */
function cropToDataUrl(img, area, maxSide = MAX_SIDE) {
    const scale = Math.min(1, maxSide / Math.max(area.width, area.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(area.width * scale);
    canvas.height = Math.round(area.height * scale);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.86);
}

/**
 * Crop window for one photo. onSave(dataUrl) replaces the photo.
 * aspects: the shapes offered (first is chosen at the start); maxSide: largest side of the result.
 */
export default function CropPhoto({ src, onSave, onClose, aspects = ASPECTS, maxSide = MAX_SIDE }) {
    const [loaded, setLoaded] = useState(null);
    const [error, setError] = useState('');
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [aspect, setAspect] = useState(aspects[0].value);
    const [area, setArea] = useState(null);

    useEffect(() => {
        let cancelled = false;
        let revoke = null;
        loadImage(src)
            .then((result) => {
                revoke = result.revoke;
                if (!cancelled) setLoaded(result);
            })
            .catch(() =>
                setError(
                    'This photo is linked from another website that does not allow editing it here. Download it and upload it instead, then crop.'
                )
            );
        return () => {
            cancelled = true;
            if (revoke) URL.revokeObjectURL(revoke);
        };
    }, [src]);

    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    const save = () => {
        if (!loaded || !area) return;
        try {
            onSave(cropToDataUrl(loaded.img, area, maxSide));
        } catch {
            setError('This photo could not be cropped. Upload a copy of it instead.');
        }
    };

    return (
        <div className="fixed inset-0 z-[80] bg-ink/80 flex items-center justify-center p-3" role="dialog" aria-modal="true" aria-label="Crop photo">
            <div className="bg-white rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[94svh]">
                <div className="flex items-center justify-between px-4 py-3 border-b border-stone-200">
                    <h3 className="font-sans text-sm font-bold text-ink">Crop photo</h3>
                    <button type="button" onClick={onClose} aria-label="Close" className="w-10 h-10 rounded-full hover:bg-stone-100 flex items-center justify-center">
                        <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                </div>

                <div className="relative bg-stone-900 h-[min(60svh,480px)]">
                    {error ? (
                        <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-white">{error}</p>
                    ) : loaded ? (
                        <Cropper
                            image={loaded.url}
                            crop={crop}
                            zoom={zoom}
                            aspect={aspect}
                            onCropChange={setCrop}
                            onZoomChange={setZoom}
                            onCropComplete={(_, pixels) => setArea(pixels)}
                            objectFit="contain"
                            showGrid
                        />
                    ) : (
                        <p className="absolute inset-0 flex items-center justify-center text-white text-sm gap-2">
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Loading photo…
                        </p>
                    )}
                </div>

                <div className="p-4 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-stone-600">Shape:</span>
                        {aspects.map((a) => (
                            <button
                                key={a.label}
                                type="button"
                                aria-pressed={aspect === a.value}
                                onClick={() => setAspect(a.value)}
                                className={`min-h-9 px-3 rounded-full text-xs font-semibold border ${
                                    aspect === a.value ? 'bg-ink text-white border-ink' : 'bg-white text-ink border-stone-300 hover:border-ink'
                                }`}
                            >
                                {a.label}
                            </button>
                        ))}
                    </div>
                    <label className="flex items-center gap-3 text-xs font-semibold text-stone-600">
                        Zoom
                        <input
                            type="range"
                            min="1"
                            max="4"
                            step="0.01"
                            value={zoom}
                            onChange={(e) => setZoom(Number(e.target.value))}
                            className="flex-1 accent-ink"
                        />
                    </label>
                    <p className="text-[11px] text-stone-500">Drag the photo to position it. Scroll or pinch to zoom.</p>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={onClose} className="min-h-11 px-5 rounded-full border border-stone-300 text-sm font-semibold">
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={save}
                            disabled={!loaded || !area || Boolean(error)}
                            className="min-h-11 px-6 rounded-full bg-ink hover:bg-bronze-strong disabled:bg-stone-400 text-white text-sm font-semibold"
                        >
                            Save crop
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
