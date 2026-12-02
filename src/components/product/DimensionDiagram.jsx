import { SHAPE_LABELS, extractDiagramMetrics, resolveFurnitureShape } from './dimensionDiagramModel';

const INK = '#1D2A27';
const SOFT = '#625D57';
const FILL = '#FAF8F4';
const FILL_ALT = '#F2EFE8';
const ACCENT = '#C2683F';

/** Horizontal architectural dimension line with end ticks and label. */
function HDim({ x1, x2, y, label, position = 'bottom' }) {
    if (!label) return null;
    const mid = (x1 + x2) / 2;
    const textY = position === 'top' ? y - 6 : y + 13;
    return (
        <g aria-hidden="true">
            <line x1={x1} y1={y} x2={x2} y2={y} stroke={ACCENT} strokeWidth="1.2" />
            <line x1={x1} y1={y - 4} x2={x1} y2={y + 4} stroke={ACCENT} strokeWidth="1.2" />
            <line x1={x2} y1={y - 4} x2={x2} y2={y + 4} stroke={ACCENT} strokeWidth="1.2" />
            <text
                x={mid}
                y={textY}
                textAnchor="middle"
                fill={INK}
                fontSize="10"
                fontWeight="600"
                fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
            >
                {label}
            </text>
        </g>
    );
}

/** Vertical architectural dimension line with end ticks and rotated label. */
function VDim({ x, y1, y2, label, side = 'left' }) {
    if (!label) return null;
    const mid = (y1 + y2) / 2;
    const tx = side === 'left' ? x - 8 : x + 10;
    return (
        <g aria-hidden="true">
            <line x1={x} y1={y1} x2={x} y2={y2} stroke={ACCENT} strokeWidth="1.2" />
            <line x1={x - 4} y1={y1} x2={x + 4} y2={y1} stroke={ACCENT} strokeWidth="1.2" />
            <line x1={x - 4} y1={y2} x2={x + 4} y2={y2} stroke={ACCENT} strokeWidth="1.2" />
            <text
                x={tx}
                y={mid}
                textAnchor="middle"
                dominantBaseline="middle"
                transform={`rotate(-90 ${tx} ${mid})`}
                fill={INK}
                fontSize="10"
                fontWeight="600"
                fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
            >
                {label}
            </text>
        </g>
    );
}

/** Small badge caption above a sub-view (e.g. "Front", "Side", "3 Seater"). */
function ViewTag({ x, y, text }) {
    return (
        <text
            x={x}
            y={y}
            textAnchor="middle"
            fill={SOFT}
            fontSize="9"
            fontWeight="700"
            letterSpacing="0.08em"
            fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
        >
            {text.toUpperCase()}
        </text>
    );
}

/* ---------- Sofas ---------- */

function SofaStandard({ m }) {
    return (
        <>
            <ViewTag x={165} y={16} text="Front view" />
            {/* Backrest */}
            <rect x="64" y="42" width="202" height="58" rx="14" fill={FILL} stroke={INK} strokeWidth="1.5" />
            {/* Left & right rolled arms */}
            <rect x="52" y="64" width="24" height="66" rx="10" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <rect x="254" y="64" width="24" height="66" rx="10" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            {/* 3 seat cushions */}
            <rect x="76" y="88" width="59" height="24" rx="5" fill="#fff" stroke={INK} strokeWidth="1.4" />
            <rect x="135" y="88" width="60" height="24" rx="5" fill="#fff" stroke={INK} strokeWidth="1.4" />
            <rect x="195" y="88" width="59" height="24" rx="5" fill="#fff" stroke={INK} strokeWidth="1.4" />
            {/* Base & feet */}
            <rect x="76" y="112" width="178" height="18" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <rect x="60" y="130" width="12" height="8" rx="2" fill={INK} />
            <rect x="258" y="130" width="12" height="8" rx="2" fill={INK} />
            {/* Optional seat height callout */}
            {m.seatHeight && <VDim x={118} y1={88} y2={138} label={m.seatHeight} side="right" />}
            {m.seatWidth && <HDim x1={76} x2={254} y={78} label={m.seatWidth} position="top" />}

            {/* Side profile */}
            <ViewTag x={352} y={16} text="Side view" />
            <path
                d="M316 44 h20 a8 8 0 0 1 8 8 v38 h40 a6 6 0 0 1 6 6 v34 h-74 z"
                fill={FILL}
                stroke={INK}
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            <rect x="342" y="90" width="46" height="20" rx="4" fill="#fff" stroke={INK} strokeWidth="1.3" />
            <rect x="320" y="130" width="9" height="8" rx="2" fill={INK} />
            <rect x="377" y="130" width="9" height="8" rx="2" fill={INK} />

            <VDim x={34} y1={42} y2={138} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={52} x2={278} y={156} label={m.primaryWidth ? `${m.primaryWidthLabel} ${m.primaryWidth}` : ''} />
            <HDim x1={316} x2={390} y={156} label={m.sideDepth ? `${m.sideDepthLabel} ${m.sideDepth}` : ''} />
        </>
    );
}

