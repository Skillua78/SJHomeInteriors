import { Pencil } from 'lucide-react';

/**
 * Small "Edit" shortcut shown to admins next to editable parts of the shop. It opens the
 * admin dashboard on the matching section (see AdminDashboard `initialView`).
 *
 * @param view { tab: 'settings' | 'reviews' | 'inventory', section?: string }
 */
export default function AdminEditButton({ onEdit, view, label = 'Edit', tone = 'light', className = '' }) {
    if (!onEdit) return null;
    const styles =
        tone === 'dark'
            ? 'bg-white/10 hover:bg-white/20 text-white border-white/30'
            : 'bg-amber-700 hover:bg-amber-800 text-white border-amber-800';
    return (
        <button
            type="button"
            onClick={(e) => {
                e.stopPropagation();
                onEdit(view);
            }}
            title={`Admin: ${label.toLowerCase()}`}
            className={`press inline-flex items-center gap-1 min-h-8 px-2.5 rounded-full border text-[11px] font-bold shadow-sm ${styles} ${className}`}
        >
            <Pencil className="w-3 h-3" aria-hidden="true" />
            {label}
        </button>
    );
}
