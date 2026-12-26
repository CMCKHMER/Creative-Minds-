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
import './page-assistant.css';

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
 * opaque so sphere text never ghosts through it. Surfaces follow the
 * site theme (page-assistant.css, html.light flips them); buttons
 * carry the Pro purple gradient in both themes.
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
  'cmc-nova-orb fixed right-4 sm:right-6 z-[85] grid h-14 w-14 place-items-center rounded-full text-white ring-1 ring-white/25 transition hover:scale-105 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-300';
const panelCls =
  'cmc-nova-panel fixed right-4 sm:right-6 z-[90] flex max-h-[min(560px,max(300px,calc(100dvh_-_264px)))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl';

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
          <div className="cmc-nova-head flex items-center gap-2.5 px-4 py-3">
            <span className="cmc-nova-avatar grid h-9 w-9 shrink-0 place-items-center rounded-full text-white shadow-[0_8px_20px_-8px_rgba(139,92,246,.8)]">
              <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="cmc-nova-title font-[var(--font-display)] text-sm font-bold tracking-tight">
                Nova · AI Assistant
              </h2>
              <p className="cmc-nova-sub truncate text-[10px]">
                {aiEntitled
                  ? `Gemini help · ${remaining} question${remaining === 1 ? '' : 's'} left today`
                  : signedIn
                    ? 'Pro feature · owner account only for now'
                    : 'Pro feature · sign in with a Pro account'}
              </p>
            </div>
            <button
              type="button"
              className="cmc-nova-close grid h-8 w-8 shrink-0 place-items-center rounded-full transition"
              aria-label="Close AI assistant"
              onClick={() => setOpen(false)}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {!aiEntitled ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-5 py-8 text-center">
              <span className="cmc-nova-lock-icon grid h-11 w-11 place-items-center rounded-full">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="cmc-nova-title text-sm font-bold">Nova is a Pro feature</p>
              <p className="cmc-nova-sub text-xs leading-relaxed">{AI_PRO_ONLY_NOTICE}</p>
              {!signedIn && (
                <p className="cmc-nova-sub text-xs leading-relaxed">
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
                    ? 'cmc-nova-msg-user ml-auto w-fit max-w-[86%] whitespace-pre-wrap rounded-2xl rounded-br-md px-3.5 py-2 text-sm leading-relaxed'
                    : 'cmc-nova-msg-ai mr-auto w-fit max-w-[92%] whitespace-pre-wrap rounded-2xl rounded-bl-md px-3.5 py-2 text-sm leading-relaxed'
                }
              >
                {message.content}
              </div>
            ))}
            {busy && (
              <p aria-live="polite" className="cmc-nova-thinking flex items-center gap-1.5 text-xs">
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
                  className="cmc-nova-chip rounded-full px-2.5 py-1 text-[11px] font-semibold transition disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <form
            className="cmc-nova-form flex items-center gap-2 px-3 py-3"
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
              className="cmc-nova-input min-w-0 flex-1 rounded-full px-3.5 py-2 text-sm disabled:opacity-50"
              placeholder="Ask Nova anything…"
              value={input}
              disabled={busy}
              onChange={(event) => setInput(event.target.value)}
            />
            <button
              type="submit"
              className="cmc-nova-send grid h-9 w-9 shrink-0 place-items-center rounded-full transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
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
