import { SHAPE_LABELS, extractDiagramMetrics, resolveFurnitureShape } from './dimensionDiagramModel';

const INK = '#1D2A27';
const SOFT = '#625D57';
// Soft shading so pieces read as padded and solid rather than flat outlines.
const FILL = 'url(#dd-fill)';
const FILL_ALT = 'url(#dd-fill-alt)';
const METAL = 'url(#dd-metal)';
const SHADOW = 'rgba(29, 42, 39, 0.10)';

/** Shared gradients for every drawing. */
function DiagramDefs() {
    return (
        <defs>
            <linearGradient id="dd-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#FFFFFF" />
                <stop offset="1" stopColor="#ECE5D8" />
            </linearGradient>
            <linearGradient id="dd-fill-alt" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#F4EFE6" />
                <stop offset="1" stopColor="#DCD2C0" />
            </linearGradient>
            <linearGradient id="dd-metal" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#8E979C" />
                <stop offset="0.45" stopColor="#F4F6F7" />
                <stop offset="1" stopColor="#7F888D" />
            </linearGradient>
            <radialGradient id="dd-floor" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0" stopColor="rgba(29,42,39,0.16)" />
                <stop offset="1" stopColor="rgba(29,42,39,0)" />
            </radialGradient>
        </defs>
    );
}

/** Soft floor shadow under a piece. */
function Floor({ cx, y, w }) {
    return <ellipse cx={cx} cy={y + 2} rx={w / 2} ry="5" fill="url(#dd-floor)" />;
}
const ACCENT = '#C2683F';
const FONT = 'Plus Jakarta Sans, system-ui, sans-serif';

/** Horizontal architectural dimension line with end ticks and label. */
function HDim({ x1, x2, y, label, position = 'bottom' }) {
    if (!label) return null;
    const mid = (x1 + x2) / 2;
    const textY = position === 'top' ? y - 7 : y + 14;
    return (
        <g aria-hidden="true">
            <line x1={x1} y1={y} x2={x2} y2={y} stroke={ACCENT} strokeWidth="1.25" />
            <line x1={x1} y1={y - 4.5} x2={x1} y2={y + 4.5} stroke={ACCENT} strokeWidth="1.25" />
            <line x1={x2} y1={y - 4.5} x2={x2} y2={y + 4.5} stroke={ACCENT} strokeWidth="1.25" />
            <text
                x={mid}
                y={textY}
                textAnchor="middle"
                fill={INK}
                fontSize="10.5"
                fontWeight="600"
                fontFamily={FONT}
            >
                {label}
            </text>
        </g>
    );
}

/** Vertical architectural dimension line with end ticks and rotated label. */
function VDim({ x, y1, y2, label, side = 'left', dashed = false }) {
    if (!label) return null;
    const mid = (y1 + y2) / 2;
    const tx = side === 'left' ? x - 9 : x + 11;
    return (
        <g aria-hidden="true">
            <line
                x1={x}
                y1={y1}
                x2={x}
                y2={y2}
                stroke={ACCENT}
                strokeWidth="1.25"
                strokeDasharray={dashed ? '3 2.5' : undefined}
            />
            <line x1={x - 4.5} y1={y1} x2={x + 4.5} y2={y1} stroke={ACCENT} strokeWidth="1.25" />
            <line x1={x - 4.5} y1={y2} x2={x + 4.5} y2={y2} stroke={ACCENT} strokeWidth="1.25" />
            <text
                x={tx}
                y={mid}
                textAnchor="middle"
                dominantBaseline="middle"
                transform={`rotate(-90 ${tx} ${mid})`}
                fill={INK}
                fontSize="10.5"
                fontWeight="600"
                fontFamily={FONT}
            >
                {label}
            </text>
        </g>
    );
}

/** Diagonal parallel dimension line along an angled edge (e.g. isometric mattress). */
function DiagDim({ x1, y1, x2, y2, offset = 16, label }) {
    if (!label) return null;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    // Unit normal pointing outward
    const nx = (-dy / len) * offset;
    const ny = (dx / len) * offset;
    const ax1 = x1 + nx;
    const ay1 = y1 + ny;
    const ax2 = x2 + nx;
    const ay2 = y2 + ny;
    const tx = (ax1 + ax2) / 2 + (nx / (Math.abs(offset) || 1)) * 11;
    const ty = (ay1 + ay2) / 2 + (ny / (Math.abs(offset) || 1)) * 11;
    let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (angle > 90 || angle < -90) angle += 180;
    const tick = 4.5;
    const tnx = (-dy / len) * tick;
    const tny = (dx / len) * tick;

    return (
        <g aria-hidden="true">
            {/* Subtle witness lines */}
            <line x1={x1} y1={y1} x2={ax1} y2={ay1} stroke={ACCENT} strokeWidth="0.8" strokeOpacity="0.45" />
            <line x1={x2} y1={y2} x2={ax2} y2={ay2} stroke={ACCENT} strokeWidth="0.8" strokeOpacity="0.45" />
            {/* Parallel dimension line */}
            <line x1={ax1} y1={ay1} x2={ax2} y2={ay2} stroke={ACCENT} strokeWidth="1.25" />
            <line x1={ax1 - tnx} y1={ay1 - tny} x2={ax1 + tnx} y2={ay1 + tny} stroke={ACCENT} strokeWidth="1.25" />
            <line x1={ax2 - tnx} y1={ay2 - tny} x2={ax2 + tnx} y2={ay2 + tny} stroke={ACCENT} strokeWidth="1.25" />
            <text
                x={tx}
                y={ty}
                textAnchor="middle"
                dominantBaseline="middle"
                transform={`rotate(${angle} ${tx} ${ty})`}
                fill={INK}
                fontSize="10.5"
                fontWeight="600"
                fontFamily={FONT}
            >
                {label}
            </text>
        </g>
    );
}

/** Small uppercase view caption above each elevation. */
function ViewTag({ x, y, text }) {
    return (
        <text
            x={x}
            y={y}
            textAnchor="middle"
            fill={SOFT}
            fontSize="9"
            fontWeight="700"
            letterSpacing="0.09em"
            fontFamily={FONT}
        >
            {text.toUpperCase()}
        </text>
    );
}

