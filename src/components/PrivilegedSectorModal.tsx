import { useEffect, useRef } from 'react';
import { Lock, Sparkles, X } from 'lucide-react';

/*
 * PrivilegedSectorModal — the answer when the gated companion orb is clicked.
 *
 * The sphere scene opens a local notice AND posts 'cmc-holo-priv-sector' to
 * this host; this panel is the host side. The sector's real content and the
 * member/role gating that protects it are still being built, so for now this
 * says exactly that, in the site's own voice, and leaves one seam to fill:
 * when the privileged content ships, replace the body of this panel with the
 * gated experience and check the member clearance here before rendering it.
 */
export function PrivilegedSectorModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    // Freeze the page behind the panel, then restore whatever was there.
    const prior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prior;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-end justify-center bg-slate-950/70 p-4 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="priv-sector-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-amber-300/35 bg-slate-950/95 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.8)]">
        <div className="flex items-start gap-3 border-b border-white/10 p-5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-gradient-to-br from-amber-300/20 to-orange-500/10 text-amber-200">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[9px] font-bold uppercase tracking-[0.19em] text-slate-400">Privileged sector</p>
            <h2 id="priv-sector-title" className="mt-1 text-lg font-bold leading-snug text-white">
              Reserved for our members
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5">
          <p className="text-[13px] leading-relaxed text-slate-300">
            The gold orb behind the core marks a private wing of the network — new content that will only be
            reachable for privileged accounts. The room is being built; the lock on the door is real.
          </p>

          <ul className="mt-4 space-y-2">
            <li className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-slate-400">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
              Member-only content lands here first, before it reaches the public site
            </li>
            <li className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-slate-400">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
              Access is checked against your account when the sector opens — no early previews, no exceptions
            </li>
            <li className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-slate-400">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
              Everything already on the site stays exactly where it is while this wing is finished
            </li>
          </ul>

          <p className="mt-5 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-[11.5px] leading-relaxed text-slate-400">
            <span className="font-semibold text-slate-200">Not open yet.</span> When the first privileged
            experience ships, this orb becomes its door. Until then it stays a light in the dark — which is
            the honest answer.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-4 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-white/10"
            >
              Back to the galaxy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PrivilegedSectorModal;