function SofaUShape({ m }) {
    return (
        <>
            <ViewTag x={165} y={16} text="Front elevation" />
            {/* U-shape front elevation */}
            <rect x="52" y="48" width="226" height="46" rx="10" fill={FILL} stroke={INK} strokeWidth="1.5" />
            {/* Left & right chaise fronts */}
            <rect x="52" y="76" width="54" height="54" rx="6" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <rect x="224" y="76" width="54" height="54" rx="6" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            {/* Middle seat cushions */}
            <rect x="106" y="88" width="59" height="24" rx="4" fill="#fff" stroke={INK} strokeWidth="1.4" />
            <rect x="165" y="88" width="59" height="24" rx="4" fill="#fff" stroke={INK} strokeWidth="1.4" />
            <rect x="106" y="112" width="118" height="18" rx="3" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <rect x="58" y="130" width="10" height="7" rx="2" fill={INK} />
            <rect x="262" y="130" width="10" height="7" rx="2" fill={INK} />

            {/* Top-down U-shape plan */}
            <ViewTag x={352} y={16} text="Plan view" />
            <path
                d="M306 42 h92 v88 h-26 v-56 h-40 v56 h-26 z"
                fill={FILL}
                stroke={INK}
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            {m.sleepingArea && (
                <>
                    <rect
                        x="332"
                        y="74"
                        width="40"
                        height="48"
                        fill="none"
                        stroke={ACCENT}
                        strokeWidth="1.1"
                        strokeDasharray="3 3"
                    />
                    <text
                        x="352"
                        y="101"
                        textAnchor="middle"
                        fill={ACCENT}
                        fontSize="8"
                        fontWeight="700"
                        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                    >
                        Bed
                    </text>
                </>
            )}

            <VDim x={34} y1={48} y2={137} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={52} x2={278} y={156} label={m.primaryWidth ? `Width ${m.primaryWidth}` : ''} />
            <VDim x={408} y1={42} y2={130} label={m.sideDepth || ''} side="right" />
            {m.seatHeight && <HDim x1={106} x2={224} y={36} label={`Seat H ${m.seatHeight}`} position="top" />}
        </>
    );
}

function SofaCorner({ m }) {
    return (
        <>
            <ViewTag x={165} y={16} text="Front elevation" />
            <rect x="52" y="48" width="222" height="48" rx="10" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <rect x="52" y="74" width="64" height="56" rx="6" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <rect x="116" y="88" width="70" height="24" rx="4" fill="#fff" stroke={INK} strokeWidth="1.4" />
            <rect x="186" y="88" width="70" height="24" rx="4" fill="#fff" stroke={INK} strokeWidth="1.4" />
            <rect x="256" y="68" width="18" height="62" rx="7" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <rect x="116" y="112" width="140" height="18" rx="3" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <rect x="58" y="130" width="10" height="7" rx="2" fill={INK} />
            <rect x="258" y="130" width="10" height="7" rx="2" fill={INK} />

            <ViewTag x={352} y={16} text="L-Plan view" />
            <path
                d="M310 42 h84 v34 h-52 v54 h-32 z"
                fill={FILL}
                stroke={INK}
                strokeWidth="1.5"
                strokeLinejoin="round"
            />

            <VDim x={34} y1={48} y2={137} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={52} x2={274} y={156} label={m.primaryWidth ? `Width ${m.primaryWidth}` : ''} />
            <VDim x={404} y1={42} y2={130} label={m.sideDepth || ''} side="right" />
        </>
    );
}