/** Realistic contoured sofa side elevation (supports optional headrest-up & reclined-depth overlays). */
function SofaSideProfile({ x = 328, baseY = 160, m, showRecline = false }) {
    const hasHeadrestUp = Boolean(m.headrestUp);
    const hasReclined = Boolean(m.reclinedDepth) || showRecline;
    return (
        <g>
            {/* Optional raised headrest dashed contour */}
            {hasHeadrestUp && (
                <path
                    d={`M${x + 4} ${baseY - 96} C${x + 1} ${baseY - 114} ${x + 18} ${baseY - 118} ${x + 25} ${baseY - 102} L${x + 29} ${baseY - 82}`}
                    fill="none"
                    stroke={ACCENT}
                    strokeWidth="1.3"
                    strokeDasharray="3.5 2.5"
                />
            )}

            {/* Backrest & frame side contour */}
            <path
                d={`M${x + 10} ${baseY - 12}
                   L${x + 4} ${baseY - 84}
                   C${x + 3} ${baseY - 96} ${x + 20} ${baseY - 98} ${x + 26} ${baseY - 84}
                   L${x + 35} ${baseY - 46}
                   L${x + 78} ${baseY - 46}
                   C${x + 86} ${baseY - 46} ${x + 88} ${baseY - 38} ${x + 86} ${baseY - 26}
                   L${x + 84} ${baseY - 12}
                   Z`}
                fill={FILL}
                stroke={INK}
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            {/* Sculpted side armrest silhouette */}
            <path
                d={`M${x + 16} ${baseY - 18}
                   L${x + 16} ${baseY - 56}
                   C${x + 16} ${baseY - 64} ${x + 24} ${baseY - 66} ${x + 34} ${baseY - 64}
                   L${x + 76} ${baseY - 60}
                   C${x + 84} ${baseY - 59} ${x + 85} ${baseY - 52} ${x + 84} ${baseY - 42}
                   L${x + 82} ${baseY - 18}
                   Z`}
                fill={FILL_ALT}
                stroke={INK}
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            {/* Seat cushion top contour */}
            <path
                d={`M${x + 34} ${baseY - 46} C${x + 48} ${baseY - 51} ${x + 68} ${baseY - 51} ${x + 82} ${baseY - 45}`}
                fill="none"
                stroke={INK}
                strokeWidth="1.2"
            />
            {/* Tapered legs */}
            <path d={`M${x + 14} ${baseY - 12} L${x + 11} ${baseY} M${x + 76} ${baseY - 12} L${x + 79} ${baseY}`} stroke={INK} strokeWidth="2.4" strokeLinecap="round" />

            {/* Optional reclined footrest dashed extension */}
            {hasReclined && (
                <path
                    d={`M${x + 85} ${baseY - 44} L${x + 112} ${baseY - 32} C${x + 116} ${baseY - 30} ${x + 116} ${baseY - 22} ${x + 111} ${baseY - 20} L${x + 84} ${baseY - 24}`}
                    fill={FILL}
                    fillOpacity="0.6"
                    stroke={ACCENT}
                    strokeWidth="1.3"
                    strokeDasharray="3.5 2.5"
                />
            )}

            {/* Side dimension callouts */}
            {hasHeadrestUp && (
                <VDim x={x - 6} y1={baseY - 114} y2={baseY} label={m.headrestUp} side="left" dashed />
            )}
            {m.reclinedDepth ? (
                <HDim x1={x + 4} x2={x + 114} y={baseY + 18} label={`Recl. ${m.reclinedDepth}`} />
            ) : (
                <HDim x1={x + 4} x2={x + 86} y={baseY + 18} label={m.sideDepth ? `D ${m.sideDepth}` : ''} />
            )}
            {m.reclinedDepth && m.sideDepth && (
                <HDim x1={x + 4} x2={x + 86} y={baseY - 102} label={`D ${m.sideDepth}`} position="top" />
            )}
        </g>
    );
}

/* ---------- Realistic Contoured Sofas ---------- */

function SofaStandard({ m }) {
    return (
        <>
            <ViewTag x={175} y={18} text="Front view" />
            {/* Sculpted back cushions (3 plump pillows) */}
            <path
                d="M78 102 L78 66 C78 52 94 48 112 48 C130 48 142 53 142 66 L142 102"
                fill={FILL}
                stroke={INK}
                strokeWidth="1.5"
            />
            <path
                d="M142 102 L142 66 C142 52 158 48 175 48 C192 48 208 52 208 66 L208 102"
                fill={FILL}
                stroke={INK}
                strokeWidth="1.5"
            />
            <path
                d="M208 102 L208 66 C208 53 220 48 238 48 C256 48 272 52 272 66 L272 102"
                fill={FILL}
                stroke={INK}
                strokeWidth="1.5"
            />
            {/* Subtle cushion crease lines */}
            <path d="M92 78 Q110 82 128 78 M156 78 Q175 82 194 78 M222 78 Q240 82 258 78" fill="none" stroke={SOFT} strokeWidth="0.9" strokeOpacity="0.45" />

            {/* Sculpted rolled/curved armrests */}
            <path
                d="M58 146 L56 96 C56 80 68 74 78 76 C86 78 88 86 86 96 L84 146 Z"
                fill={FILL_ALT}
                stroke={INK}
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            <path
                d="M292 146 L294 96 C294 80 282 74 272 76 C264 78 262 86 264 96 L266 146 Z"
                fill={FILL_ALT}
                stroke={INK}
                strokeWidth="1.5"
                strokeLinejoin="round"
            />

            {/* 3 domed seat cushions */}
            <path d="M84 128 L84 108 C84 102 98 100 114 100 C130 100 144 102 144 108 L144 128 Z" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <path d="M144 128 L144 108 C144 102 159 100 175 100 C191 100 206 102 206 108 L206 128 Z" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <path d="M206 128 L206 108 C206 102 220 100 236 100 C252 100 266 102 266 108 L266 128 Z" fill={FILL} stroke={INK} strokeWidth="1.4" />

            {/* Upholstered base rail & tapered legs */}
            <rect x="84" y="128" width="182" height="18" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <path d="M68 146 L65 160 M282 146 L285 160" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />

            {/* Optional seat height / seat width callouts */}
            {m.seatHeight && <VDim x={122} y1={100} y2={160} label={m.seatHeight} side="right" />}
            {m.seatWidth && <HDim x1={84} x2={266} y={38} label={`Seat W ${m.seatWidth}`} position="top" />}

            {/* Side elevation */}
            <ViewTag x={374} y={18} text="Side view" />
            <SofaSideProfile x={328} baseY={160} m={m} />

            <VDim x={34} y1={48} y2={160} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={56} x2={294} y={178} label={m.primaryWidth ? `Width ${m.primaryWidth}` : ''} />
        </>
    );
}

