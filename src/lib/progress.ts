// Progress, streaks and achievements — the gamification layer.
//
// Deliberately honest: there is no server-side XP economy here, and inventing
// one that disagrees with the Firebase records would be worse than none. What
// this module does is turn the things a learner *actually did on this device*
// — pages opened, a game finished, a mock test started — into a small, local,
// legible record of momentum. Nothing leaves the browser; clearing storage
// resets it; it can unlock optional expedition content, but never role access.
//
// Design rules:
//   · a day counts once (opening nine pages is one day, not nine);
//   · the streak only advances on *consecutive* local days, and a missed day
//     ends it rather than silently "repairing" — a streak you cannot lose is
//     not a streak;
//   · XP is monotonic and never subtracted, so the number on screen cannot
//     go down and confuse someone mid-week;
//   · every write is defensive: a corrupt or hand-edited record falls back to
//     a fresh one instead of throwing.
//
// Pure functions only — no DOM, no React — so the maths is testable and the
// hook that persists it stays a thin shell.

import { HORIZON_GATES, readCrossings, type HorizonGateId } from './eventHorizon';

/** localStorage key. Versioned so a shape change can be migrated. */
export const PROGRESS_KEY = 'cmc-progress-v1';

/** XP awarded per kind of action. Small numbers: a week of use should feel
 *  like progress, not like an idle clicker. */
export const XP_REWARDS = {
  /** First visit in a day — the daily check-in. */
  dailyVisit: 10,
  /** A page, game or test actually opened. */
  explore: 5,
  /** A game or practice set completed (reported by the component). */
  complete: 25,
} as const;

export type ActionKind = keyof typeof XP_REWARDS;

export interface ProgressState {
  /** Total XP, monotonic. */
  xp: number;
  /** Local calendar days (YYYY-MM-DD) on which anything was opened. */
  days: string[];
  /** Consecutive days ending today, derived — stored so the UI need not
   *  recompute a year of dates on every render. */
  streak: number;
  /** Page ids opened, in first-seen order. Drives achievements + recents. */
  seen: string[];
  /** Last time each page was opened (ms). Drives "continue learning". */
  lastSeen: Record<string, number>;
  /** Achievement ids already granted. */
  achievements: string[];
  /** Stable IDs of learning activities completed on this device. */
  completed: string[];
  horizonCrossings: HorizonGateId[];
  /** Last day a visit was counted, so a reload does not farm XP. */
  lastDay: string;
}

export const EMPTY_PROGRESS: ProgressState = {
  xp: 0,
  days: [],
  streak: 0,
  seen: [],
  lastSeen: {},
  achievements: [],
  completed: [],
  horizonCrossings: [],
  lastDay: '',
};

/** Local calendar day, `YYYY-MM-DD`. Local — not UTC — because a streak is a
 *  human thing and should break at the user's midnight, not Greenwich's. */