function Sofa3Plus2({ m }) {
    return (
        <>
            {/* 3 Seater */}
            <ViewTag x={135} y={16} text="3 Seater" />
            <rect x="56" y="44" width="158" height="52" rx="11" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <rect x="46" y="66" width="18" height="62" rx="8" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <rect x="206" y="66" width="18" height="62" rx="8" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <rect x="64" y="88" width="47" height="22" rx="4" fill="#fff" stroke={INK} strokeWidth="1.3" />
            <rect x="111" y="88" width="48" height="22" rx="4" fill="#fff" stroke={INK} strokeWidth="1.3" />
            <rect x="159" y="88" width="47" height="22" rx="4" fill="#fff" stroke={INK} strokeWidth="1.3" />
            <rect x="64" y="110" width="142" height="18" rx="3" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <rect x="52" y="128" width="9" height="7" rx="2" fill={INK} />
            <rect x="209" y="128" width="9" height="7" rx="2" fill={INK} />

            {/* 2 Seater */}
            <ViewTag x={324} y={16} text="2 Seater" />
            <rect x="266" y="44" width="116" height="52" rx="11" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <rect x="256" y="66" width="18" height="62" rx="8" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <rect x="374" y="66" width="18" height="62" rx="8" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <rect x="274" y="88" width="50" height="22" rx="4" fill="#fff" stroke={INK} strokeWidth="1.3" />
            <rect x="324" y="88" width="50" height="22" rx="4" fill="#fff" stroke={INK} strokeWidth="1.3" />
            <rect x="274" y="110" width="100" height="18" rx="3" fill={FILL} stroke={INK} strokeWidth="1.4" />
            <rect x="262" y="128" width="9" height="7" rx="2" fill={INK} />
            <rect x="377" y="128" width="9" height="7" rx="2" fill={INK} />

            <VDim x={30} y1={44} y2={135} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={46} x2={224} y={156} label={m.threeSeater || (m.primaryWidth ? `W ${m.primaryWidth}` : '')} />
            <HDim x1={256} x2={392} y={156} label={m.twoSeater || (m.sideDepth ? `D ${m.sideDepth}` : '')} />
        </>
    );
}

function SofaBed({ m }) {
    return (
        <>
            <ViewTag x={165} y={16} text="Sofa & pull-out sleeper" />
            <rect x="64" y="38" width="202" height="44" rx="10" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <rect x="52" y="58" width="22" height="54" rx="8" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <rect x="256" y="58" width="22" height="54" rx="8" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <rect x="74" y="76" width="91" height="20" rx="4" fill="#fff" stroke={INK} strokeWidth="1.3" />
            <rect x="165" y="76" width="91" height="20" rx="4" fill="#fff" stroke={INK} strokeWidth="1.3" />
            <rect x="74" y="96" width="182" height="16" rx="3" fill={FILL} stroke={INK} strokeWidth="1.4" />
            {/* Pull-out bed dotted outline */}
            <rect
                x="74"
                y="112"
                width="182"
                height="28"
                rx="4"
                fill={FILL}
                fillOpacity="0.65"
                stroke={ACCENT}
                strokeWidth="1.3"
                strokeDasharray="4 3"
            />
            <text
                x="165"
                y="130"
                textAnchor="middle"
                fill={ACCENT}
                fontSize="9.5"
                fontWeight="700"
                fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
            >
                {m.sleepingArea ? `Sleeping area: ${m.sleepingArea}` : 'Pull-out sleeping area'}
            </text>

            <ViewTag x={352} y={16} text="Side view" />
            <path
                d="M316 40 h20 a6 6 0 0 1 6 6 v36 h44 a5 5 0 0 1 5 5 v25 h-75 z"
                fill={FILL}
                stroke={INK}
                strokeWidth="1.5"
            />
            <rect x="320" y="112" width="9" height="7" rx="2" fill={INK} />
            <rect x="378" y="112" width="9" height="7" rx="2" fill={INK} />

            <VDim x={34} y1={38} y2={112} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={52} x2={278} y={158} label={m.primaryWidth ? `Width ${m.primaryWidth}` : ''} />
            <HDim x1={316} x2={391} y={158} label={m.sideDepth ? `Depth ${m.sideDepth}` : ''} />
        </>
    );
}

function SofaRecliner({ m }) {
    return (
        <>
            <ViewTag x={165} y={16} text="Front view" />
            {/* High padded headrest backs */}
            <rect x="64" y="36" width="96" height="58" rx="12" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <rect x="164" y="36" width="96" height="58" rx="12" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <line x1="68" y1="64" x2="156" y2="64" stroke={SOFT} strokeWidth="1" strokeDasharray="3 2" />
            <line x1="168" y1="64" x2="256" y2="64" stroke={SOFT} strokeWidth="1" strokeDasharray="3 2" />
            {/* Arms */}
            <rect x="48" y="68" width="24" height="62" rx="10" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <rect x="252" y="68" width="24" height="62" rx="10" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            {/* Seats & footrest seam */}
            <rect x="72" y="88" width="90" height="24" rx="5" fill="#fff" stroke={INK} strokeWidth="1.4" />
            <rect x="162" y="88" width="90" height="24" rx="5" fill="#fff" stroke={INK} strokeWidth="1.4" />
            <rect x="72" y="112" width="180" height="18" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />

            {/* Side recliner profile with dashed footrest */}
            <ViewTag x={352} y={16} text="Recline profile" />
            <path
                d="M314 38 h18 l8 50 h36 v42 h-62 z"
                fill={FILL}
                stroke={INK}
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            <path
                d="M376 94 l22 14 v14 h-22"
                fill="none"
                stroke={ACCENT}
                strokeWidth="1.3"
                strokeDasharray="3 3"
            />

            <VDim x={32} y1={36} y2={130} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={48} x2={276} y={154} label={m.primaryWidth ? `Width ${m.primaryWidth}` : ''} />
            <HDim x1={314} x2={376} y={154} label={m.sideDepth ? `D ${m.sideDepth}` : ''} />
        </>
    );
}

