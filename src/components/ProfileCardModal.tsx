import { useEffect, useState } from 'react';
import { Check, Loader2, Palette, X } from 'lucide-react';
import { AvatarBadge } from './AvatarBadge';
import { ProStarBadge } from './ProStarBadge';
import { PROFILE_CARD_THEMES, PROFILE_CARD_PATTERNS, PROFILE_BIO_MAX, PROFILE_DISPLAY_NAME_MAX, profileCardVisuals, saveUserCustomization, type UserCustomization } from '../lib/userCustomization';
import { getValidIdToken, sendEmailVerification } from '../lib/firebaseAuth';

export function ProfileCardModal({ uid, email, emailVerified, fallbackName, avatar, current, onClose }: {
  uid: string;
  email: string;
  emailVerified: boolean;
  fallbackName: string;
  avatar: Parameters<typeof AvatarBadge>[0]['avatar'];
  current: UserCustomization;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<UserCustomization>(current);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [verificationNotice, setVerificationNotice] = useState('');
  const [sendingVerification, setSendingVerification] = useState(false);
  const previewVisuals = profileCardVisuals(draft);
  const customPreview = profileCardVisuals({ ...draft, cardTheme: 'custom' });
  const shownName = draft.displayName || fallbackName || 'Learner';

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, busy]);

  const save = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await saveUserCustomization(uid, draft);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your profile could not be saved. Try again.');
      setBusy(false);
    }
  };

  const resendVerification = async () => {
    if (sendingVerification) return;
    setSendingVerification(true);
    setVerificationNotice('');
    try {
      const idToken = await getValidIdToken({ keepSessionOnUnverified: true });
      if (!idToken) throw new Error('Your sign-in has expired. Sign in again, then request a new verification link.');
      await sendEmailVerification(idToken);
      setVerificationNotice(`A fresh verification link was sent to ${email}. Check your inbox and spam folder.`);
    } catch (cause) {
      setVerificationNotice(cause instanceof Error ? cause.message : 'Could not send a new verification link. Try again.');
    } finally {
      setSendingVerification(false);
    }
  };

  const field = 'cmc-profile-field mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/50 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-300/50';
  const ghost = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-bold text-slate-200 transition hover:bg-white/[0.08] disabled:opacity-50';

  return (
    <div className="cmc-profile-modal__scrim fixed inset-0 z-[10000] grid place-items-center overflow-y-auto p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="profile-card-title" data-testid="profile-card-modal" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <div className="cmc-profile-modal__panel max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-cyan-300"><Palette className="h-3 w-3" aria-hidden="true" /> Your profile</p>
            <h2 id="profile-card-title" className="mt-1 text-lg font-bold text-white">Customize your card</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">These details are private to your account and only change how your own account card looks.</p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50" aria-label="Close profile customization"><X className="h-4 w-4" aria-hidden="true" /></button>
        </div>

        <div className="mt-5 rounded-2xl border p-4" data-profile-card-theme={draft.cardTheme} style={{ backgroundImage: previewVisuals.backgroundImage, borderColor: previewVisuals.borderColor }} data-testid="profile-card-preview">
          <div className="flex items-center gap-3">
            <AvatarBadge avatar={avatar} initial={shownName} size={48} />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{shownName}</p>
              <p className="text-[10px] font-semibold" style={{ color: previewVisuals.accent }}>Creative Minds member</p>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <ProStarBadge uid={uid} />
          </div>
          <p className="mt-3 min-h-8 whitespace-pre-wrap break-words text-xs leading-relaxed text-white/80">{draft.bio || 'Your bio will appear here.'}</p>
        </div>

        <div className="mt-5 space-y-4">
          <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-slate-300">
            Card name <span className="font-normal normal-case tracking-normal text-slate-500">· optional</span>
            <input className={field} value={draft.displayName} maxLength={PROFILE_DISPLAY_NAME_MAX} placeholder={fallbackName || 'Choose a display name'} autoComplete="nickname" onChange={(event) => setDraft((old) => ({ ...old, displayName: event.target.value.slice(0, PROFILE_DISPLAY_NAME_MAX) }))} data-testid="profile-card-name" />
            <span className="mt-1 block text-right text-[9px] font-normal normal-case tracking-normal text-slate-500">{draft.displayName.length}/{PROFILE_DISPLAY_NAME_MAX}</span>
          </label>
          <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-slate-300">
            Bio <span className="font-normal normal-case tracking-normal text-slate-500">· optional</span>
            <textarea className={`${field} min-h-20 resize-y`} value={draft.bio} maxLength={PROFILE_BIO_MAX} placeholder="A little about what you like learning…" onChange={(event) => setDraft((old) => ({ ...old, bio: event.target.value.slice(0, PROFILE_BIO_MAX) }))} data-testid="profile-card-bio" />
            <span className="mt-1 block text-right text-[9px] font-normal normal-case tracking-normal text-slate-500">{draft.bio.length}/{PROFILE_BIO_MAX}</span>
          </label>
          <fieldset>
            <legend className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-300">Card theme</legend>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5" role="radiogroup" aria-label="Profile card theme">
              {PROFILE_CARD_THEMES.map((theme) => (
                <button key={theme.id} type="button" role="radio" aria-checked={draft.cardTheme === theme.id} onClick={() => setDraft((old) => ({ ...old, cardTheme: theme.id }))} className="flex min-h-14 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[10px] font-bold text-white transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300" style={{ background: `linear-gradient(135deg, ${theme.from}, ${theme.to})`, borderColor: draft.cardTheme === theme.id ? theme.accent : 'rgba(255,255,255,.14)' }} data-testid={`profile-theme-${theme.id}`}>
                  {theme.label}{draft.cardTheme === theme.id && <Check className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accent }} aria-hidden="true" />}
                </button>
              ))}
              <button type="button" role="radio" aria-checked={draft.cardTheme === 'custom'} onClick={() => setDraft((old) => ({ ...old, cardTheme: 'custom' }))} className="flex min-h-14 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[10px] font-bold text-white transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300" style={{ backgroundImage: customPreview.backgroundImage, borderColor: draft.cardTheme === 'custom' ? customPreview.accent : 'rgba(255,255,255,.14)' }} data-testid="profile-theme-custom">
                Custom{draft.cardTheme === 'custom' ? <Check className="h-3.5 w-3.5 shrink-0" style={{ color: customPreview.accent }} aria-hidden="true" /> : <Palette className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              </button>
            </div>
            {draft.cardTheme === 'custom' && (
              <div className="mt-3 rounded-xl border border-white/10 bg-black/15 p-3" data-testid="profile-custom-theme-editor">
                <div className="grid grid-cols-3 gap-2">
                  {([
                    ['customStart', 'Start color'], ['customEnd', 'End color'], ['customAccent', 'Pattern color'],
                  ] as const).map(([key, label]) => (
                    <label key={key} className="grid gap-1 text-[9px] font-bold text-slate-400">
                      {label}
                      <input type="color" value={draft[key]} aria-label={label} onChange={(event) => setDraft((old) => ({ ...old, cardTheme: 'custom', [key]: event.target.value }))} className="h-9 w-full cursor-pointer rounded-lg border border-white/15 bg-slate-950 p-1" data-testid={`profile-color-${key}`} />
                    </label>
                  ))}
                </div>
                <div className="mt-3">
                  <p className="mb-1.5 text-[9px] font-bold text-slate-400">Design pattern</p>
                  <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Custom card pattern">
                    {PROFILE_CARD_PATTERNS.map((pattern) => (
                      <button key={pattern.id} type="button" role="radio" aria-checked={draft.cardPattern === pattern.id} onClick={() => setDraft((old) => ({ ...old, cardTheme: 'custom', cardPattern: pattern.id }))} className="min-h-9 rounded-lg border px-1.5 py-1 text-[8px] font-semibold text-white transition hover:border-cyan-200/50 focus-visible:outline-2 focus-visible:outline-cyan-200" style={{ backgroundImage: `linear-gradient(135deg, ${draft.customStart}, ${draft.customEnd})`, borderColor: draft.cardPattern === pattern.id ? draft.customAccent : 'rgba(255,255,255,.14)' }} data-testid={`profile-pattern-${pattern.id}`}>
                        {pattern.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </fieldset>
        </div>

        {!emailVerified && (
          <div className="mt-4 rounded-xl border border-amber-300/20 bg-amber-300/[0.06] px-3 py-2.5">
            <p className="text-xs leading-relaxed text-amber-100">Your email is not verified. If the original verification link expired, you can request a fresh one.</p>
            <button type="button" onClick={() => void resendVerification()} disabled={sendingVerification || busy} className="mt-2 text-xs font-bold text-cyan-200 underline underline-offset-2 hover:text-white disabled:opacity-50" data-testid="resend-verification-link">
              {sendingVerification ? 'Sending verification link…' : 'Send a new verification link'}
            </button>
            {verificationNotice && <p role="status" className="mt-2 text-xs leading-relaxed text-slate-200">{verificationNotice}</p>}
          </div>
        )}
        {error && <p role="alert" className="mt-4 rounded-xl border border-rose-300/25 bg-rose-400/10 px-3 py-2.5 text-xs leading-relaxed text-rose-100">{error}</p>}
        <div className="mt-5 flex justify-end gap-2 border-t border-white/8 pt-4">
          <button type="button" className={ghost} onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="cmc-btn-primary min-h-10 px-4 py-2 text-xs" onClick={() => void save()} disabled={busy} data-testid="profile-card-save">
            {busy ? <><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Saving…</> : 'Save profile'}
          </button>
        </div>
      </div>
    </div>
  );
}