function SofaUShape({ m }) {
    return (
        <>
            <ViewTag x={174} y={18} text="Front elevation" />
            {/* Backrest pillows */}
            <path
                d="M66 102 L66 64 C66 54 80 50 108 50 L240 50 C268 50 282 54 282 64 L282 102"
                fill={FILL}
                stroke={INK}
                strokeWidth="1.5"
            />
            <line x1="120" y1="54" x2="120" y2="100" stroke={SOFT} strokeWidth="1" strokeOpacity="0.5" />
            <line x1="174" y1="54" x2="174" y2="100" stroke={SOFT} strokeWidth="1" strokeOpacity="0.5" />
            <line x1="228" y1="54" x2="228" y2="100" stroke={SOFT} strokeWidth="1" strokeOpacity="0.5" />
            {/* Left & right chaise lounges */}
            <path d="M54 148 L54 96 C54 88 64 86 84 86 L108 86 C114 86 116 92 116 102 L116 148 Z" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <path d="M232 148 L232 102 C232 92 234 86 240 86 L264 86 C284 86 294 88 294 96 L294 148 Z" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <line x1="56" y1="124" x2="116" y2="124" stroke={INK} strokeWidth="1.2" />
            <line x1="232" y1="124" x2="292" y2="124" stroke={INK} strokeWidth="1.2" />
            {/* Center seat cushions */}
            <path d="M116 128 L116 108 C116 102 128 100 145 100 C162 100 174 102 174 108 L174 128 Z" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <path d="M174 128 L174 108 C174 102 186 100 203 100 C220 100 232 102 232 108 L232 128 Z" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <rect x="116" y="128" width="116" height="20" rx="2" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <path d="M64 148 L64 158 M284 148 L284 158" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />

            {/* Top-down U-shape plan */}
            <ViewTag x={372} y={18} text="Plan view" />
            <path
                d="M322 50 h100 a6 6 0 0 1 6 6 v94 a5 5 0 0 1 -5 5 h-24 a5 5 0 0 1 -5 -5 v-56 h-44 v56 a5 5 0 0 1 -5 5 h-24 a5 5 0 0 1 -5 -5 v-94 a6 6 0 0 1 6 -6 z"
                fill={FILL}
                stroke={INK}
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            {/* Backrest thickness line on plan */}
            <line x1="322" y1="64" x2="422" y2="64" stroke={SOFT} strokeWidth="1" strokeOpacity="0.6" />
            {m.sleepingArea && (
                <>
                    <rect
                        x="350"
                        y="94"
                        width="44"
                        height="52"
                        rx="3"
                        fill="none"
                        stroke={ACCENT}
                        strokeWidth="1.2"
                        strokeDasharray="3.5 2.5"
                    />
                    <text x="372" y="123" textAnchor="middle" fill={ACCENT} fontSize="8.5" fontWeight="700" fontFamily={FONT}>
                        Bed
                    </text>
                </>
            )}

            <VDim x={34} y1={50} y2={158} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={54} x2={294} y={178} label={m.primaryWidth ? `Width ${m.primaryWidth}` : ''} />
            <VDim x={440} y1={50} y2={155} label={m.sideDepth || ''} side="right" />
            {m.seatHeight && <HDim x1={116} x2={232} y={38} label={`Seat H ${m.seatHeight}`} position="top" />}
        </>
    );
}

function SofaCorner({ m }) {
    return (
        <>
            <ViewTag x={172} y={18} text="Front elevation" />
            {/* Back cushions */}
            <path d="M62 102 L62 62 C62 52 78 48 112 48 L244 48 C264 48 274 52 274 62 L274 102" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <line x1="128" y1="52" x2="128" y2="100" stroke={SOFT} strokeWidth="1" strokeOpacity="0.5" />
            <line x1="198" y1="52" x2="198" y2="100" stroke={SOFT} strokeWidth="1" strokeOpacity="0.5" />
            {/* Left chaise */}
            <path d="M54 148 L54 94 C54 86 66 84 94 84 L124 84 C128 84 130 90 130 100 L130 148 Z" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <line x1="56" y1="124" x2="130" y2="124" stroke={INK} strokeWidth="1.2" />
            {/* Seat cushions */}
            <path d="M130 128 L130 108 C130 102 146 100 165 100 C184 100 198 102 198 108 L198 128 Z" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <path d="M198 128 L198 108 C198 102 214 100 233 100 C252 100 266 102 266 108 L266 128 Z" fill={FILL} stroke={INK} strokeWidth="1.4" />
            {/* Right curved arm */}
            <path d="M266 148 L266 96 C266 82 274 78 282 80 C288 82 290 90 290 98 L288 148 Z" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <rect x="130" y="128" width="136" height="20" rx="2" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <path d="M66 148 L66 158 M278 148 L278 158" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />

            {/* Top-down L-plan */}
            <ViewTag x={372} y={18} text="L-Plan view" />
            <path
                d="M326 50 h92 a6 6 0 0 1 6 6 v32 a5 5 0 0 1 -5 5 h-54 v57 a5 5 0 0 1 -5 5 h-28 a6 6 0 0 1 -6 -6 v-93 a6 6 0 0 1 6 -6 z"
                fill={FILL}
                stroke={INK}
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            <line x1="326" y1="64" x2="418" y2="64" stroke={SOFT} strokeWidth="1" strokeOpacity="0.6" />

            <VDim x={34} y1={48} y2={158} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={54} x2={290} y={178} label={m.primaryWidth ? `Width ${m.primaryWidth}` : ''} />
            <VDim x={438} y1={50} y2={155} label={m.sideDepth || ''} side="right" />
        </>
    );
}

function Sofa3Plus2({ m }) {
    return (
        <>
            {/* 3 Seater */}
            <ViewTag x={152} y={18} text="3 Seater" />
            <path d="M68 104 L68 68 C68 56 80 52 96 52 C112 52 124 56 124 68 L124 104" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <path d="M124 104 L124 68 C124 56 136 52 152 52 C168 52 180 56 180 68 L180 104" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <path d="M180 104 L180 68 C180 56 192 52 208 52 C224 52 236 56 236 68 L236 104" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <path d="M52 146 L50 98 C50 84 60 80 68 82 C74 84 76 90 74 98 L72 146 Z" fill={FILL_ALT} stroke={INK} strokeWidth="1.4" />
            <path d="M252 146 L254 98 C254 84 244 80 236 82 C230 84 228 90 230 98 L232 146 Z" fill={FILL_ALT} stroke={INK} strokeWidth="1.4" />
            <rect x="72" y="104" width="53" height="24" rx="5" fill={FILL} stroke={INK} strokeWidth="1.3" />
            <rect x="125" y="104" width="54" height="24" rx="5" fill={FILL} stroke={INK} strokeWidth="1.3" />
            <rect x="179" y="104" width="53" height="24" rx="5" fill={FILL} stroke={INK} strokeWidth="1.3" />
            <rect x="72" y="128" width="160" height="18" rx="3" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <path d="M62 146 L60 158 M242 146 L244 158" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />

            {/* 2 Seater */}
            <ViewTag x={356} y={18} text="2 Seater" />
            <path d="M300 104 L300 68 C300 56 312 52 328 52 C344 52 356 56 356 68 L356 104" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <path d="M356 104 L356 68 C356 56 368 52 384 52 C400 52 412 56 412 68 L412 104" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <path d="M284 146 L282 98 C282 84 292 80 300 82 C306 84 308 90 306 98 L304 146 Z" fill={FILL_ALT} stroke={INK} strokeWidth="1.4" />
            <path d="M428 146 L430 98 C430 84 420 80 412 82 C406 84 404 90 406 98 L408 146 Z" fill={FILL_ALT} stroke={INK} strokeWidth="1.4" />
            <rect x="304" y="104" width="52" height="24" rx="5" fill={FILL} stroke={INK} strokeWidth="1.3" />
            <rect x="356" y="104" width="52" height="24" rx="5" fill={FILL} stroke={INK} strokeWidth="1.3" />
            <rect x="304" y="128" width="104" height="18" rx="3" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <path d="M294 146 L292 158 M418 146 L420 158" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />

            <VDim x={32} y1={52} y2={158} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={50} x2={254} y={178} label={m.threeSeater || (m.primaryWidth ? `W ${m.primaryWidth}` : '')} />
            <HDim x1={282} x2={430} y={178} label={m.twoSeater || (m.sideDepth ? `D ${m.sideDepth}` : '')} />
        </>
    );
}