function SofaArmchair({ m }) {
    return (
        <>
            <ViewTag x={150} y={16} text="Front view" />
            <rect x="102" y="40" width="96" height="58" rx="14" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <rect x="86" y="64" width="22" height="64" rx="9" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <rect x="192" y="64" width="22" height="64" rx="9" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <rect x="108" y="88" width="84" height="24" rx="5" fill="#fff" stroke={INK} strokeWidth="1.4" />
            <rect x="108" y="112" width="84" height="16" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <rect x="94" y="128" width="10" height="10" rx="2" fill={INK} />
            <rect x="196" y="128" width="10" height="10" rx="2" fill={INK} />

            <ViewTag x={330} y={16} text="Side view" />
            <path
                d="M292 42 h20 a8 8 0 0 1 8 8 v38 h40 a6 6 0 0 1 6 6 v34 h-74 z"
                fill={FILL}
                stroke={INK}
                strokeWidth="1.5"
            />
            <rect x="296" y="128" width="9" height="10" rx="2" fill={INK} />
            <rect x="352" y="128" width="9" height="10" rx="2" fill={INK} />

            <VDim x={62} y1={40} y2={138} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={86} x2={214} y={156} label={m.primaryWidth ? `W ${m.primaryWidth}` : ''} />
            <HDim x1={292} x2={366} y={156} label={m.sideDepth ? `D ${m.sideDepth}` : ''} />
        </>
    );
}

/* ---------- Beds & Mattresses ---------- */

function BedBlueprint({ m, variant }) {
    const isOttoman = variant === 'bed-ottoman';
    const isWingback = variant === 'bed-wingback';
    const isDivan = variant === 'bed-divan';

    return (
        <>
            <ViewTag x={132} y={16} text="Headboard & width" />
            {/* Headboard */}
            {isWingback ? (
                <path
                    d="M62 34 h140 v96 h-140 z M54 38 h12 v92 h-12 z M198 38 h12 v92 h-12 z"
                    fill={FILL}
                    stroke={INK}
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                />
            ) : (
                <rect x="64" y="36" width="136" height="94" rx="6" fill={FILL} stroke={INK} strokeWidth="1.5" />
            )}
            {/* Subtle vertical tufting lines */}
            <line x1="98" y1="42" x2="98" y2="88" stroke={SOFT} strokeWidth="0.9" strokeOpacity="0.55" />
            <line x1="132" y1="42" x2="132" y2="88" stroke={SOFT} strokeWidth="0.9" strokeOpacity="0.55" />
            <line x1="166" y1="42" x2="166" y2="88" stroke={SOFT} strokeWidth="0.9" strokeOpacity="0.55" />
            {/* Mattress & base front */}
            <rect x="64" y="88" width="136" height="18" rx="4" fill="#fff" stroke={INK} strokeWidth="1.4" />
            <rect x="64" y="106" width="136" height="24" rx="2" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            {isDivan && (
                <>
                    <rect x="74" y="111" width="52" height="14" rx="2" fill="#fff" stroke={INK} strokeWidth="1" />
                    <rect x="138" y="111" width="52" height="14" rx="2" fill="#fff" stroke={INK} strokeWidth="1" />
                </>
            )}
            <rect x="70" y="130" width="10" height="7" rx="1.5" fill={INK} />
            <rect x="184" y="130" width="10" height="7" rx="1.5" fill={INK} />

            {/* Side profile showing length */}
            <ViewTag x={320} y={16} text={isOttoman ? 'Side & ottoman lift' : 'Side length'} />
            <rect x="248" y="36" width="14" height="94" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <rect x="262" y="104" width="130" height="26" rx="2" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <rect x="262" y="88" width="130" height="16" rx="3" fill="#fff" stroke={INK} strokeWidth="1.4" />
            {isOttoman && (
                <>
                    {/* Lifted mattress dashed angle */}
                    <path
                        d="M264 88 l122 -30 l4 12 l-122 30 z"
                        fill="none"
                        stroke={ACCENT}
                        strokeWidth="1.2"
                        strokeDasharray="4 3"
                    />
                    <text
                        x="327"
                        y="120"
                        textAnchor="middle"
                        fill={ACCENT}
                        fontSize="8.5"
                        fontWeight="700"
                        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                    >
                        {m.storageDepth ? `Storage ${m.storageDepth}` : 'Underbed storage'}
                    </text>
                </>
            )}
            {isDivan && (
                <>
                    <rect x="276" y="110" width="46" height="14" rx="2" fill="#fff" stroke={INK} strokeWidth="1" />
                    <rect x="332" y="110" width="46" height="14" rx="2" fill="#fff" stroke={INK} strokeWidth="1" />
                </>
            )}
            <rect x="252" y="130" width="9" height="7" rx="1.5" fill={INK} />
            <rect x="380" y="130" width="9" height="7" rx="1.5" fill={INK} />

            <VDim x={34} y1={36} y2={137} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={64} x2={200} y={156} label={m.primaryWidth ? `Width ${m.primaryWidth}` : ''} />
            <HDim x1={248} x2={392} y={156} label={m.sideDepth ? `Length ${m.sideDepth}` : ''} />
        </>
    );
}

