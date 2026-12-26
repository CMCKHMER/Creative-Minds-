// Page assistant — the site-wide "Ask Nova" chat. Three backends, one seam:
//
//   freeai    VITE_FREE_AI_API_KEY set at build time → calls Free.ai's
//             OpenAI-compatible endpoint from the browser with a Bearer
//             key (model from VITE_FREE_AI_MODEL, default "auto"). Takes
//             precedence over direct when set; unset → direct.
//   direct    VITE_GEMINI_API_KEY set at build time → calls the Gemini API
//             REST endpoint from the browser with the key in a header.
//             One GitHub repo variable switches this on; no Firebase
//             console work. Restrict the key (AI Studio: HTTP referrers
//             cmckhmer.github.io + Generativelanguage API only) — see
//             docs/ai-assistant.md.
//   firebase  otherwise → the AI writing coach's pipeline
//             (src/lib/aiCoach.ts): Firebase AI Logic behind App Check,
//             SDK lazy-imported only when a question is sent.
//
// Guard rails (both backends):
//   · opt-in: a model call happens only when the visitor sends a message;
//   · pro-only: AI is a Pro feature — currently the site owner only
//     (see entitlements.ts); a locked caller gets 'pro-only' and no
//     model call is made;
//   · capped: ASSISTANT_DAILY_LIMIT questions per browser per day;
//   · short:  history and each message are trimmed before they are sent;
//   · honest: failures carry the coach's classifyAiFailure status so the
//     panel can name the exact missing setup step;
//   · private: the conversation lives in page state only — this module
//     stores nothing except the daily counter.
//
// The floating orb (PageAssistant.tsx) sends OPEN_ASSISTANT_EVENT on the
// window; the main-page sphere overlay does the same via openAssistant(),
// so both entry points open one shared panel.

import {
  AI_COACH_MODEL,
  classifyAiFailure,
  defaultGenerator,
  ensureAppCheck,
  type AiStatus,
} from './aiCoach';

export type AssistantRole = 'user' | 'assistant';

export interface AssistantMessage {
  role: AssistantRole;
  content: string;
}

export type AssistantBackend = 'freeai' | 'direct' | 'firebase';

export type AssistantResult =
  | { ok: true; text: string }
  | {
      ok: false;
      reason: 'empty' | 'quota' | 'unavailable' | 'failed' | 'pro-only';
      detail?: string;
      /** Coach classification of the failure (firebase backend). */
      status?: AiStatus;
      /** Which backend was attempted, so the UI can name the right fix. */
      backend?: AssistantBackend;
    };

export const ASSISTANT_DAILY_LIMIT = 20;
export const ASSISTANT_MAX_MESSAGE_CHARS = 1200;
const HISTORY_LIMIT = 12;
const REPLY_LIMIT = 1800;
const USAGE_KEY = 'cmc-page-assistant-usage';

/** Window event that opens the assistant panel from anywhere (sphere, etc.). */
export const OPEN_ASSISTANT_EVENT = 'cmc:open-assistant';

export function openAssistant(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_ASSISTANT_EVENT));
  }
}

function directApiKey(): string {
  return ((import.meta.env.VITE_GEMINI_API_KEY as string | undefined) || '').trim();
}

function freeAiApiKey(): string {
  return ((import.meta.env.VITE_FREE_AI_API_KEY as string | undefined) || '').trim();
}

function freeAiModel(): string {
  return ((import.meta.env.VITE_FREE_AI_MODEL as string | undefined) || '').trim() || 'auto';
}

/** Which backend a send would use right now (freeai wins, then direct). */
export function assistantBackend(): AssistantBackend {
  return freeAiApiKey() ? 'freeai' : directApiKey() ? 'direct' : 'firebase';
}

/**
 * Direct Gemini REST generator. The key travels in the `x-goog-api-key`
 * header (never in the URL). Throws with the HTTP status in the message so
 * classifyAiFailure can still map 403/429 sensibly.
 */
export function createDirectGeminiGenerator(
  apiKey: string,
  fetchImpl: typeof fetch = (input, init) => fetch(input, init),
): (prompt: string) => Promise<string> {
  return async (prompt: string) => {
    const res = await fetchImpl(
      `https://generativelanguage.googleapis.com/v1beta/models/${AI_COACH_MODEL}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 512 },
        }),
      },
    );
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Gemini API ${res.status}: ${detail.slice(0, 160)}`);
    }
    const data = (await res.json().catch(() => null)) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: unknown }> } }>;
    } | null;
    const parts = data?.candidates?.[0]?.content?.parts ?? [];
    return parts.map((p) => (typeof p?.text === 'string' ? p.text : '')).join('');
  };
}