function SofaBed({ m }) {
    return (
        <>
            <ViewTag x={175} y={18} text="Sofa & pull-out sleeper" />
            {/* Contoured sofa upper */}
            <path d="M78 90 L78 58 C78 48 98 44 126 44 C154 44 174 48 174 58 L174 90" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <path d="M174 90 L174 58 C174 48 194 44 222 44 C250 44 270 48 270 58 L270 90" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <path d="M58 122 L56 80 C56 68 68 64 78 66 C84 68 86 74 84 82 L82 122 Z" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <path d="M292 122 L294 80 C294 68 282 64 272 66 C266 68 264 74 266 82 L268 122 Z" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <rect x="82" y="88" width="93" height="20" rx="4" fill={FILL} stroke={INK} strokeWidth="1.3" />
            <rect x="175" y="88" width="93" height="20" rx="4" fill={FILL} stroke={INK} strokeWidth="1.3" />
            <rect x="82" y="108" width="186" height="14" rx="2" fill={FILL} stroke={INK} strokeWidth="1.4" />
            {/* Pull-out mattress extension */}
            <rect
                x="82"
                y="124"
                width="186"
                height="34"
                rx="4"
                fill={FILL}
                fillOpacity="0.7"
                stroke={ACCENT}
                strokeWidth="1.3"
                strokeDasharray="4 3"
            />
            <text x="175" y="145" textAnchor="middle" fill={ACCENT} fontSize="10" fontWeight="700" fontFamily={FONT}>
                {m.sleepingArea ? `Sleeping area: ${m.sleepingArea}` : 'Pull-out sleeping area'}
            </text>

            <ViewTag x={374} y={18} text="Side view" />
            <SofaSideProfile x={328} baseY={158} m={m} />

            <VDim x={34} y1={44} y2={122} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={56} x2={294} y={178} label={m.primaryWidth ? `Width ${m.primaryWidth}` : ''} />
        </>
    );
}

function SofaRecliner({ m }) {
    return (
        <>
            <ViewTag x={174} y={18} text="Front view" />
            {/* Sculpted high-back headrest cushions */}
            <path d="M76 102 L76 54 C76 42 94 38 124 38 C154 38 172 42 172 54 L172 102" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <path d="M176 102 L176 54 C176 42 194 38 224 38 C254 38 272 42 272 54 L272 102" fill={FILL} stroke={INK} strokeWidth="1.5" />
            {/* Headrest pillow crease */}
            <path d="M82 68 Q124 75 166 68 M182 68 Q224 75 266 68" fill="none" stroke={SOFT} strokeWidth="1.1" />
            {/* Plush pillow arms */}
            <path d="M56 150 L54 96 C54 80 68 74 78 78 C84 80 86 88 84 98 L82 150 Z" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <path d="M292 150 L294 96 C294 80 280 74 270 78 C264 80 262 88 264 98 L266 150 Z" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            {/* Deep seat & footrest apron */}
            <path d="M82 126 L82 104 C82 98 100 96 127 96 C154 96 174 98 174 104 L174 126 Z" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <path d="M174 126 L174 104 C174 98 194 96 221 96 C248 96 266 98 266 104 L266 126 Z" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <rect x="82" y="126" width="184" height="24" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <line x1="174" y1="126" x2="174" y2="150" stroke={INK} strokeWidth="1.2" />

            {/* Side recliner profile with headrest-up & extended footrest */}
            <ViewTag x={378} y={18} text="Recline profile" />
            <SofaSideProfile x={324} baseY={156} m={m} showRecline />

            <VDim x={34} y1={38} y2={150} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={54} x2={294} y={178} label={m.primaryWidth ? `Width ${m.primaryWidth}` : ''} />
        </>
    );
}

function SofaArmchair({ m }) {
    return (
        <>
            <ViewTag x={165} y={18} text="Front view" />
            <path d="M114 104 L114 60 C114 48 134 44 165 44 C196 44 216 48 216 60 L216 104" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <path d="M96 146 L94 96 C94 82 106 76 116 78 C122 80 124 88 122 96 L120 146 Z" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <path d="M234 146 L236 96 C236 82 224 76 214 78 C208 80 206 88 208 96 L210 146 Z" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <path d="M120 128 L120 106 C120 100 138 98 165 98 C192 98 210 100 210 106 L210 128 Z" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <rect x="120" y="128" width="90" height="18" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <path d="M106 146 L102 160 M224 146 L228 160" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />

            <ViewTag x={356} y={18} text="Side view" />
            <SofaSideProfile x={312} baseY={160} m={m} />

            <VDim x={68} y1={44} y2={160} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={94} x2={236} y={178} label={m.primaryWidth ? `W ${m.primaryWidth}` : ''} />
        </>
    );
}

/* ---------- Beds & Realistic 3D Mattress ---------- */

function BedBlueprint({ m, variant }) {
    const isOttoman = variant === 'bed-ottoman';
    const isWingback = variant === 'bed-wingback';
    const isDivan = variant === 'bed-divan';

    return (
        <>
            <ViewTag x={144} y={18} text="Headboard & width" />
            {isWingback ? (
                <path
                    d="M74 44 h140 v104 h-140 z M64 48 h14 v100 h-14 z M210 48 h14 v100 h-14 z"
                    fill={FILL}
                    stroke={INK}
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                />
            ) : (
                <rect x="74" y="44" width="140" height="104" rx="7" fill={FILL} stroke={INK} strokeWidth="1.5" />
            )}
            {/* Panel stitching */}
            <line x1="109" y1="50" x2="109" y2="102" stroke={SOFT} strokeWidth="0.9" strokeOpacity="0.5" />
            <line x1="144" y1="50" x2="144" y2="102" stroke={SOFT} strokeWidth="0.9" strokeOpacity="0.5" />
            <line x1="179" y1="50" x2="179" y2="102" stroke={SOFT} strokeWidth="0.9" strokeOpacity="0.5" />
            {/* Mattress & base */}
            <rect x="74" y="102" width="140" height="20" rx="5" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <rect x="74" y="122" width="140" height="26" rx="2" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            {isDivan && (
                <>
                    <rect x="84" y="128" width="54" height="14" rx="2" fill={FILL} stroke={INK} strokeWidth="1" />
                    <rect x="150" y="128" width="54" height="14" rx="2" fill={FILL} stroke={INK} strokeWidth="1" />
                </>
            )}
            <rect x="80" y="148" width="10" height="8" rx="1.5" fill={INK} />
            <rect x="198" y="148" width="10" height="8" rx="1.5" fill={INK} />

            {/* Side length elevation */}
            <ViewTag x={346} y={18} text={isOttoman ? 'Side & ottoman lift' : 'Side length'} />
            <rect x="268" y="44" width="14" height="104" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <rect x="282" y="120" width="142" height="28" rx="2" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <rect x="282" y="102" width="142" height="18" rx="4" fill={FILL} stroke={INK} strokeWidth="1.4" />
            {isOttoman && (
                <>
                    <path
                        d="M284 102 l132 -32 l4 13 l-132 32 z"
                        fill="none"
                        stroke={ACCENT}
                        strokeWidth="1.25"
                        strokeDasharray="4 3"
                    />
                    <text x="353" y="138" textAnchor="middle" fill={ACCENT} fontSize="9" fontWeight="700" fontFamily={FONT}>
                        {m.storageDepth ? `Storage ${m.storageDepth}` : 'Underbed storage'}
                    </text>
                </>
            )}
            {isDivan && (
                <>
                    <rect x="296" y="126" width="52" height="15" rx="2" fill={FILL} stroke={INK} strokeWidth="1" />
                    <rect x="358" y="126" width="52" height="15" rx="2" fill={FILL} stroke={INK} strokeWidth="1" />
                </>
            )}
            <rect x="272" y="148" width="9" height="8" rx="1.5" fill={INK} />
            <rect x="410" y="148" width="9" height="8" rx="1.5" fill={INK} />

            <VDim x={40} y1={44} y2={156} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={74} x2={214} y={178} label={m.primaryWidth ? `Width ${m.primaryWidth}` : ''} />
            <HDim x1={268} x2={424} y={178} label={m.sideDepth ? `Length ${m.sideDepth}` : ''} />
        </>
    );
}