function BedMattress({ m }) {
    return (
        <>
            <ViewTag x={210} y={18} text="Mattress profile" />
            {/* Isometric mattress */}
            <polygon points="78,94 210,50 342,94 210,138" fill={FILL} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
            <polygon points="78,94 210,138 210,158 78,114" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
            <polygon points="342,94 210,138 210,158 342,114" fill="#fff" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
            {/* Quilted pattern lines */}
            <line x1="125" y1="78" x2="255" y2="122" stroke={SOFT} strokeWidth="0.9" strokeDasharray="3 3" />
            <line x1="168" y1="64" x2="298" y2="108" stroke={SOFT} strokeWidth="0.9" strokeDasharray="3 3" />

            <VDim x={364} y1={94} y2={114} label={m.primaryHeight ? `D ${m.primaryHeight}` : ''} side="right" />
            <HDim x1={78} x2={210} y={172} label={m.primaryWidth ? `W ${m.primaryWidth}` : ''} />
            <HDim x1={210} x2={342} y={172} label={m.sideDepth ? `L ${m.sideDepth}` : ''} />
        </>
    );
}

/* ---------- Tables ---------- */

function TableBlueprint({ m, variant }) {
    const isCoffee = variant === 'table-coffee';
    const isConsole = variant === 'table-console';
    const isSide = variant === 'table-side';
    const isSet = variant === 'table-dining-set';

    const topY = isCoffee ? 86 : 56;
    const frontX = isSide ? 110 : 58;
    const frontW = isSide ? 110 : 210;
    const sideW = isConsole ? 46 : 74;

    return (
        <>
            <ViewTag x={frontX + frontW / 2} y={16} text="Front view" />
            {/* Subtle dining chair backs behind table for Dining Sets */}
            {isSet && (
                <g stroke={SOFT} strokeWidth="1.1" fill={FILL} opacity="0.85">
                    <rect x="86" y="34" width="32" height="22" rx="4" />
                    <rect x="148" y="34" width="32" height="22" rx="4" />
                    <rect x="210" y="34" width="32" height="22" rx="4" />
                </g>
            )}
            {/* Tabletop */}
            <rect x={frontX} y={topY} width={frontW} height="13" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
            {/* Legs */}
            <rect x={frontX + 14} y={topY + 13} width="10" height={136 - (topY + 13)} fill={FILL_ALT} stroke={INK} strokeWidth="1.4" />
            <rect x={frontX + frontW - 24} y={topY + 13} width="10" height={136 - (topY + 13)} fill={FILL_ALT} stroke={INK} strokeWidth="1.4" />
            {isCoffee && (
                <line x1={frontX + 24} y1="122" x2={frontX + frontW - 24} y2="122" stroke={INK} strokeWidth="1.3" />
            )}

            {/* Side elevation */}
            <ViewTag x={312 + sideW / 2} y={16} text="Side view" />
            <rect x="312" y={topY} width={sideW} height="13" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <rect x="320" y={topY + 13} width="9" height={136 - (topY + 13)} fill={FILL_ALT} stroke={INK} strokeWidth="1.4" />
            <rect x={312 + sideW - 17} y={topY + 13} width="9" height={136 - (topY + 13)} fill={FILL_ALT} stroke={INK} strokeWidth="1.4" />

            <VDim x={34} y1={topY} y2={136} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={frontX} x2={frontX + frontW} y={156} label={m.primaryWidth ? `${m.primaryWidthLabel} ${m.primaryWidth}` : ''} />
            <HDim x1={312} x2={312 + sideW} y={156} label={m.sideDepth ? `W ${m.sideDepth}` : ''} />
        </>
    );
}

