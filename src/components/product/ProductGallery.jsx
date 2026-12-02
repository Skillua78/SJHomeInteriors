import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Move } from 'lucide-react';
import { sizedImage } from '../../utils/security';

const ZOOM_STEPS = [1, 1.75, 2.5];
const NO_PAN = { x: 0, y: 0 };

/**
 * Photo viewer with tap-to-zoom, drag-to-move while zoomed, swipe, arrows and thumbnails.
 * @param jumpTo { index, key } - show photo `index`; change `key` to trigger it again
 */
export default function ProductGallery({ images, alt, badge, jumpTo }) {
    const [index, setIndex] = useState(0);
    const [zoom, setZoom] = useState(1);
    // How far the zoomed photo has been moved, in pixels from centre.
    const [pan, setPan] = useState(NO_PAN);
    const [dragging, setDragging] = useState(false);
    const frameRef = useRef(null);
    const drag = useRef(null);
    const dragged = useRef(false);

    // Start again from the first photo when a different gallery is shown.
    const galleryKey = images.join('|');
    useEffect(() => {
        setIndex(0);
        setZoom(1);
        setPan(NO_PAN);
    }, [galleryKey]);

    useEffect(() => {
        if (!jumpTo || jumpTo.index < 0 || jumpTo.index >= images.length) return;
        setZoom(1);
        setPan(NO_PAN);
        setIndex(jumpTo.index);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [jumpTo?.key]);

    const current = images[index % images.length];
    const many = images.length > 1;

    const show = (next) => {
        setZoom(1);
        setPan(NO_PAN);
        setIndex((next + images.length) % images.length);
    };

    /** Keep the photo covering the frame: it can move at most (zoom - 1) / 2 of the frame each way. */
    const clampPan = (p, z) => {
        const rect = frameRef.current?.getBoundingClientRect();
        if (!rect || z <= 1) return NO_PAN;
        const maxX = ((z - 1) * rect.width) / 2;
        const maxY = ((z - 1) * rect.height) / 2;
        return { x: Math.max(-maxX, Math.min(maxX, p.x)), y: Math.max(-maxY, Math.min(maxY, p.y)) };
    };

    /** Change zoom, keeping the point that was tapped (or the centre) under the finger. */
    const zoomTo = (next, point) => {
        const rect = frameRef.current?.getBoundingClientRect();
        if (next <= 1 || !rect) {
            setZoom(1);
            setPan(NO_PAN);
            return;
        }
        let target = { x: (pan.x / zoom) * next, y: (pan.y / zoom) * next };
        if (point && zoom === 1) {
            target = {
                x: (rect.left + rect.width / 2 - point.x) * (next - 1),
                y: (rect.top + rect.height / 2 - point.y) * (next - 1),
            };
        }
        setZoom(next);
        setPan(clampPan(target, next));
    };
    const nextZoom = () => ZOOM_STEPS[(ZOOM_STEPS.indexOf(zoom) + 1) % ZOOM_STEPS.length];

    // Swipe left / right on phones to change photo (only when not zoomed in).
    const touchStart = useRef(null);
    const swiped = useRef(false);
    const onTouchStart = (e) => {
        swiped.current = false;
        touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onTouchEnd = (e) => {
        const start = touchStart.current;
        touchStart.current = null;
        if (!start || zoom > 1 || !many) return;
        const dx = e.changedTouches[0].clientX - start.x;
        const dy = e.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            swiped.current = true;
            show(index + (dx < 0 ? 1 : -1));
        }
    };

    // Drag (mouse or finger) to move around the zoomed photo.
    const onPointerDown = (e) => {
        dragged.current = false;
        // Buttons on the photo (zoom, arrows) keep working normally.
        if (zoom <= 1 || e.target.closest('button')) return;
        drag.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
        e.currentTarget.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e) => {
        const start = drag.current;
        if (!start) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (!dragged.current && Math.hypot(dx, dy) < 5) return;
        dragged.current = true;
        setDragging(true);
        setPan(clampPan({ x: start.panX + dx, y: start.panY + dy }, zoom));
    };
    const endDrag = () => {
        drag.current = null;
        setDragging(false);
    };

    return (
        <div className="flex flex-col h-full bg-white">
            <div
                ref={frameRef}
                onTouchStart={onTouchStart}
                onTouchEnd={onTouchEnd}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onClick={(e) => {
                    // A swipe or a drag also fires a click; don't change the zoom on it.
                    if (swiped.current || dragged.current) {
                        swiped.current = false;
                        dragged.current = false;
                        return;
                    }
                    zoomTo(nextZoom(), { x: e.clientX, y: e.clientY });
                }}
                style={{ touchAction: zoom > 1 ? 'none' : 'pan-y' }}
                className={`relative flex-1 min-h-[220px] flex items-center justify-center overflow-hidden select-none ${
                    zoom > 1 ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
                }`}
            >
                <img
                    src={sizedImage(current, 1600)}
                    alt={`${alt} - photo ${index + 1} of ${images.length}`}
                    draggable={false}
                    style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
                    className={`w-full h-full object-contain pointer-events-none ${
                        dragging ? '' : 'transition-transform duration-200'
                    }`}
                />

                {zoom > 1 && !dragging && (
                    <span className="absolute bottom-3 left-3 px-3 py-1.5 rounded-full bg-ink/80 text-white text-xs font-semibold flex items-center gap-1.5 pointer-events-none">
                        <Move className="w-3.5 h-3.5" aria-hidden="true" /> Drag to move · tap to zoom out
                    </span>
                )}

                {badge && zoom === 1 && (
                    <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-semibold bg-ink text-white">
                        {badge}
                    </span>
                )}

                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        zoomTo(nextZoom());
                    }}
                    aria-label={zoom > 1 ? 'Zoom out' : 'Zoom in'}
                    className="absolute bottom-3 right-3 w-11 h-11 rounded-full bg-ink/85 hover:bg-ink text-white flex items-center justify-center shadow-lg cursor-pointer"
                >
                    {zoom === ZOOM_STEPS[ZOOM_STEPS.length - 1] ? (
                        <ZoomOut className="w-4 h-4" />
                    ) : (
                        <ZoomIn className="w-4 h-4" />
                    )}
                </button>

                {many && (
                    <>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                show(index - 1);
                            }}
                            aria-label="Previous photo"
                            className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                show(index + 1);
                            }}
                            aria-label="Next photo"
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </button>
                    </>
                )}
            </div>

            {many && (
                <div className="p-3 bg-white border-t border-stone-200 flex items-center gap-2 overflow-x-auto custom-scrollbar shrink-0">
                    {images.map((url, idx) => (
                        <button
                            key={url}
                            type="button"
                            onClick={() => show(idx)}
                            aria-label={`Show photo ${idx + 1}`}
                            aria-current={idx === index}
                            className={`w-16 h-14 rounded-xl overflow-hidden border-2 bg-stone-100 shrink-0 transition cursor-pointer ${
                                idx === index
                                    ? 'border-bronze'
                                    : 'border-transparent opacity-70 hover:opacity-100'
                            }`}
                        >
                            <img src={sizedImage(url, 200)} alt="" loading="lazy" className="w-full h-full object-cover" />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