/** Realistic 3D pillow-top mattress with diagonal parallel Width & Length lines and vertical Depth. */
function BedMattress({ m }) {
    return (
        <>
            <ViewTag x={230} y={18} text="Mattress dimensions" />
            {/* Drop shadow */}
            <path
                d="M90 120 L214 168 Q226 172 238 168 L368 118 L244 74 Z"
                fill="#E8E2D6"
                opacity="0.55"
            />
            {/* Front-left side wall (Width side) */}
            <path
                d="M84 96 Q84 100 88 102 L212 150 Q222 154 226 154 L226 176 Q220 176 210 172 L88 124 Q84 122 84 118 Z"
                fill={FILL_ALT}
                stroke={INK}
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            {/* Front-right side wall (Length side) */}
            <path
                d="M226 154 Q232 154 242 150 L368 100 Q372 98 372 94 L372 116 Q372 120 368 122 L242 172 Q232 176 226 176 Z"
                fill={FILL}
                stroke={INK}
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            {/* Top sleeping surface (rounded pillow-top) */}
            <path
                d="M88 94 L214 46 Q226 42 238 46 L368 92 Q374 95 368 99 L242 149 Q230 153 218 149 L88 101 Q82 98 88 94 Z"
                fill={FILL}
                stroke={INK}
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            {/* Pillow-top piped seam around side walls */}
            <path
                d="M84 106 L214 156 Q226 160 238 156 L372 104"
                fill="none"
                stroke={SOFT}
                strokeWidth="1"
                strokeDasharray="3 2.5"
            />
            {/* Quilted diamond pattern on top surface */}
            <g stroke={SOFT} strokeWidth="0.85" strokeOpacity="0.45">
                <line x1="132" y1="78" x2="262" y2="126" />
                <line x1="174" y1="62" x2="304" y2="110" />
                <line x1="216" y1="48" x2="344" y2="95" />
                <line x1="128" y1="114" x2="258" y2="62" />
                <line x1="170" y1="130" x2="300" y2="78" />
                <line x1="212" y1="145" x2="342" y2="92" />
            </g>
            {/* Side carry handles */}
            <line x1="268" y1="150" x2="292" y2="141" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
            <line x1="322" y1="129" x2="346" y2="120" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />

            {/* Diagonal parallel measurement lines + vertical depth */}
            <DiagDim x1={84} y1={124} x2={220} y2={176} offset={18} label={m.primaryWidth ? `Width ${m.primaryWidth}` : ''} />
            <DiagDim x1={232} y1={176} x2={372} y2={122} offset={18} label={m.sideDepth ? `Length ${m.sideDepth}` : ''} />
            <VDim x={392} y1={94} y2={122} label={m.primaryHeight ? `D ${m.primaryHeight}` : ''} side="right" />
        </>
    );
}

/* ---------- Tables ---------- */

function TableBlueprint({ m, variant }) {
    const isCoffee = variant === 'table-coffee';
    const isConsole = variant === 'table-console';
    const isSide = variant === 'table-side';
    const isSet = variant === 'table-dining-set';

    const topY = isCoffee ? 96 : 64;
    const frontX = isSide ? 124 : 64;
    const frontW = isSide ? 116 : 220;
    const sideW = isConsole ? 48 : 78;

    return (
        <>
            <ViewTag x={frontX + frontW / 2} y={18} text="Front view" />
            {isSet && (
                <g stroke={SOFT} strokeWidth="1.1" fill={FILL} opacity="0.85">
                    <rect x="94" y="40" width="34" height="24" rx="5" />
                    <rect x="157" y="40" width="34" height="24" rx="5" />
                    <rect x="220" y="40" width="34" height="24" rx="5" />
                </g>
            )}
            <rect x={frontX} y={topY} width={frontW} height="14" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <rect x={frontX + 16} y={topY + 14} width="10" height={156 - (topY + 14)} fill={FILL_ALT} stroke={INK} strokeWidth="1.4" />
            <rect x={frontX + frontW - 26} y={topY + 14} width="10" height={156 - (topY + 14)} fill={FILL_ALT} stroke={INK} strokeWidth="1.4" />
            {isCoffee && (
                <line x1={frontX + 26} y1="138" x2={frontX + frontW - 26} y2="138" stroke={INK} strokeWidth="1.3" />
            )}

            <ViewTag x={332 + sideW / 2} y={18} text="Side view" />
            <rect x="332" y={topY} width={sideW} height="14" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <rect x="342" y={topY + 14} width="9" height={156 - (topY + 14)} fill={FILL_ALT} stroke={INK} strokeWidth="1.4" />
            <rect x={332 + sideW - 19} y={topY + 14} width="9" height={156 - (topY + 14)} fill={FILL_ALT} stroke={INK} strokeWidth="1.4" />

            <VDim x={38} y1={topY} y2={156} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={frontX} x2={frontX + frontW} y={178} label={m.primaryWidth ? `${m.primaryWidthLabel} ${m.primaryWidth}` : ''} />
            <HDim x1={332} x2={332 + sideW} y={178} label={m.sideDepth ? `W ${m.sideDepth}` : ''} />
        </>
    );
}

/* ---------- Chairs ---------- */