/* ---------- Chairs ---------- */

function ChairBlueprint({ m, variant }) {
    const isStool = variant === 'chair-bar-stool';
    const isOffice = variant === 'chair-office';
    const isAccent = variant === 'chair-accent';

    return (
        <>
            <ViewTag x={145} y={16} text="Front view" />
            {isOffice ? (
                <>
                    <rect x="112" y="34" width="66" height="54" rx="12" fill={FILL} stroke={INK} strokeWidth="1.5" />
                    <rect x="106" y="88" width="78" height="14" rx="5" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
                    <line x1="145" y1="102" x2="145" y2="128" stroke={INK} strokeWidth="3" />
                    <line x1="112" y1="136" x2="178" y2="136" stroke={INK} strokeWidth="2" />
                    <line x1="145" y1="126" x2="112" y2="136" stroke={INK} strokeWidth="1.8" />
                    <line x1="145" y1="126" x2="178" y2="136" stroke={INK} strokeWidth="1.8" />
                </>
            ) : isAccent ? (
                <>
                    <path d="M98 46 a47 40 0 0 1 94 0 v44 h-94 z" fill={FILL} stroke={INK} strokeWidth="1.5" />
                    <rect x="102" y="88" width="86" height="18" rx="6" fill="#fff" stroke={INK} strokeWidth="1.4" />
                    <line x1="112" y1="106" x2="104" y2="138" stroke={INK} strokeWidth="2" />
                    <line x1="178" y1="106" x2="186" y2="138" stroke={INK} strokeWidth="2" />
                </>
            ) : (
                <>
                    <rect x="112" y={isStool ? 42 : 34} width="66" height={isStool ? 34 : 52} rx="8" fill={FILL} stroke={INK} strokeWidth="1.5" />
                    <rect x="106" y={isStool ? 76 : 86} width="78" height="14" rx="4" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
                    <line x1="116" y1={isStool ? 90 : 100} x2="112" y2="138" stroke={INK} strokeWidth="2" />
                    <line x1="174" y1={isStool ? 90 : 100} x2="178" y2="138" stroke={INK} strokeWidth="2" />
                    {isStool && <line x1="114" y1="118" x2="176" y2="118" stroke={INK} strokeWidth="1.5" />}
                </>
            )}

            {/* Side elevation */}
            <ViewTag x={320} y={16} text="Side view" />
            <path
                d={
                    isStool
                        ? 'M292 42 h12 l4 34 h44 v12 h-56 z'
                        : 'M290 34 h12 l6 52 h48 v14 h-62 z'
                }
                fill={FILL}
                stroke={INK}
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            <line x1="300" y1={isStool ? 88 : 100} x2="294" y2="138" stroke={INK} strokeWidth="2" />
            <line x1="348" y1={isStool ? 88 : 100} x2="354" y2="138" stroke={INK} strokeWidth="2" />
            {isStool && <line x1="296" y1="118" x2="351" y2="118" stroke={INK} strokeWidth="1.5" />}

            <VDim x={74} y1={34} y2={138} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            {m.seatHeight && <VDim x={368} y1={isStool ? 76 : 86} y2={138} label={`Seat ${m.seatHeight}`} side="right" />}
            <HDim x1={104} x2={186} y={156} label={m.primaryWidth ? `W ${m.primaryWidth}` : ''} />
            <HDim x1={290} x2={356} y={156} label={m.sideDepth ? `D ${m.sideDepth}` : ''} />
        </>
    );
}

/* ---------- Wardrobes ---------- */

