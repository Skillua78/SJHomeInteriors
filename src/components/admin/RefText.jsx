import { ExternalLink } from 'lucide-react';

const URL_PATTERN = /(https?:\/\/[^\s<>"']+)/gi;

/** Only plain http(s) links become clickable; anything else stays as text. */
function safeLink(raw) {
    const trimmed = raw.replace(/[),.;!?]+$/, '');
    try {
        const url = new URL(trimmed);
        return url.protocol === 'https:' || url.protocol === 'http:' ? { href: url.toString(), text: trimmed } : null;
    } catch {
        return null;
    }
}

/**
 * The admin reference with any web addresses turned into links that open in a new tab
 * (e.g. the supplier or source page a product was copied from).
 */
export default function RefText({ text, className = '' }) {
    if (!text) return null;
    const parts = String(text).split(URL_PATTERN);
    return (
        <span className={`whitespace-pre-line break-words ${className}`}>
            {parts.map((part, i) => {
                if (i % 2 === 0) return part;
                const link = safeLink(part);
                if (!link) return part;
                const rest = part.slice(link.text.length);
                return (
                    <span key={i}>
                        <a
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-0.5 font-semibold text-bronze-deep underline underline-offset-2 hover:text-ink break-all"
                        >
                            {link.text.replace(/^https?:\/\/(www\.)?/, '')}
                            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                        </a>
                        {rest}
                    </span>
                );
            })}
        </span>
    );
}
