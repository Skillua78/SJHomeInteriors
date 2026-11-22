import { Phone, Mail, MapPin } from 'lucide-react';
import AdminEditButton from './admin/AdminEditButton';

export default function AnnouncementBar({ onNavigate, siteSettings, ready = true, onAdminEdit }) {
    const phone = siteSettings?.phone || '07830 141250';
    const email = siteSettings?.email || 'info@sjhomeinteriors.co.uk';
    const text =
        siteSettings?.announcementText ||
        'Visit Our Maltby Showroom • Fast Local Delivery Across South Yorkshire';

    return (
        <div className="bg-ink text-stone-300 text-xs px-4 border-b border-white/10">
            <div className={`max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 ${ready ? '' : 'invisible'}`}>
                <p className="hidden sm:flex items-center gap-2 min-w-0 font-medium text-gold py-1">
                    <span className="truncate">{text}</span>
                    <AdminEditButton onEdit={onAdminEdit} view={{ tab: 'settings', section: 'homepage' }} tone="dark" />
                </p>
                <div className="flex items-center gap-1 sm:gap-3 shrink-0 w-full sm:w-auto justify-between sm:justify-end">
                    {phone && (
                        <a
                            href={`tel:${phone.replace(/\s+/g, '')}`}
                            className="min-h-11 sm:min-h-9 hover:text-white flex items-center gap-1.5 transition-colors"
                        >
                            <Phone className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                            <span>{phone}</span>
                        </a>
                    )}
                    {email && (
                        <a
                            href={`mailto:${email}`}
                            className="hidden md:flex min-h-9 hover:text-white items-center gap-1.5 transition-colors"
                        >
                            <Mail className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                            <span>{email}</span>
                        </a>
                    )}
                    <button
                        type="button"
                        onClick={() => onNavigate('contact')}
                        className="min-h-11 sm:min-h-9 hover:text-white flex items-center gap-1.5 transition-colors"
                    >
                        <MapPin className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                        <span>Maltby Showroom</span>
                    </button>
                </div>
            </div>
        </div>
    );
}