export function dayKey(at: Date = new Date()): string {
  const y = at.getFullYear();
  const m = String(at.getMonth() + 1).padStart(2, '0');
  const d = String(at.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Whole days between two `YYYY-MM-DD` keys (b − a). Negative if b precedes a. */
export function daysBetween(a: string, b: string): number {
  const parse = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    if (!y || !m || !d) return NaN;
    return Date.UTC(y, m - 1, d);
  };
  const ta = parse(a);
  const tb = parse(b);
  if (!Number.isFinite(ta) || !Number.isFinite(tb)) return NaN;
  return Math.round((tb - ta) / 86_400_000);
}

/**
 * Register a day. Returns the new streak and whether the day was new.
 *
 *   same day again        → no change (a reload is not a visit)
 *   yesterday             → streak + 1
 *   any longer gap        → streak restarts at 1
 *   first ever            → 1
 */
export function registerDay(state: ProgressState, day: string): { state: ProgressState; isNewDay: boolean; streak: number } {
  if (state.lastDay === day) return { state, isNewDay: false, streak: state.streak };

  const gap = state.lastDay ? daysBetween(state.lastDay, day) : NaN;
  let streak: number;
  if (!state.lastDay) streak = 1;
  else if (gap === 1) streak = state.streak + 1;
  else if (gap === 0) streak = state.streak; // clock moved back over a boundary
  else streak = 1;

  const days = state.days.includes(day) ? state.days : [...state.days, day].slice(-400);
  return {
    state: { ...state, days, lastDay: day, streak },
    isNewDay: true,
    streak,
  };
}

/** Current streak as of `today`, without mutating. A streak shown as 5 on
 *  Monday must read 0 on Wednesday if Tuesday was missed. */
export function liveStreak(state: ProgressState, today: string = dayKey()): number {
  if (!state.lastDay) return 0;
  const gap = daysBetween(state.lastDay, today);
  if (!Number.isFinite(gap)) return 0;
  if (gap === 0 || gap === 1) return state.streak;
  return 0;
}

export interface Achievement {
  id: string;
  title: string;
  /** Why it was earned — shown as the badge tooltip. */
  hint: string;
  /** Emoji-free: a lucide icon name resolved by the component. */
  icon: 'sparkles' | 'compass' | 'flame' | 'rocket' | 'trophy' | 'book';
  /** Test against the current state. */
  earned: (state: ProgressState) => boolean;
}

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'first-step', title: 'First step', hint: 'Open your first page', icon: 'sparkles',
    earned: (s) => s.seen.length >= 1 },
  { id: 'explorer', title: 'Explorer', hint: 'Open 5 different pages', icon: 'compass',
    earned: (s) => s.seen.length >= 5 },
  { id: 'cartographer', title: 'Cartographer', hint: 'Open 12 different pages', icon: 'book',
    earned: (s) => s.seen.length >= 12 },
  { id: 'streak-3', title: 'Warming up', hint: 'Visit 3 days in a row', icon: 'flame',
    earned: (s) => s.streak >= 3 },
  { id: 'streak-7', title: 'Week strong', hint: 'Visit 7 days in a row', icon: 'flame',
    earned: (s) => s.streak >= 7 },
  { id: 'xp-100', title: 'Getting real', hint: 'Collect 100 Knowledge Energy', icon: 'rocket',
    earned: (s) => s.xp >= 100 },
  { id: 'horizon-pathfinder', title: 'Beyond the Event Horizon', hint: 'Cross all three black holes on the Event Horizon expedition', icon: 'trophy',
    earned: (s) => readCrossings(s.horizonCrossings).length === HORIZON_GATES.length },
  { id: 'xp-500', title: 'Deep in it', hint: 'Collect 500 Knowledge Energy', icon: 'trophy',
    earned: (s) => s.xp >= 500 },
] as const;

/** Every achievement the state satisfies, in declaration order. */
export function earnedAchievements(state: ProgressState): Achievement[] {
  return ACHIEVEMENTS.filter((a) => a.earned(state));
}

/** The achievements newly satisfied since `already`, so the UI can celebrate
 *  exactly once instead of re-announcing the whole shelf. */
export function newlyEarned(state: ProgressState, already: readonly string[]): Achievement[] {
  const have = new Set(already);
  return earnedAchievements(state).filter((a) => !have.has(a.id));
}

export interface LevelInfo {
  /** 1-based. */
  level: number;
  /** Title shown next to the number. */
  title: string;
  /** XP at which this level began. */
  floor: number;
  /** XP needed for the next level (Infinity at the top). */
  ceiling: number;
  /** 0…1 progress through the current level. */
  progress: number;
}

/** Level floors. Level n needs a little more each time, but stays reachable:
 *  a curious visitor reaches level 2 on their first evening. */
export const LEVEL_FLOORS: readonly { floor: number; title: string }[] = [
  { floor: 0, title: 'Visitor' },
  { floor: 60, title: 'Explorer' },
  { floor: 180, title: 'Regular' },
  { floor: 400, title: 'Scholar' },
  { floor: 750, title: 'Teacher' },
  { floor: 1200, title: 'Mentor' },
] as const;