function DiningChairFront({ isStool }) {
    const top = isStool ? 50 : 38;
    const seatY = isStool ? 86 : 100;
    const buttons = [];
    for (let row = 0; row < (isStool ? 2 : 3); row += 1) {
        for (let col = 0; col < 4 - (row % 2); col += 1) {
            buttons.push([138 + col * 14 + (row % 2) * 7, top + 14 + row * 14]);
        }
    }
    return (
        <g>
            <Floor cx={160} y={156} w={98} />
            {/* Back: curved top, slightly narrower than the seat */}
            <path
                d={`M128 ${seatY} V${top + 14} Q128 ${top} 142 ${top - 2} H178 Q192 ${top} 192 ${top + 14} V${seatY} Z`}
                fill={FILL}
                stroke={INK}
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            {/* Stud trim */}
            <path
                d={`M132 ${seatY - 2} V${top + 15} Q132 ${top + 4} 143 ${top + 2} H177 Q188 ${top + 4} 188 ${top + 15} V${seatY - 2}`}
                fill="none"
                stroke={SOFT}
                strokeWidth="1.6"
                strokeDasharray="0.1 3.4"
                strokeLinecap="round"
            />
            {/* Button tufting with soft creases */}
            {buttons.map(([x, y], i) => (
                <g key={i}>
                    <circle cx={x} cy={y} r="1.6" fill={INK} />
                    <circle cx={x} cy={y} r="4.2" fill="none" stroke={SHADOW} strokeWidth="2" />
                </g>
            ))}
            {/* Padded seat */}
            <path
                d={`M117 ${seatY + 2} Q117 ${seatY - 4} 124 ${seatY - 4} H196 Q203 ${seatY - 4} 203 ${seatY + 2} V${seatY + 10} Q203 ${seatY + 15} 196 ${seatY + 15} H124 Q117 ${seatY + 15} 117 ${seatY + 10} Z`}
                fill={FILL_ALT}
                stroke={INK}
                strokeWidth="1.5"
            />
            {/* Tapered chrome legs */}
            <path d={`M124 ${seatY + 15} h8 l-2 ${156 - seatY - 15} h-4 z`} fill={METAL} stroke={INK} strokeWidth="1" />
            <path d={`M188 ${seatY + 15} h8 l-2 ${156 - seatY - 15} h-4 z`} fill={METAL} stroke={INK} strokeWidth="1" />
            {isStool && <line x1="126" y1="134" x2="194" y2="134" stroke={INK} strokeWidth="1.6" />}
        </g>
    );
}

function DiningChairSide({ isStool }) {
    const top = isStool ? 50 : 38;
    const seatY = isStool ? 86 : 100;
    return (
        <g>
            <Floor cx={347} y={156} w={84} />
            {/* Raked, padded back */}
            <path
                d={`M318 ${seatY + 2} L314 ${top + 6} Q314 ${top - 2} 322 ${top - 2} Q330 ${top - 2} 330 ${top + 8} L334 ${seatY - 2} Z`}
                fill={FILL}
                stroke={INK}
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            {/* Seat cushion */}
            <path
                d={`M316 ${seatY - 3} H376 Q383 ${seatY - 3} 383 ${seatY + 4} V${seatY + 9} Q383 ${seatY + 15} 376 ${seatY + 15} H316 Z`}
                fill={FILL_ALT}
                stroke={INK}
                strokeWidth="1.5"
            />
            {/* Straight front leg, curved (sabre) back leg */}
            <path d={`M370 ${seatY + 15} h7 l-1 ${156 - seatY - 15} h-5 z`} fill={METAL} stroke={INK} strokeWidth="1" />
            <path
                d={`M320 ${seatY + 15} q-2 ${(156 - seatY) * 0.55} -9 ${156 - seatY - 15} h5 q6 -${(156 - seatY) * 0.3} 11 -${156 - seatY - 15} z`}
                fill={METAL}
                stroke={INK}
                strokeWidth="1"
            />
            {isStool && <line x1="316" y1="134" x2="378" y2="134" stroke={INK} strokeWidth="1.6" />}
        </g>
    );
}

function ChairBlueprint({ m, variant }) {
    const isStool = variant === 'chair-bar-stool';
    const isOffice = variant === 'chair-office';
    const isAccent = variant === 'chair-accent';
    const top = isStool ? 50 : 38;
    const seatY = isStool ? 86 : 100;

    if (isOffice || isAccent) {
        return (
            <>
                <ViewTag x={160} y={18} text="Front view" />
                <Floor cx={160} y={156} w={96} />
                {isOffice ? (
                    <>
                        <rect x="126" y="42" width="68" height="58" rx="14" fill={FILL} stroke={INK} strokeWidth="1.5" />
                        <rect x="118" y="100" width="84" height="15" rx="6" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
                        <rect x="157" y="115" width="6" height="29" fill={METAL} stroke={INK} strokeWidth="1" />
                        <line x1="124" y1="156" x2="196" y2="156" stroke={INK} strokeWidth="2.2" />
                        <line x1="160" y1="142" x2="124" y2="156" stroke={INK} strokeWidth="1.8" />
                        <line x1="160" y1="142" x2="196" y2="156" stroke={INK} strokeWidth="1.8" />
                    </>
                ) : (
                    <>
                        <path d="M110 54 a50 42 0 0 1 100 0 v48 h-100 z" fill={FILL} stroke={INK} strokeWidth="1.5" />
                        <rect x="114" y="100" width="92" height="20" rx="7" fill={FILL_ALT} stroke={INK} strokeWidth="1.4" />
                        <path d="M124 120 h6 l-10 36 h-5 z" fill={METAL} stroke={INK} strokeWidth="1" />
                        <path d="M190 120 h6 l10 36 h-5 z" fill={METAL} stroke={INK} strokeWidth="1" />
                    </>
                )}
                <ViewTag x={346} y={18} text="Side view" />
                <Floor cx={347} y={156} w={84} />
                <path d="M312 40 h13 l6 58 h52 v15 h-67 z" fill={FILL} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
                <line x1="322" y1="113" x2="316" y2="156" stroke={INK} strokeWidth="2.2" />
                <line x1="374" y1="113" x2="380" y2="156" stroke={INK} strokeWidth="2.2" />
                <VDim x={82} y1={40} y2={156} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
                {m.seatHeight && <VDim x={398} y1={98} y2={156} label={`Seat ${m.seatHeight}`} side="right" />}
                <HDim x1={110} x2={210} y={178} label={m.primaryWidth ? `W ${m.primaryWidth}` : ''} />
                <HDim x1={312} x2={383} y={178} label={m.sideDepth ? `D ${m.sideDepth}` : ''} />
            </>
        );
    }

    return (
        <>
            <ViewTag x={160} y={18} text="Front view" />
            <DiningChairFront isStool={isStool} />
            <ViewTag x={346} y={18} text="Side view" />
            <DiningChairSide isStool={isStool} />

            <VDim x={92} y1={top - 2} y2={156} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            {m.seatHeight && <VDim x={402} y1={seatY - 3} y2={156} label={`Seat ${m.seatHeight}`} side="right" />}
            <HDim x1={117} x2={203} y={178} label={m.primaryWidth ? `W ${m.primaryWidth}` : ''} />
            <HDim x1={311} x2={383} y={178} label={m.sideDepth ? `D ${m.sideDepth}` : ''} />
        </>
    );
}

/* ---------- Wardrobes & Bedroom Sets ---------- */