/**
 * Free.ai generator (OpenAI-compatible chat completions). The key travels
 * in the Authorization header. Free.ai's self-hosted engines answer 503
 * while busy (nothing is charged), so retry once after a short pause; a
 * 402 (free pool / token balance spent) throws with the status in the
 * message so classifyAiFailure maps it to quota. Model defaults to
 * "auto" (VITE_FREE_AI_MODEL overrides at build time).
 */
export function createFreeAiGenerator(
  apiKey: string,
  fetchImpl: typeof fetch = (input, init) => fetch(input, init),
  opts: { model?: string; retryDelayMs?: number } = {},
): (prompt: string) => Promise<string> {
  const model = (opts.model || '').trim() || 'auto';
  const retryDelayMs = opts.retryDelayMs ?? 700;
  return async (prompt: string) => {
    const body = JSON.stringify({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 512,
    });
    for (let attempt = 0; ; attempt += 1) {
      const res = await fetchImpl('https://api.free.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body,
      });
      if (res.ok) {
        const data = (await res.json().catch(() => null)) as {
          choices?: Array<{ message?: { content?: unknown } }>;
        } | null;
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content === 'string') return content;
        if (Array.isArray(content)) {
          return content
            .map((part) => (typeof (part as { text?: unknown })?.text === 'string' ? (part as { text: string }).text : ''))
            .join('');
        }
        return '';
      }
      const detail = await res.text().catch(() => '');
      if (res.status === 503 && attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
        continue;
      }
      throw new Error(`Free.ai API ${res.status}: ${detail.slice(0, 160)}`);
    }
  };
}

interface Usage {
  day: string;
  count: number;
}

