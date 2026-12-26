import { useEffect, useRef, useState } from 'react';
import { Loader2, Lock, Send, Sparkles, X } from 'lucide-react';
import {
  askAssistant,
  ASSISTANT_DAILY_LIMIT,
  ASSISTANT_MAX_MESSAGE_CHARS,
  OPEN_ASSISTANT_EVENT,
  remainingAssistantUses,
  type AssistantMessage,
  type AssistantResult,
} from '../lib/pageAssistant';
import { AI_PRO_ONLY_NOTICE } from '../lib/entitlements';

/**
 * Floating "Ask Nova" assistant — mounted once at the app root, so the orb
 * follows every page. The main-page sphere carries its own Ask AI button
 * (IntelligenceOverlay) that opens this same panel by dispatching
 * OPEN_ASSISTANT_EVENT; see src/lib/pageAssistant.ts for the model paths
 * (direct Gemini key when configured, else Firebase AI Logic shared with
 * the AI writing coach) and the daily cap. Conversations are never saved.
 * AI is a Pro feature (src/lib/entitlements.ts) — currently the site
 * owner only; locked visitors see a lock notice instead of the chat.
 *
 * Placement is deliberate: bottom-RIGHT, by itself. The sphere's CMC
 * AI Core voice panel and zoom/reset rail now live bottom-left as
 * World-button-sized buttons stacked above the World Explorer launch
 * button (cmc-galaxy.css), so the right corner holds only this orb —
 * raised 116px from the bottom to clear the Quick Links dock (top edge
 * ~104px) and the ticker on inner pages. The panel background is fully
 * opaque so sphere text never ghosts through it.
 */

const WELCOME: AssistantMessage = {
  role: 'assistant',
  content:
    'Hi! I’m Nova, the Creative Minds assistant. Ask me where to find a game or lesson, or for help with your schoolwork.',
};

const QUICK_PROMPTS = [
  'Find a game for Grade 5',
  'How does WriteCraft work?',
  'Help me practise English',
  'What is on the sphere home page?',
] as const;

function noticeFor(result: Exclude<AssistantResult, { ok: true }>): string {
  if (result.reason === 'pro-only') {
    return `Nova is a Pro feature. ${AI_PRO_ONLY_NOTICE}`;
  }
  if (result.reason === 'quota') {
    if (result.backend === 'freeai') {
      return 'Nova’s Free.ai token balance is spent or today’s free pool is used up. Everything else on Creative Minds still works — please try again later.';
    }
    // A 429 from the model means the *project* free quota is spent, which
    // is different from this browser's gentle daily cap.
    return /429|prepay|credits? (are |is )?depleted|billing/i.test(result.detail ?? '')
      ? 'Nova is out of AI quota today (the free tier resets daily). Everything else on Creative Minds still works — please try again tomorrow.'
      : `That’s today’s AI question limit (${ASSISTANT_DAILY_LIMIT} per day). It resets at midnight — everything else on Creative Minds still works.`;
  }
  if (result.reason === 'unavailable') {
    if (result.backend === 'freeai') {
      return 'Nova’s Free.ai API key isn’t working. Check the VITE_FREE_AI_API_KEY variable in GitHub (Settings → Secrets and variables → Actions → Variables), then redeploy the site.';
    }
    if (result.backend === 'direct') {
      return 'Nova’s Gemini API key isn’t working. Check the VITE_GEMINI_API_KEY variable in GitHub (Settings → Secrets and variables → Actions → Variables), then redeploy the site.';
    }
    return result.status === 'app-check'
      ? 'Nova is not switched on yet: App Check is missing. An adult needs to add the reCAPTCHA Enterprise site key in Firestore site_config/ai — see docs/ai-assistant.md.'
      : 'Nova is not switched on yet: Firebase AI Logic is not enabled. An adult needs Build → AI Logic → Gemini Developer API in the Firebase console — see docs/ai-assistant.md.';
  }
  if (result.reason === 'empty') return 'Type a question and I’ll do my best to answer.';
  return 'I couldn’t answer just now — please try again in a moment.';
}

const orbCls =
  'fixed right-4 sm:right-6 z-[60] grid h-14 w-14 place-items-center rounded-full text-white shadow-[0_14px_36px_-12px_rgba(34,211,238,.65)] ring-1 ring-white/25 bg-[radial-gradient(circle_at_32%_28%,#67e8f9_0%,#22d3ee_34%,#0ea5e9_62%,#0369a1_100%)] transition hover:scale-105 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200';
const panelCls =
  'fixed right-4 sm:right-6 z-[70] flex max-h-[min(560px,max(300px,calc(100dvh_-_264px)))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-cyan-200/20 bg-slate-950 shadow-[0_28px_70px_-20px_rgba(0,0,0,.8)] backdrop-blur-md';