function WardrobeBlueprint({ m, variant }) {
    const isSliding = variant === 'wardrobe-sliding';
    const isMirrored = variant === 'wardrobe-mirrored';
    const isSet = variant === 'wardrobe-bedroom-set';

    if (isSet) {
        return (
            <>
                <ViewTag x={230} y={18} text="Bedroom set overview" />
                {/* Wardrobe */}
                <rect x="74" y="40" width="116" height="118" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
                <line x1="132" y1="40" x2="132" y2="158" stroke={INK} strokeWidth="1.3" />
                <line x1="123" y1="90" x2="123" y2="108" stroke={INK} strokeWidth="1.6" />
                <line x1="141" y1="90" x2="141" y2="108" stroke={INK} strokeWidth="1.6" />
                {/* Chest of Drawers */}
                <rect x="214" y="84" width="96" height="74" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
                <line x1="214" y1="108" x2="310" y2="108" stroke={INK} strokeWidth="1.2" />
                <line x1="214" y1="133" x2="310" y2="133" stroke={INK} strokeWidth="1.2" />
                <line x1="252" y1="96" x2="272" y2="96" stroke={INK} strokeWidth="1.4" />
                <line x1="252" y1="120" x2="272" y2="120" stroke={INK} strokeWidth="1.4" />
                <line x1="252" y1="145" x2="272" y2="145" stroke={INK} strokeWidth="1.4" />
                {/* Bedside Table */}
                <rect x="334" y="114" width="54" height="44" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
                <line x1="334" y1="136" x2="388" y2="136" stroke={INK} strokeWidth="1.2" />

                <VDim x={50} y1={40} y2={158} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
                <HDim x1={74} x2={190} y={178} label={m.primaryWidth ? `W ${m.primaryWidth}` : ''} />
                <HDim x1={334} x2={388} y={178} label={m.sideDepth ? `D ${m.sideDepth}` : ''} />
            </>
        );
    }

    return (
        <>
            <ViewTag x={180} y={18} text="Front view" />
            <rect x="94" y="38" width="172" height="120" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <line x1="180" y1="38" x2="180" y2="158" stroke={INK} strokeWidth="1.3" />
            {isSliding ? (
                <>
                    <path d="M126 98 h24 m-6 -4 l6 4 l-6 4" fill="none" stroke={ACCENT} strokeWidth="1.3" />
                    <path d="M234 98 h-24 m6 -4 l-6 4 l6 4" fill="none" stroke={ACCENT} strokeWidth="1.3" />
                </>
            ) : (
                <>
                    <line x1="170" y1="88" x2="170" y2="108" stroke={INK} strokeWidth="1.7" />
                    <line x1="190" y1="88" x2="190" y2="108" stroke={INK} strokeWidth="1.7" />
                </>
            )}
            {isMirrored && (
                <g stroke={SOFT} strokeWidth="1" opacity="0.55">
                    <line x1="108" y1="62" x2="134" y2="46" />
                    <line x1="108" y1="78" x2="150" y2="50" />
                    <line x1="194" y1="62" x2="220" y2="46" />
                </g>
            )}

            <ViewTag x={366} y={18} text="Side depth" />
            <rect x="336" y="38" width="60" height="120" rx="3" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />

            <VDim x={68} y1={38} y2={158} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={94} x2={266} y={178} label={m.primaryWidth ? `Width ${m.primaryWidth}` : ''} />
            <HDim x1={336} x2={396} y={178} label={m.sideDepth ? `D ${m.sideDepth}` : ''} />
        </>
    );
}

/* ---------- Cabinets & Storage ---------- */

function CabinetBlueprint({ m, variant }) {
    const isTall = variant === 'cabinet-bookcase' || variant === 'cabinet-display';
    const isTv = variant === 'cabinet-tv';
    const isChest = variant === 'cabinet-chest';

    if (isTall) {
        return (
            <>
                <ViewTag x={180} y={18} text="Front view" />
                <rect x="122" y="38" width="116" height="120" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
                {[62, 86, 110, 134].map((y) => (
                    <line key={y} x1="122" y1={y} x2="238" y2={y} stroke={INK} strokeWidth="1.1" />
                ))}
                {variant === 'cabinet-display' && (
                    <>
                        <line x1="180" y1="38" x2="180" y2="158" stroke={INK} strokeWidth="1.3" />
                        <line x1="134" y1="58" x2="154" y2="44" stroke={SOFT} strokeWidth="1" opacity="0.55" />
                    </>
                )}

                <ViewTag x={360} y={18} text="Side depth" />
                <rect x="334" y="38" width="52" height="120" rx="3" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />

                <VDim x={94} y1={38} y2={158} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
                <HDim x1={122} x2={238} y={178} label={m.primaryWidth ? `W ${m.primaryWidth}` : ''} />
                <HDim x1={334} x2={386} y={178} label={m.sideDepth ? `D ${m.sideDepth}` : ''} />
            </>
        );
    }

    const boxY = isTv ? 92 : isChest ? 60 : 74;
    const boxX = isChest ? 114 : 66;
    const boxW = isChest ? 132 : 220;
    const boxH = 144 - boxY;

    return (
        <>
            <ViewTag x={boxX + boxW / 2} y={18} text="Front view" />
            <rect x={boxX} y={boxY} width={boxW} height={boxH} rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
            {isChest ? (
                [81, 102, 123].map((y) => (
                    <g key={y}>
                        <line x1={boxX} y1={y} x2={boxX + boxW} y2={y} stroke={INK} strokeWidth="1.2" />
                        <line x1={boxX + boxW / 2 - 12} y1={y - 10} x2={boxX + boxW / 2 + 12} y2={y - 10} stroke={INK} strokeWidth="1.6" />
                    </g>
                ))
            ) : isTv ? (
                <>
                    <line x1="136" y1={boxY} x2="136" y2="144" stroke={INK} strokeWidth="1.2" />
                    <line x1="216" y1={boxY} x2="216" y2="144" stroke={INK} strokeWidth="1.2" />
                    <line x1="136" y1="118" x2="216" y2="118" stroke={INK} strokeWidth="1.2" />
                </>
            ) : (
                <>
                    <line x1="139" y1={boxY} x2="139" y2="144" stroke={INK} strokeWidth="1.2" />
                    <line x1="213" y1={boxY} x2="213" y2="144" stroke={INK} strokeWidth="1.2" />
                </>
            )}
            <line x1={boxX + 14} y1="144" x2={boxX + 14} y2="156" stroke={INK} strokeWidth="2.6" />
            <line x1={boxX + boxW - 14} y1="144" x2={boxX + boxW - 14} y2="156" stroke={INK} strokeWidth="2.6" />

            <ViewTag x={364} y={18} text="Side depth" />
            <rect x="336" y={boxY} width="56" height={boxH} rx="3" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <line x1="344" y1="144" x2="344" y2="156" stroke={INK} strokeWidth="2.6" />
            <line x1="384" y1="144" x2="384" y2="156" stroke={INK} strokeWidth="2.6" />

            <VDim x={42} y1={boxY} y2={156} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={boxX} x2={boxX + boxW} y={178} label={m.primaryWidth ? `Width ${m.primaryWidth}` : ''} />
            <HDim x1={336} x2={392} y={178} label={m.sideDepth ? `D ${m.sideDepth}` : ''} />
        </>
    );
}

