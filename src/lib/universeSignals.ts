import { FIREBASE_PROJECT_ID } from './firebaseAuth';
import { findPage } from './sitePages';

export const CLASSROOM_CREATED_SIGNAL = 'cmc-classroom-created';
export const SECTOR_CHARTED_SIGNAL = 'cmc-sector-charted';
const hiddenSectors = new Map([['gep-isec', 'Research Labs'], ['library', 'Knowledge Vault'], ['announcements', 'Community Network']]);
export function chartedSector(route: unknown) {
  if (typeof route !== 'string' || findPage(route)?.id !== route) return null;
  const name = hiddenSectors.get(route);
  return name ? { route, name } : null;
}
export const SIGNAL_FRESH_MS = 20 * 60_000;
export const SIGNAL_FUTURE_SKEW_MS = 5 * 60_000;
const fields = ['drillsToday', 'drillsThisWeek', 'totalDrills', 'activeStudents', 'assignmentsWeek', 'updatedAt'] as const;
const masks = fields.map((field) => `mask.fieldPaths=${field}`).join('&');
export const UNIVERSE_SIGNAL_URL = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/ticker_stats/latest?${masks}`;

export interface UniverseSignal {
  drillsToday: number;
  drillsThisWeek?: number;
  totalDrills?: number;
  activeStudents: number;
  assignmentsWeek: number;
  updatedAt: number;
}

export function parseUniverseSignal(raw: unknown, now = Date.now()): UniverseSignal | null {
  const f = (raw as { fields?: Record<string, { integerValue?: unknown; timestampValue?: unknown; stringValue?: unknown }> } | null)?.fields;
  const time = f?.updatedAt?.timestampValue ?? f?.updatedAt?.stringValue;
  const updatedAt = typeof time === 'string' ? Date.parse(time) : NaN;
  if (!Number.isFinite(updatedAt) || now - updatedAt > SIGNAL_FRESH_MS || updatedAt > now + SIGNAL_FUTURE_SKEW_MS) return null;
  const count = (key: string) => {
    const value = f?.[key]?.integerValue;
    if (typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value))) return Number(value);
    return NaN;
  };
  const validInt = (n: number) => Number.isSafeInteger(n) && n >= 0;
  const drillsToday = count('drillsToday'), activeStudents = count('activeStudents'), assignmentsWeek = count('assignmentsWeek');
  if (![drillsToday, activeStudents, assignmentsWeek].every(validInt)) return null;
  const signal: UniverseSignal = { drillsToday, activeStudents, assignmentsWeek, updatedAt };
  if (f && 'drillsThisWeek' in f) {
    const drillsThisWeek = count('drillsThisWeek');
    if (!validInt(drillsThisWeek)) return null;
    signal.drillsThisWeek = drillsThisWeek;
  }
  if (f && 'totalDrills' in f) {
    const totalDrills = count('totalDrills');
    if (!validInt(totalDrills)) return null;
    signal.totalDrills = totalDrills;
  }
  return signal;
}

/** Only aggregate counters. Never falls back to reading student-level attempts. */
export async function fetchUniverseSignal(signal: AbortSignal) {
  const response = await fetch(UNIVERSE_SIGNAL_URL, { signal });
  return response.ok ? parseUniverseSignal(await response.json()) : null;
}