function WardrobeBlueprint({ m, variant }) {
    const isSliding = variant === 'wardrobe-sliding';
    const isMirrored = variant === 'wardrobe-mirrored';
    const isSet = variant === 'wardrobe-bedroom-set';

    if (isSet) {
        return (
            <>
                <ViewTag x={210} y={16} text="Bedroom set overview" />
                {/* Wardrobe */}
                <rect x="64" y="34" width="104" height="106" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
                <line x1="116" y1="34" x2="116" y2="140" stroke={INK} strokeWidth="1.3" />
                <line x1="108" y1="80" x2="108" y2="96" stroke={INK} strokeWidth="1.5" />
                <line x1="124" y1="80" x2="124" y2="96" stroke={INK} strokeWidth="1.5" />
                {/* Chest */}
                <rect x="190" y="74" width="84" height="66" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
                <line x1="190" y1="96" x2="274" y2="96" stroke={INK} strokeWidth="1.2" />
                <line x1="190" y1="118" x2="274" y2="118" stroke={INK} strokeWidth="1.2" />
                {/* Bedside */}
                <rect x="296" y="102" width="48" height="38" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
                <line x1="296" y1="121" x2="344" y2="121" stroke={INK} strokeWidth="1.2" />

                <VDim x={44} y1={34} y2={140} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
                <HDim x1={64} x2={168} y={156} label={m.primaryWidth ? `W ${m.primaryWidth}` : ''} />
                <HDim x1={296} x2={344} y={156} label={m.sideDepth ? `D ${m.sideDepth}` : ''} />
            </>
        );
    }

    return (
        <>
            <ViewTag x={165} y={16} text="Front view" />
            <rect x="86" y="32" width="158" height="108" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <line x1="165" y1="32" x2="165" y2="140" stroke={INK} strokeWidth="1.3" />
            {isSliding ? (
                <>
                    <path d="M116 86 h22 m-6 -4 l6 4 l-6 4" fill="none" stroke={ACCENT} strokeWidth="1.2" />
                    <path d="M214 86 h-22 m6 -4 l-6 4 l6 4" fill="none" stroke={ACCENT} strokeWidth="1.2" />
                </>
            ) : (
                <>
                    <line x1="156" y1="78" x2="156" y2="96" stroke={INK} strokeWidth="1.6" />
                    <line x1="174" y1="78" x2="174" y2="96" stroke={INK} strokeWidth="1.6" />
                </>
            )}
            {isMirrored && (
                <g stroke={SOFT} strokeWidth="1" opacity="0.55">
                    <line x1="98" y1="54" x2="122" y2="38" />
                    <line x1="98" y1="68" x2="136" y2="42" />
                    <line x1="178" y1="54" x2="202" y2="38" />
                </g>
            )}

            <ViewTag x={342} y={16} text="Side depth" />
            <rect x="314" y="32" width="56" height="108" rx="3" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />

            <VDim x={64} y1={32} y2={140} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={86} x2={244} y={156} label={m.primaryWidth ? `Width ${m.primaryWidth}` : ''} />
            <HDim x1={314} x2={370} y={156} label={m.sideDepth ? `D ${m.sideDepth}` : ''} />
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
                <ViewTag x={165} y={16} text="Front view" />
                <rect x="112" y="32" width="106" height="108" rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
                {[54, 76, 98, 120].map((y) => (
                    <line key={y} x1="112" y1={y} x2="218" y2={y} stroke={INK} strokeWidth="1.1" />
                ))}
                {variant === 'cabinet-display' && (
                    <>
                        <line x1="165" y1="32" x2="165" y2="140" stroke={INK} strokeWidth="1.3" />
                        <line x1="124" y1="50" x2="142" y2="38" stroke={SOFT} strokeWidth="1" opacity="0.55" />
                    </>
                )}

                <ViewTag x={336} y={16} text="Side depth" />
                <rect x="312" y="32" width="48" height="108" rx="3" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />

                <VDim x={88} y1={32} y2={140} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
                <HDim x1={112} x2={218} y={156} label={m.primaryWidth ? `W ${m.primaryWidth}` : ''} />
                <HDim x1={312} x2={360} y={156} label={m.sideDepth ? `D ${m.sideDepth}` : ''} />
            </>
        );
    }

    const boxY = isTv ? 80 : isChest ? 52 : 64;
    const boxX = isChest ? 104 : 60;
    const boxW = isChest ? 122 : 206;
    const boxH = 128 - boxY;

    return (
        <>
            <ViewTag x={boxX + boxW / 2} y={16} text="Front view" />
            <rect x={boxX} y={boxY} width={boxW} height={boxH} rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
            {isChest ? (
                [71, 90, 109].map((y) => (
                    <g key={y}>
                        <line x1={boxX} y1={y} x2={boxX + boxW} y2={y} stroke={INK} strokeWidth="1.2" />
                        <line x1={boxX + boxW / 2 - 10} y1={y - 9} x2={boxX + boxW / 2 + 10} y2={y - 9} stroke={INK} strokeWidth="1.5" />
                    </g>
                ))
            ) : isTv ? (
                <>
                    <line x1="124" y1={boxY} x2="124" y2="128" stroke={INK} strokeWidth="1.2" />
                    <line x1="202" y1={boxY} x2="202" y2="128" stroke={INK} strokeWidth="1.2" />
                    <line x1="124" y1="104" x2="202" y2="104" stroke={INK} strokeWidth="1.2" />
                </>
            ) : (
                <>
                    <line x1="129" y1={boxY} x2="129" y2="128" stroke={INK} strokeWidth="1.2" />
                    <line x1="197" y1={boxY} x2="197" y2="128" stroke={INK} strokeWidth="1.2" />
                </>
            )}
            <line x1={boxX + 12} y1="128" x2={boxX + 12} y2="138" stroke={INK} strokeWidth="2.5" />
            <line x1={boxX + boxW - 12} y1="128" x2={boxX + boxW - 12} y2="138" stroke={INK} strokeWidth="2.5" />

            <ViewTag x={340} y={16} text="Side depth" />
            <rect x="314" y={boxY} width="52" height={boxH} rx="3" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />
            <line x1="322" y1="128" x2="322" y2="138" stroke={INK} strokeWidth="2.5" />
            <line x1="358" y1="128" x2="358" y2="138" stroke={INK} strokeWidth="2.5" />

            <VDim x={38} y1={boxY} y2={138} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={boxX} x2={boxX + boxW} y={156} label={m.primaryWidth ? `Width ${m.primaryWidth}` : ''} />
            <HDim x1={314} x2={366} y={156} label={m.sideDepth ? `D ${m.sideDepth}` : ''} />
        </>
    );
}

