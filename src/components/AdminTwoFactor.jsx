import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ShieldCheck, Loader2, AlertCircle, Smartphone } from 'lucide-react';
import { api } from '../utils/api';

/**
 * Second step of admin sign-in: a 6-digit code from an authenticator app.
 * challenge = { twoFactor: 'setup' | 'code', email, secret?, otpauthUrl? }
 * On first sign-in ('setup') it shows a QR code to scan; the QR is drawn in the browser.
 */
export default function AdminTwoFactor({ challenge, onDone, onCancel }) {
    const [code, setCode] = useState('');
    const [qr, setQr] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const setup = challenge.twoFactor === 'setup';

    useEffect(() => {
        if (!setup || !challenge.otpauthUrl) return;
        QRCode.toDataURL(challenge.otpauthUrl, { margin: 1, width: 220, errorCorrectionLevel: 'M' })
            .then(setQr)
            .catch(() => setQr(''));
    }, [setup, challenge.otpauthUrl]);

    const submit = async (e) => {
        e.preventDefault();
        const clean = code.replace(/\s+/g, '');
        if (!/^\d{6}$/.test(clean)) {
            setError('Enter the 6-digit code from your authenticator app.');
            return;
        }
        setBusy(true);
        setError('');
        try {
            const data = await api.verifyAdmin2fa(clean);
            onDone(data.user);
        } catch (err) {
            setError(err.message || 'That code did not work. Please try again.');
            setCode('');
        } finally {
            setBusy(false);
        }
    };

    const secretGroups = (challenge.secret || '').match(/.{1,4}/g)?.join(' ') || '';

    return (
        <div className="space-y-5">
            <div className="flex items-start gap-3">
                <span className="p-2.5 rounded-xl bg-amber-50 text-amber-800 shrink-0">
                    <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                    <h2 className="font-serif text-2xl font-semibold text-ink">
                        {setup ? 'Set up two-step sign-in' : 'Enter your sign-in code'}
                    </h2>
                    <p className="text-sm text-stone-600 mt-1">
                        {setup
                            ? 'Admin sign-in needs a code from an authenticator app as well as your Google account.'
                            : `Open your authenticator app and enter the code for S&J Home Interiors (${challenge.email}).`}
                    </p>
                </div>
            </div>

            {setup && (
                <ol className="space-y-4 text-sm text-stone-700">
                    <li className="flex gap-3">
                        <span className="font-bold text-ink">1.</span>
                        <span>
                            Install an authenticator app on your phone, such as Google Authenticator or Microsoft
                            Authenticator.
                        </span>
                    </li>
                    <li className="flex gap-3">
                        <span className="font-bold text-ink">2.</span>
                        <div className="space-y-3">
                            <span>In the app, add an account and scan this QR code:</span>
                            {qr ? (
                                <img
                                    src={qr}
                                    alt="QR code to add S&J Home Interiors to your authenticator app"
                                    className="w-44 h-44 rounded-xl border border-stone-200 bg-white"
                                />
                            ) : (
                                <span className="flex items-center gap-2 text-stone-500">
                                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Making QR code…
                                </span>
                            )}
                            <p className="text-xs text-stone-500">
                                Can't scan it? Choose "enter a setup key" in the app and type:
                                <code className="block mt-1 px-2 py-1.5 rounded-lg bg-stone-100 text-ink font-mono text-sm tracking-wider select-all break-all">
                                    {secretGroups}
                                </code>
                            </p>
                        </div>
                    </li>
                    <li className="flex gap-3">
                        <span className="font-bold text-ink">3.</span>
                        <span>Enter the 6-digit code the app shows to finish.</span>
                    </li>
                </ol>
            )}

            {error && (
                <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                </div>
            )}

            <form onSubmit={submit} className="space-y-3" noValidate>
                <label htmlFor="admin-2fa-code" className="block text-xs font-semibold text-stone-700">
                    6-digit code
                </label>
                <div className="relative">
                    <Smartphone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                        id="admin-2fa-code"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        pattern="[0-9 ]*"
                        maxLength={7}
                        autoFocus
                        value={code}
                        onChange={(e) => setCode(e.target.value.replace(/[^\d ]/g, ''))}
                        className="w-full min-h-12 pl-10 pr-4 rounded-xl border border-stone-300 text-lg tracking-[0.3em] font-semibold tabular-nums"
                        placeholder="123456"
                    />
                </div>
                <button
                    type="submit"
                    disabled={busy}
                    className="press w-full min-h-12 rounded-full bg-ink hover:bg-bronze-strong disabled:bg-stone-400 text-white text-sm font-semibold flex items-center justify-center gap-2"
                >
                    {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                    {setup ? 'Confirm and sign in' : 'Sign in'}
                </button>
                <button
                    type="button"
                    onClick={onCancel}
                    className="w-full min-h-11 text-sm font-semibold text-stone-600 hover:text-ink"
                >
                    Cancel
                </button>
            </form>
        </div>
    );
}