/* ---------- Outdoor & Generic ---------- */

function OutdoorEgg({ m }) {
    return (
        <>
            <ViewTag x={175} y={18} text="Front view" />
            <path d="M175 40 v16 M124 158 h102" stroke={INK} strokeWidth="2.4" />
            <ellipse cx="175" cy="96" rx="48" ry="46" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <ellipse cx="175" cy="110" rx="30" ry="20" fill={FILL} stroke={INK} strokeWidth="1.2" />

            <ViewTag x={360} y={18} text="Side view" />
            <path d="M332 158 h56 M334 158 c-8 -64 6 -118 38 -118" fill="none" stroke={INK} strokeWidth="2.2" />
            <ellipse cx="372" cy="96" rx="28" ry="44" fill={FILL} stroke={INK} strokeWidth="1.5" />

            <VDim x={98} y1={40} y2={158} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={127} x2={223} y={178} label={m.primaryWidth ? `W ${m.primaryWidth}` : ''} />
            <HDim x1={332} x2={400} y={178} label={m.sideDepth ? `D ${m.sideDepth}` : ''} />
        </>
    );
}

function GenericFurniture({ m }) {
    return (
        <>
            <ViewTag x={175} y={18} text="Front view" />
            <rect x="84" y="48" width="182" height="106" rx="6" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <ViewTag x={366} y={18} text="Side view" />
            <rect x="334" y="48" width="64" height="106" rx="6" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />

            <VDim x={58} y1={48} y2={154} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={84} x2={266} y={178} label={m.primaryWidth ? `${m.primaryWidthLabel} ${m.primaryWidth}` : ''} />
            <HDim x1={334} x2={398} y={178} label={m.sideDepth ? `D ${m.sideDepth}` : ''} />
        </>
    );
}

function renderShape(shape, metrics) {
    switch (shape) {
        case 'sofa-u-shape':
            return <SofaUShape m={metrics} />;
        case 'sofa-corner':
            return <SofaCorner m={metrics} />;
        case 'sofa-3-plus-2':
            return <Sofa3Plus2 m={metrics} />;
        case 'sofa-bed':
            return <SofaBed m={metrics} />;
        case 'sofa-recliner':
            return <SofaRecliner m={metrics} />;
        case 'sofa-armchair':
            return <SofaArmchair m={metrics} />;
        case 'sofa-standard':
            return <SofaStandard m={metrics} />;
        case 'bed-ottoman':
        case 'bed-wingback':
        case 'bed-divan':
        case 'bed-frame':
            return <BedBlueprint m={metrics} variant={shape} />;
        case 'bed-mattress':
            return <BedMattress m={metrics} />;
        case 'table-dining':
        case 'table-dining-set':
        case 'table-coffee':
        case 'table-console':
        case 'table-side':
        case 'outdoor-dining':
            return <TableBlueprint m={metrics} variant={shape === 'outdoor-dining' ? 'table-dining-set' : shape} />;
        case 'chair-dining':
        case 'chair-accent':
        case 'chair-bar-stool':
        case 'chair-office':
            return <ChairBlueprint m={metrics} variant={shape} />;
        case 'wardrobe-sliding':
        case 'wardrobe-mirrored':
        case 'wardrobe-hinged':
        case 'wardrobe-bedroom-set':
            return <WardrobeBlueprint m={metrics} variant={shape} />;
        case 'cabinet-sideboard':
        case 'cabinet-tv':
        case 'cabinet-chest':
        case 'cabinet-bookcase':
        case 'cabinet-display':
            return <CabinetBlueprint m={metrics} variant={shape} />;
        case 'outdoor-sofa':
            return <SofaCorner m={metrics} />;
        case 'outdoor-egg':
            return <OutdoorEgg m={metrics} />;
        default:
            return <GenericFurniture m={metrics} />;
    }
}

/**
 * Architectural dimension infographic rendered directly underneath the Dimensions summary
 * (and as a live preview inside the Admin Product Editor). Auto-fills whichever measurements
 * are present and leaves missing ones blank.
 */
export default function DimensionDiagram({
    category = '',
    subcategory = '',
    productName = '',
    length = '',
    width = '',
    depth = '',
    height = '',
    custom = '',
    legacyDimensions = [],
    alwaysShow = false,
}) {
    const shape = resolveFurnitureShape(category, subcategory, productName);
    const metrics = extractDiagramMetrics({ length, width, depth, height, custom, legacyDimensions, shape });

    if (!metrics.hasAny && !alwaysShow) return null;

    const label = SHAPE_LABELS[shape] || 'Dimension Guide';
    const extraSpecs = [
        metrics.reclinedDepth && ['Reclined depth', metrics.reclinedDepth],
        metrics.headrestUp && ['Headrest up', metrics.headrestUp],
        metrics.sleepingArea && ['Sleeping area', metrics.sleepingArea],
        metrics.seatHeight && ['Seat height', metrics.seatHeight],
        metrics.seatWidth && ['Seat width', metrics.seatWidth],
        metrics.seatDepth && ['Seat depth', metrics.seatDepth],
        metrics.armHeight && ['Arm height', metrics.armHeight],
        metrics.storageDepth && ['Storage depth', metrics.storageDepth],
    ].filter(Boolean);

    const spokenParts = [
        metrics.primaryWidth && `${metrics.primaryWidthLabel} ${metrics.primaryWidth}`,
        metrics.sideDepth && `${metrics.sideDepthLabel} ${metrics.sideDepth}`,
        metrics.primaryHeight && `${metrics.primaryHeightLabel} ${metrics.primaryHeight}`,
        ...extraSpecs.map(([k, v]) => `${k} ${v}`),
    ].filter(Boolean);

    return (
        <figure className="rounded-xl bg-white border border-stone-200/80 p-3 sm:p-4 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold uppercase tracking-wider text-bronze-deep">
                    Dimension Guide · {label}
                </span>
                <span className="text-stone-400">Approx.</span>
            </div>

            <svg
                viewBox="0 0 460 218"
                role="img"
                aria-label={`${label} dimension diagram${spokenParts.length ? `: ${spokenParts.join(', ')}` : ''}`}
                className="w-full h-auto max-h-60 select-none"
            >
                <DiagramDefs />
                {renderShape(shape, metrics)}
            </svg>

            {extraSpecs.length > 0 && (
                <dl className="flex flex-wrap gap-1.5 pt-1 border-t border-stone-100">
                    {extraSpecs.map(([k, v]) => (
                        <div
                            key={k}
                            className="px-2.5 py-1 rounded-lg bg-cream border border-stone-200/70 text-[11px] flex items-center gap-1.5"
                        >
                            <dt className="text-stone-500 font-medium">{k}:</dt>
                            <dd className="text-ink font-bold">{v}</dd>
                        </div>
                    ))}
                </dl>
            )}

            <figcaption className="text-[11px] text-stone-500 text-center">
                {metrics.hasAny
                    ? 'Illustration for proportion; measurements reflect the selected piece.'
                    : 'Enter any measurements above to populate the diagram.'}
            </figcaption>
        </figure>
    );
}