/* ---------- Outdoor & Generic ---------- */

function OutdoorEgg({ m }) {
    return (
        <>
            <ViewTag x={165} y={16} text="Front view" />
            {/* C-frame stand */}
            <path d="M165 34 v14 M118 138 h94" stroke={INK} strokeWidth="2.2" />
            <ellipse cx="165" cy="84" rx="44" ry="42" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <ellipse cx="165" cy="96" rx="28" ry="18" fill="#fff" stroke={INK} strokeWidth="1.2" />

            <ViewTag x={336} y={16} text="Side view" />
            <path d="M312 138 h52 M314 138 c-8 -58 6 -104 34 -104" fill="none" stroke={INK} strokeWidth="2" />
            <ellipse cx="348" cy="84" rx="26" ry="40" fill={FILL} stroke={INK} strokeWidth="1.5" />

            <VDim x={94} y1={34} y2={138} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={121} x2={209} y={156} label={m.primaryWidth ? `W ${m.primaryWidth}` : ''} />
            <HDim x1={312} x2={374} y={156} label={m.sideDepth ? `D ${m.sideDepth}` : ''} />
        </>
    );
}

function GenericFurniture({ m }) {
    return (
        <>
            <ViewTag x={165} y={16} text="Front view" />
            <rect x="78" y="42" width="174" height="94" rx="6" fill={FILL} stroke={INK} strokeWidth="1.5" />
            <ViewTag x={344} y={16} text="Side view" />
            <rect x="314" y="42" width="60" height="94" rx="6" fill={FILL_ALT} stroke={INK} strokeWidth="1.5" />

            <VDim x={54} y1={42} y2={136} label={m.primaryHeight ? `H ${m.primaryHeight}` : ''} />
            <HDim x1={78} x2={252} y={156} label={m.primaryWidth ? `${m.primaryWidthLabel} ${m.primaryWidth}` : ''} />
            <HDim x1={314} x2={374} y={156} label={m.sideDepth ? `D ${m.sideDepth}` : ''} />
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
 * and auto-populated with whatever measurements are available for the product.
 */
export default function DimensionDiagram({
    category = '',
    subcategory = '',
    productName = '',
    length = '',
    width = '',
    depth = '',
    custom = '',
    legacyDimensions = [],
}) {
    const shape = resolveFurnitureShape(category, subcategory, productName);
    const metrics = extractDiagramMetrics({ length, width, depth, custom, legacyDimensions, shape });

    if (!metrics.hasAny) return null;

    const label = SHAPE_LABELS[shape] || 'Dimension Guide';
    const spokenParts = [
        metrics.primaryWidth && `${metrics.primaryWidthLabel} ${metrics.primaryWidth}`,
        metrics.sideDepth && `${metrics.sideDepthLabel} ${metrics.sideDepth}`,
        metrics.primaryHeight && `${metrics.primaryHeightLabel} ${metrics.primaryHeight}`,
        metrics.seatHeight && `Seat height ${metrics.seatHeight}`,
    ].filter(Boolean);

    return (
        <figure className="rounded-xl bg-white border border-stone-200/80 p-3 sm:p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold uppercase tracking-wider text-bronze-deep">
                    Dimension Guide · {label}
                </span>
                <span className="text-stone-400">Approx.</span>
            </div>

            <svg
                viewBox="0 0 420 182"
                role="img"
                aria-label={`${label} dimension diagram: ${spokenParts.join(', ')}`}
                className="w-full h-auto max-h-52 select-none"
            >
                {renderShape(shape, metrics)}
            </svg>

            <figcaption className="text-[11px] text-stone-500 text-center">
                Illustration for proportion; measurements reflect the selected piece.
            </figcaption>
        </figure>
    );
}
