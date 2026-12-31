// Free.ai chat gate — per-account daily question counter (browser-side).
//
// The Free.ai embed widget posts straight from the browser to free.ai, so
// the 5/day cap for signed-in Pro accounts is enforced in the browser:
// FreeAiChatGate counts the widget's outgoing user messages per account
// uid in localStorage and pulls the widget once the day's cap is spent.
// This browser counter is the UX layer only (clearing storage or
// incognito resets it). The tamper-proof cap is server-side since SW
// v209 (owner ask 2026-12-31): FreeAiChatGate routes the widget's
// requests through the freeAiChat Cloud Function, which verifies the
// Firebase token and counts per uid/day in Firestore
// (functions/lib/freeAiChatProxy.cjs) before forwarding to free.ai.

export const FREEAI_SCRIPT_SRC = 'https://free.ai/embed.js';
export const FREEAI_HANDLE = '@creativemindskh';
export const FREEAI_SCRIPT_ID = 'cmc-freeai-embed-script';
export const FREEAI_DAILY_LIMIT = 5;

export type FreeAiStorage = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStorage(): FreeAiStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Local calendar day (YYYY-MM-DD) the counter rolls over on. */
export function freeAiDayKey(day: Date = new Date()): string {
  const month = String(day.getMonth() + 1).padStart(2, '0');
  const date = String(day.getDate()).padStart(2, '0');
  return `${day.getFullYear()}-${month}-${date}`;
}

export function freeAiCountKey(uid: string, day?: Date): string {
  return `cmc-freeai-count:${uid}:${freeAiDayKey(day)}`;
}

export function readFreeAiCount(
  uid: string,
  storage: FreeAiStorage | null = defaultStorage(),
  day?: Date,
): number {
  if (!storage) return 0;
  try {
    const parsed = Number.parseInt(storage.getItem(freeAiCountKey(uid, day)) ?? '', 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

/** Record one more question for the account today; returns the new total. */
export function bumpFreeAiCount(
  uid: string,
  storage: FreeAiStorage | null = defaultStorage(),
  day?: Date,
): number {
  const next = readFreeAiCount(uid, storage, day) + 1;
  try {
    storage?.setItem(freeAiCountKey(uid, day), String(next));
  } catch {
    // Storage unavailable (private mode): the in-memory total still
    // lets the gate pull the widget after the cap within this page load.
  }
  return next;
}

export function freeAiLimitReached(
  uid: string,
  storage: FreeAiStorage | null = defaultStorage(),
  day?: Date,
): boolean {
  return readFreeAiCount(uid, storage, day) >= FREEAI_DAILY_LIMIT;
}
