/** One row of selectable option chips (size, fabric, mattress, lift…). */
export default function OptionGroup({ label, options, value, onChange, deltas = {}, action }) {
    if (!options || options.length === 0) return null;

    // One choice is not a decision: show it as a plain detail (it is already selected and priced in).
    if (options.length === 1) {
        return (
            <p className="text-sm font-semibold text-stone-700">
                {label}: <span className="text-bronze-deep">{options[0]}</span>
            </p>
        );
    }

    const deltaText = (name) => {
        const d = Number(deltas[name]) || 0;
        if (d === 0) return '';
        const amount = Number.isInteger(Math.abs(d)) ? Math.abs(d).toFixed(0) : Math.abs(d).toFixed(2);
        return d > 0 ? ` (+£${amount})` : ` (−£${amount})`;
    };

    return (
        <fieldset>
            <div className="flex items-center justify-between gap-3 mb-2">
                <legend className="text-sm font-semibold text-stone-700">
                    {label}: <span className="text-bronze-deep">{value || 'please choose'}</span>
                </legend>
                {action}
            </div>
            <div className="flex flex-wrap gap-2">
                {options.map((name) => {
                    const selected = value === name;
                    return (
                        <button
                            key={name}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => onChange(name)}
                            className={`min-h-11 px-4 rounded-xl text-sm border transition ${
                                selected
                                    ? 'border-ink bg-ink text-white font-semibold'
                                    : 'border-stone-300 bg-white text-stone-700 hover:border-bronze'
                            }`}
                        >
                            {name}
                            {deltaText(name)}
                        </button>
                    );
                })}
            </div>
        </fieldset>
    );
}