export function PageAssistant({
  aiEntitled,
  signedIn = false,
}: {
  /** Pro gate (lib/entitlements.ts) — false shows the lock notice. */
  aiEntitled: boolean;
  /** Only changes the lock copy ('sign in' hint for visitors). */
  signedIn?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([WELCOME]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState<number>(() => remainingAssistantUses());

  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  // The sphere's Ask AI button (and anything else) opens the panel by event.
  useEffect(() => {
    const openPanel = () => {
      setOpen(true);
      setRemaining(remainingAssistantUses());
    };
    window.addEventListener(OPEN_ASSISTANT_EVENT, openPanel);
    return () => window.removeEventListener(OPEN_ASSISTANT_EVENT, openPanel);
  }, []);

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, busy, open]);

  const send = async (raw: string) => {
    const content = raw.trim().slice(0, ASSISTANT_MAX_MESSAGE_CHARS);
    if (!content || busy || !aiEntitled) return;
    const next: AssistantMessage[] = [...messages, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setBusy(true);
    try {
      const result = await askAssistant(next, {
        context: window.location.hash ? window.location.hash.slice(1) : window.location.pathname,
        aiEntitled,
      });
      setMessages([
        ...next,
        {
          role: 'assistant',
          content: result.ok ? result.text : noticeFor(result),
        },
      ]);
    } finally {
      setBusy(false);
      setRemaining(remainingAssistantUses());
    }
  };

  return (
    <>
      <button
        type="button"
        className={`${orbCls} bottom-[calc(7.25rem+env(safe-area-inset-bottom))]`}
        aria-label={open ? 'Close Nova, the AI assistant' : 'Open Nova, the AI assistant'}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen((value) => !value);
          if (!open) setRemaining(remainingAssistantUses());
        }}
      >
        {open ? (
          <X className="h-6 w-6" aria-hidden="true" />
        ) : aiEntitled ? (
          <Sparkles className="h-6 w-6" aria-hidden="true" />
        ) : (
          <Lock className="h-6 w-6" aria-hidden="true" />
        )}
      </button>

      {open && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="Nova, the Creative Minds AI assistant"
          className={`${panelCls} bottom-[calc(11.75rem+env(safe-area-inset-bottom))]`}
        >
          <div className="flex items-center gap-2.5 border-b border-white/10 bg-white/[0.04] px-4 py-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_32%_28%,#67e8f9_0%,#22d3ee_38%,#0284c7_100%)] text-white shadow-[0_8px_20px_-8px_rgba(34,211,238,.8)]">
              <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-[var(--font-display)] text-sm font-bold tracking-tight text-white">
                Nova · AI Assistant
              </h2>
              <p className="truncate text-[10px] text-slate-400">
                {aiEntitled
                  ? `Gemini help · ${remaining} question${remaining === 1 ? '' : 's'} left today`
                  : signedIn
                    ? 'Pro feature · owner account only for now'
                    : 'Pro feature · sign in with a Pro account'}
              </p>
            </div>
            <button
              type="button"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10"
              aria-label="Close AI assistant"
              onClick={() => setOpen(false)}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {!aiEntitled ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-5 py-8 text-center">
              <span className="grid h-11 w-11 place-items-center rounded-full border border-amber-200/30 bg-amber-300/10 text-amber-200">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="text-sm font-bold text-white">Nova is a Pro feature</p>
              <p className="text-xs leading-relaxed text-slate-300">{AI_PRO_ONLY_NOTICE}</p>
              {!signedIn && (
                <p className="text-xs leading-relaxed text-slate-400">
                  Sign in with your Pro account to use Nova.
                </p>
              )}
            </div>
          ) : (
            <>
          <div ref={logRef} role="log" aria-live="polite" aria-label="Conversation with Nova" className="min-h-40 flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
            {messages.map((message, index) => (
              <div
                key={`${index}-${message.role}`}
                className={
                  message.role === 'user'
                    ? 'ml-auto w-fit max-w-[86%] whitespace-pre-wrap rounded-2xl rounded-br-md border border-emerald-200/25 bg-emerald-300/15 px-3.5 py-2 text-sm leading-relaxed text-emerald-50'
                    : 'mr-auto w-fit max-w-[92%] whitespace-pre-wrap rounded-2xl rounded-bl-md border border-white/10 bg-white/[0.06] px-3.5 py-2 text-sm leading-relaxed text-slate-100'
                }
              >
                {message.content}
              </div>
            ))}
            {busy && (
              <p aria-live="polite" className="flex items-center gap-1.5 text-xs text-cyan-200">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Nova is thinking…
              </p>
            )}
          </div>

          {messages.length <= 1 && (
            <div className="flex flex-wrap gap-1.5 px-4 pb-2">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={busy}
                  onClick={() => void send(prompt)}
                  className="rounded-full border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:bg-white/10 disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <form
            className="flex items-center gap-2 border-t border-white/10 bg-white/[0.03] px-3 py-3"
            onSubmit={(event) => {
              event.preventDefault();
              void send(input);
            }}
          >
            <label className="sr-only" htmlFor="cmc-assistant-input">Ask the AI assistant</label>
            <input
              id="cmc-assistant-input"
              ref={inputRef}
              type="text"
              autoComplete="off"
              maxLength={ASSISTANT_MAX_MESSAGE_CHARS}
              className="min-w-0 flex-1 rounded-full border border-white/10 bg-slate-900/80 px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-300/50 focus:outline-none disabled:opacity-50"
              placeholder="Ask Nova anything…"
              value={input}
              disabled={busy}
              onChange={(event) => setInput(event.target.value)}
            />
            <button
              type="submit"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-r from-cyan-300 to-sky-400 text-slate-950 shadow-[0_8px_20px_-8px_rgba(34,211,238,.8)] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
              aria-label="Send message"
              disabled={busy || input.trim() === ''}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
            </button>
          </form>
            </>
          )}
        </section>
      )}
    </>
  );
}