export function levelFor(xp: number): LevelInfo {
  const safe = Number.isFinite(xp) ? Math.max(0, xp) : 0;
  let index = 0;
  for (let i = 0; i < LEVEL_FLOORS.length; i++) {
    if (safe >= LEVEL_FLOORS[i].floor) index = i;
  }
  const floor = LEVEL_FLOORS[index].floor;
  const next = LEVEL_FLOORS[index + 1];
  const ceiling = next ? next.floor : Infinity;
  const progress = Number.isFinite(ceiling) && ceiling > floor
    ? Math.min(1, Math.max(0, (safe - floor) / (ceiling - floor)))
    : 1;
  return { level: index + 1, title: LEVEL_FLOORS[index].title, floor, ceiling, progress };
}

/** Award XP, returning the same object when nothing was earned so a caller
 *  can skip a state write (and a localStorage write) cheaply. */
export function award(state: ProgressState, kind: ActionKind): ProgressState {
  const gain = XP_REWARDS[kind];
  if (!gain) return state;
  return { ...state, xp: state.xp + gain };
}

const ACTIVITY_ID = /^[a-z0-9][a-z0-9:_-]{0,79}$/;

/** A completion is rewarded once per activity, not per result-screen render. */
export function completeActivity(state: ProgressState, id: unknown): ProgressState {
  if (typeof id !== 'string' || !ACTIVITY_ID.test(id) || state.completed.includes(id)) return state;
  return { ...award(state, 'complete'), completed: [...state.completed, id] };
}

export function knowledgeSummary(state: ProgressState) {
  const level = levelFor(state.xp).level;
  return {
    energy: state.xp,
    intelligence: state.completed.length * 100,
    rank: ['Cadet', 'Pathfinder', 'Navigator', 'Scholar', 'Architect', 'Luminary'][level - 1],
    discovery: new Set(state.seen).size,
  };
}

/**
 * Record that a page was opened: XP once per page id, a timestamp for
 * "continue learning", and the new achievements it unlocked.
 */
export function visitPage(
  state: ProgressState,
  pageId: string,
  at: number = Date.now(),
): { state: ProgressState; xpGain: number; unlocked: Achievement[] } {
  const first = !state.seen.includes(pageId);
  let next: ProgressState = first
    ? { ...state, seen: [...state.seen, pageId].slice(-200) }
    : state;
  next = { ...next, lastSeen: { ...next.lastSeen, [pageId]: at } };
  const xpGain = first ? XP_REWARDS.explore : 0;
  if (xpGain) next = { ...next, xp: next.xp + xpGain };
  const unlocked = newlyEarned(next, next.achievements);
  if (unlocked.length) {
    next = { ...next, achievements: [...next.achievements, ...unlocked.map((a) => a.id)] };
  }
  return { state: next, xpGain, unlocked };
}

/** Most recently opened pages, newest first, excluding the one being viewed. */
export function recentPages(state: ProgressState, limit = 3, exclude?: string): { id: string; at: number }[] {
  return Object.entries(state.lastSeen)
    .filter(([id]) => id !== exclude)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id, at]) => ({ id, at }));
}

/** Parse whatever is in storage into a valid state. Never throws. */
export function parseProgress(raw: unknown): ProgressState {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_PROGRESS };
  const o = raw as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : 0);
  const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  const seen = strs(o.seen);
  const seenSet = new Set(seen);
  const lastSeen: Record<string, number> = {};
  if (o.lastSeen && typeof o.lastSeen === 'object') {
    for (const [k, v] of Object.entries(o.lastSeen as Record<string, unknown>)) {
      if (seenSet.has(k) && typeof v === 'number' && Number.isFinite(v)) lastSeen[k] = v;
    }
  }
  return {
    xp: num(o.xp),
    days: strs(o.days).slice(-400),
    streak: num(o.streak),
    seen,
    lastSeen,
    achievements: strs(o.achievements),
    completed: [...new Set(strs(o.completed).filter((id) => ACTIVITY_ID.test(id)))],
    horizonCrossings: readCrossings(o.horizonCrossings),
    lastDay: typeof o.lastDay === 'string' ? o.lastDay : '',
  };
}
