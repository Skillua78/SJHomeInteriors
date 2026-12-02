import { useState } from 'react';
import {
    MapPin,
    Phone,
    Mail,
    Clock,
    Send,
    CheckCircle2,
    MessageCircle,
    Navigation,
    ExternalLink,
} from 'lucide-react';
import { siFacebook } from 'simple-icons';
import { formatWhatsAppHref } from './Footer';
import { validateSafeHttpsUrl } from '../utils/security';
import { api } from '../utils/api';

export default function ContactPage({ siteSettings }) {
    const [submitted, setSubmitted] = useState(false);
    const [sending, setSending] = useState(false);
    const [sendError, setSendError] = useState('');
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        subject: '',
        message: '',
    });

    const phone = siteSettings?.phone || '07830 141250';
    const email = siteSettings?.email || 'info@sjhomeinteriors.co.uk';
    const address = siteSettings?.address || '62 High Street, Maltby, Rotherham, S66 8JE';
    const openingHours =
        siteSettings?.openingHours || 'Mon–Sat: 10:00 AM – 5:00 PM | Sun: 11:00 AM – 4:00 PM';
    const facebookUrl = validateSafeHttpsUrl(siteSettings?.facebookUrl);
    const whatsappHref = formatWhatsAppHref(siteSettings?.whatsappNumber);
    const mapsHref =
        validateSafeHttpsUrl(siteSettings?.mapsUrl) ||
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `S&J Home Interiors, ${address}`
        )}`;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (sending) return;
        setSending(true);
        setSendError('');
        try {
            await api.sendMessage({ kind: 'contact', ...formData });
            setSubmitted(true);
            setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
        } catch (err) {
            setSendError(
                `${err.message} You can also call us on ${phone} or email ${email}.`
            );
        } finally {
            setSending(false);
        }
    };

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
            <div className="text-center max-w-2xl mx-auto mb-12">
                <span className="text-xs font-bold uppercase tracking-widest text-bronze-deep">
                    Visit or message us
                </span>
                <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-ink mt-1">
                    Maltby Showroom & Customer Care
                </h1>
                <p className="text-sm sm:text-base text-stone-600 mt-3 leading-relaxed">
                    Experience our fabric swatches, sofa comfort, and dining sets in person at our Maltby
                    showroom or reach out directly to our team below.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                {/* Left Column: Direct Contact Channels + Showroom Preview */}
                <div className="lg:col-span-5 flex">
                    <div className="w-full bg-white p-6 sm:p-8 rounded-3xl border border-stone-200 shadow-xs flex flex-col justify-between gap-6">
                        <div className="space-y-6">
                            <h2 className="font-serif text-2xl font-semibold text-ink">
                                Showroom Details
                            </h2>

                            <div className="space-y-4 text-sm">
                                <div className="flex items-start gap-3.5">
                                    <div className="p-3 rounded-2xl bg-cream border border-stone-200 text-bronze-deep shrink-0">
                                        <MapPin className="w-5 h-5" />
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="font-bold text-ink text-sm">Showroom Address</h3>
                                        <p className="text-stone-600 mt-0.5 text-xs sm:text-sm">{address}</p>
                                    </div>
                                </div>

                                {phone && (
                                    <div className="flex items-start gap-3.5">
                                        <div className="p-3 rounded-2xl bg-cream border border-stone-200 text-bronze-deep shrink-0">
                                            <Phone className="w-5 h-5" />
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="font-bold text-ink text-sm">Telephone</h3>
                                            <a
                                                href={`tel:${phone.replace(/\s+/g, '')}`}
                                                className="text-bronze-deep font-semibold hover:underline block mt-0.5 text-sm"
                                            >
                                                {phone}
                                            </a>
                                        </div>
                                    </div>
                                )}

                                {email && (
                                    <div className="flex items-start gap-3.5">
                                        <div className="p-3 rounded-2xl bg-cream border border-stone-200 text-bronze-deep shrink-0">
                                            <Mail className="w-5 h-5" />
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="font-bold text-ink text-sm">Email Enquiries</h3>
                                            <a
                                                href={`mailto:${email}`}
                                                className="text-bronze-deep font-semibold hover:underline block mt-0.5 text-sm break-all"
                                            >
                                                {email}
                                            </a>
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-start gap-3.5">
                                    <div className="p-3 rounded-2xl bg-cream border border-stone-200 text-bronze-deep shrink-0">
                                        <Clock className="w-5 h-5" />
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="font-bold text-ink text-sm">Opening Hours</h3>
                                        <p className="text-stone-600 mt-0.5 text-xs sm:text-sm whitespace-pre-line">
                                            {openingHours}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4 pt-5 border-t border-stone-200">
                            <div className="rounded-2xl overflow-hidden border border-stone-200 bg-cream">
                                <div className="relative aspect-[16/9] overflow-hidden bg-stone-200">
                                    <img
                                        src="/showroom/20261114_145143.jpg"
                                        alt="S&J Home Interiors showroom exterior on High Street, Maltby"
                                        loading="lazy"
                                        decoding="async"
                                        className="w-full h-full object-cover object-[center_32%]"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-transparent to-transparent" />
                                    <span className="absolute bottom-2.5 left-3 text-xs font-semibold text-white">
                                        High Street, Maltby · Free local parking nearby
                                    </span>
                                </div>
                                <a
                                    href={mapsHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="min-h-11 px-4 py-2.5 flex items-center justify-between text-xs sm:text-sm font-semibold text-ink hover:text-bronze-deep transition-colors"
                                >
                                    <span className="inline-flex items-center gap-2">
                                        <Navigation className="w-4 h-4 text-bronze" aria-hidden="true" />
                                        Get directions on Google Maps
                                    </span>
                                    <ExternalLink className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                                </a>
                            </div>

                            {(whatsappHref || facebookUrl) && (
                                <div className="space-y-2.5">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 block">
                                        Direct social & instant chat
                                    </span>
                                    <div className="flex flex-col sm:flex-row gap-2.5">
                                        {whatsappHref && (
                                            <a
                                                href={whatsappHref}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="press flex-1 min-h-11 py-2.5 px-4 rounded-full bg-ink hover:bg-bronze-strong text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition"
                                            >
                                                <MessageCircle className="w-4 h-4 text-gold shrink-0" aria-hidden="true" />
                                                <span>Chat on WhatsApp</span>
                                            </a>
                                        )}

                                        {facebookUrl && (
                                            <a
                                                href={facebookUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="press flex-1 min-h-11 py-2.5 px-4 rounded-full bg-cream hover:bg-ink text-ink hover:text-white border border-stone-300 hover:border-ink text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition"
                                            >
                                                <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                                                    <path d={siFacebook.path} fill="currentColor" />
                                                </svg>
                                                <span>Facebook Page</span>
                                            </a>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Column: Customer Enquiry Form */}
                <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-stone-200 shadow-xs flex flex-col justify-between">
                    {submitted ? (
                        <div className="py-12 my-auto text-center space-y-4">
                            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto">
                                <CheckCircle2 className="w-8 h-8" />
                            </div>
                            <h3 className="font-serif text-2xl font-semibold text-ink">
                                Thank You for Reaching Out
                            </h3>
                            <p className="text-sm text-stone-600 max-w-md mx-auto">
                                We have received your enquiry. Our Maltby showroom team will respond as soon as
                                possible.
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    setSubmitted(false);
                                    setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
                                }}
                                className="press min-h-11 px-6 rounded-full bg-ink hover:bg-bronze-strong text-white text-sm font-semibold cursor-pointer"
                            >
                                Send another message
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-5 flex-1 flex flex-col">
                            {sendError && (
                                <p
                                    role="alert"
                                    className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800"
                                >
                                    {sendError}
                                </p>
                            )}
                            <div>
                                <h2 className="font-serif text-2xl font-semibold text-ink">
                                    Send a Showroom Enquiry
                                </h2>
                                <p className="text-xs sm:text-sm text-stone-600 mt-1">
                                    Ask about stock availability, fabric samples, custom sizes, or local delivery.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="contact-name" className="block text-xs font-semibold text-stone-700 mb-1.5">
                                        Your Full Name *
                                    </label>
                                    <input
                                        id="contact-name"
                                        required
                                        type="text"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        placeholder="e.g. Sarah Jenkins"
                                        className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-base sm:text-sm focus:outline-none focus:border-bronze"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="contact-email" className="block text-xs font-semibold text-stone-700 mb-1.5">
                                        Your Email Address *
                                    </label>
                                    <input
                                        id="contact-email"
                                        required
                                        type="email"
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        placeholder="you@example.co.uk"
                                        className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-base sm:text-sm focus:outline-none focus:border-bronze"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="contact-phone" className="block text-xs font-semibold text-stone-700 mb-1.5">
                                        Your Phone Number (Optional)
                                    </label>
                                    <input
                                        id="contact-phone"
                                        type="tel"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        placeholder="Enter your mobile or landline"
                                        className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-base sm:text-sm focus:outline-none focus:border-bronze"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="contact-subject" className="block text-xs font-semibold text-stone-700 mb-1.5">
                                        Subject *
                                    </label>
                                    <input
                                        id="contact-subject"
                                        required
                                        type="text"
                                        value={formData.subject}
                                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                                        placeholder="e.g. Delivery quote or fabric sample"
                                        className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-base sm:text-sm focus:outline-none focus:border-bronze"
                                    />
                                </div>
                            </div>

                            <div className="flex-1 flex flex-col">
                                <label htmlFor="contact-message" className="block text-xs font-semibold text-stone-700 mb-1.5">
                                    How Can We Help? *
                                </label>
                                <textarea
                                    id="contact-message"
                                    required
                                    rows={6}
                                    value={formData.message}
                                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                                    placeholder="Tell us which sofa, bed, or dining piece you are interested in..."
                                    className="w-full flex-1 min-h-36 px-4 py-3 rounded-xl border border-stone-300 text-base sm:text-sm focus:outline-none focus:border-bronze"
                                />
                            </div>

                            <div className="pt-1">
                                <button
                                    type="submit"
                                    disabled={sending}
                                    className="press w-full sm:w-auto min-h-12 px-8 rounded-full bg-ink hover:bg-bronze-strong disabled:bg-stone-400 text-white text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
                                >
                                    <Send className="w-4 h-4" aria-hidden="true" />
                                    {sending ? 'Sending…' : 'Send message'}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}