// Page assistant — the site-wide "Ask Nova" chat, powered by the same
// Gemini pipeline as the AI writing coach (src/lib/aiCoach.ts):
// Firebase AI Logic (Gemini Developer API backend) behind App Check, lazily
// imported only when a question is actually sent. No API key lives in the
// client, and nothing is asked automatically.
//
// Guard rails (mirroring the coach):
//   · opt-in: a model call happens only when the visitor sends a message;
//   · capped: ASSISTANT_DAILY_LIMIT questions per browser per day;
//   · short:  history and each message are trimmed before they are sent;
//   · honest: when AI Logic / App Check is not enabled, the caller gets
//     { ok:false, reason:'unavailable' } and the UI explains the one
//     console step that fixes it instead of failing silently;
//   · private: the conversation lives in page state only — this module
//     stores nothing except the daily counter.
//
// The floating orb (PageAssistant.tsx) sends OPEN_ASSISTANT_EVENT on the
// window; the main-page sphere overlay does the same via openAssistant(),
// so both entry points open one shared panel.

import { classifyAiFailure, defaultGenerator, ensureAppCheck } from './aiCoach';

export type AssistantRole = 'user' | 'assistant';

export interface AssistantMessage {
  role: AssistantRole;
  content: string;
}

export type AssistantResult =
  | { ok: true; text: string }
  | { ok: false; reason: 'empty' | 'quota' | 'unavailable' | 'failed'; detail?: string };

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

interface Usage {
  day: string;
  count: number;
}

function today(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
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
 * @param deps.generator injected for tests (defaults to Firebase AI Logic)
 * @param deps.context  optional current-page label included in the prompt
 */
export async function askAssistant(
  messages: AssistantMessage[],
  deps: {
    generator?: (prompt: string) => Promise<string>;
    now?: number;
    context?: string;
  } = {},
): Promise<AssistantResult> {
  const history = (messages || [])
    .map((m) => ({ role: m.role, content: String(m.content || '').trim().slice(0, ASSISTANT_MAX_MESSAGE_CHARS) }))
    .filter((m) => m.content.length > 0);
  const last = history[history.length - 1];
  if (!last || last.role !== 'user') return { ok: false, reason: 'empty' };

  const now = deps.now ?? Date.now();
  const usage = typeof localStorage === 'undefined' ? { day: today(now), count: 0 } : readUsage(now);
  if (usage.count >= ASSISTANT_DAILY_LIMIT) return { ok: false, reason: 'quota' };

  const generate = deps.generator ?? defaultGenerator();
  if (!deps.generator) {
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
    if (!text) return { ok: false, reason: 'failed', detail: 'empty-response' };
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
    return { ok: false, reason, detail: detail.slice(0, 200) };
  }
}