function today(now: number): string {
  // Local calendar day, NOT UTC: the panel promises the limit "resets at
  // midnight", which to visitors means their local midnight. The old
  // toISOString() slice used the UTC date, so in Cambodia (UTC+7) yesterday's
  // count unexpectedly survived until 7 AM local time.
  const d = new Date(now);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function readUsage(now = Date.now()): Usage {
  try {
    const raw = localStorage.getItem(USAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<Usage>) : null;
    if (!parsed || parsed.day !== today(now)) return { day: today(now), count: 0 };
    return { day: today(now), count: Number(parsed.count) || 0 };
  } catch {
    return { day: today(now), count: 0 };
  }
}

function writeUsage(usage: Usage): void {
  try {
    localStorage.setItem(USAGE_KEY, JSON.stringify(usage));
  } catch {
    /* private mode — the cap then only lasts for the session */
  }
}

/** How many assistant questions are left today in this browser. */
export function remainingAssistantUses(now = Date.now()): number {
  if (typeof localStorage === 'undefined') return ASSISTANT_DAILY_LIMIT;
  return Math.max(0, ASSISTANT_DAILY_LIMIT - readUsage(now).count);
}

/**
 * The prompt: a small system brief plus the trimmed transcript, flattened
 * into the single-string format the coach's generator already speaks.
 * Exported so tests (and future tweaks) pin the guard rails.
 */
export function assistantPrompt(messages: AssistantMessage[], context?: string): string {
  const history = messages
    .map((m) => ({ role: m.role, content: String(m.content || '').trim().slice(0, ASSISTANT_MAX_MESSAGE_CHARS) }))
    .filter((m) => m.content.length > 0)
    .slice(-HISTORY_LIMIT);

  return [
    'You are Nova, the friendly assistant on the Creative Minds website — a Cambodian school learning universe called CMC Nexus, built around a sphere home page.',
    'Answer in plain, simple English (CEFR A2-B1). Keep answers short: at most about 120 words unless the visitor asks for more.',
    'You help students and teachers find things on this site and understand schoolwork. Useful places you may mention by name:',
    '- the sphere home page and its pathways: Teacher studio (Teacher Tools), Learner pathways (Kid Grades 1-12 resources), Knowledge library, Assessment lab (TOEFL iBT practice), class analytics and live results;',
    '- Brain Lounge games (including Brain Brawl and Brain Runner);',
    '- WriteCraft writing lessons and weekly quests (teacher Tools -> WriteCraft);',
    '- the Library, daily assessment, and resources pages.',
    'When you point somewhere, give the page or section name exactly as the visitor would see it.',
    'Never invent scores, grades, dates, prices or personal information. Never ask for passwords, emails or any personal details. If you do not know something, say so honestly and suggest where to look, or to ask a teacher.',
    'The visitors include young school children: keep every answer kind, safe and age-appropriate, and never produce disallowed content.',
    context ? `The visitor is currently looking at: ${context}` : '',
    '',
    'Conversation:',
    ...history.map((m) => `${m.role === 'user' ? 'Student' : 'Nova'}: ${m.content}`),
    'Nova:',
  ]
    .filter((line) => line !== '')
    .join('\n');
}

/**
 * Ask the assistant one question (with conversation history).
 *
 * @param messages transcript ending with the visitor's latest message
 * @param deps.generator injected for tests (defaults to the env backend)
 * @param deps.directKey force the direct backend with this key (tests;
 *                       pass '' to force the firebase backend)
 * @param deps.context  optional current-page label included in the prompt
 * @param deps.aiEntitled Pro gate — explicit false refuses as 'pro-only'
 *                       before any backend call (see entitlements.ts)
 */
export async function askAssistant(
  messages: AssistantMessage[],
  deps: {
    generator?: (prompt: string) => Promise<string>;
    directKey?: string;
    /** Force the free.ai backend with this key (tests; '' disables it). */
    freeAiKey?: string;
    /**
     * Pro entitlement (see lib/entitlements.ts). Explicit false refuses
     * the call as 'pro-only' before any backend or quota spend; undefined
     * keeps the legacy always-allowed behaviour (tests, internal callers).
     * The shipped UI always passes its resolved entitlement.
     */
    aiEntitled?: boolean;
    now?: number;
    context?: string;
  } = {},
): Promise<AssistantResult> {
  const history = (messages || [])
    .map((m) => ({ role: m.role, content: String(m.content || '').trim().slice(0, ASSISTANT_MAX_MESSAGE_CHARS) }))
    .filter((m) => m.content.length > 0);
  const last = history[history.length - 1];
  if (!last || last.role !== 'user') return { ok: false, reason: 'empty' };

  const freeKey = (deps.freeAiKey ?? freeAiApiKey()).trim();
  const key = (deps.directKey ?? directApiKey()).trim();
  const backend: AssistantBackend = freeKey ? 'freeai' : key ? 'direct' : 'firebase';

  // Pro gate (entitlements.ts): a locked caller never reaches a backend
  // and never spends the daily cap.
  if (deps.aiEntitled === false) return { ok: false, reason: 'pro-only', backend };

  const now = deps.now ?? Date.now();
  const usage = typeof localStorage === 'undefined' ? { day: today(now), count: 0 } : readUsage(now);
  if (usage.count >= ASSISTANT_DAILY_LIMIT) return { ok: false, reason: 'quota' };
  const generate = deps.generator ?? (freeKey
    ? createFreeAiGenerator(freeKey, (input, init) => fetch(input, init), { model: freeAiModel() })
    : key ? createDirectGeminiGenerator(key) : defaultGenerator());
  if (!deps.generator && backend === 'firebase') {
    // Best effort: initialise App Check once (the coach shares the same
    // one-time initialiser). A missing key must not crash the chat — the
    // generation below will fail and be classified as 'unavailable'.
    try {
      await ensureAppCheck();
    } catch {
      /* surfaced by the generate failure path */
    }
  }

  try {
    const text = (await generate(assistantPrompt(history, deps.context))).trim();
    if (!text) return { ok: false, reason: 'failed', detail: 'empty-response', backend };
    if (typeof localStorage !== 'undefined') writeUsage({ day: usage.day, count: usage.count + 1 });
    return { ok: true, text: text.slice(0, REPLY_LIMIT) };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    const status = classifyAiFailure(detail);
    const reason =
      status === 'quota'
        ? ('quota' as const)
        : status === 'app-check' || status === 'not-enabled'
          ? ('unavailable' as const)
          : ('failed' as const);
    return { ok: false, reason, detail: detail.slice(0, 200), status, backend };
  }
}
