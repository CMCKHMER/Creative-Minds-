// useProgress — persists the gamification layer and reacts to real navigation.
//
// The provider sits at the app root, so every page shares one record and one
// streak. It listens to:
//   · `hashchange`  — a page was opened (the site's whole routing model);
//   · `cmc-complete` — a game or practice set finished, dispatched by that
//                      component (see `rewardCompletion`).
//
// Everything is wrapped so a locked-down browser (private mode, storage
// disabled) degrades to an in-memory session instead of crashing the app.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  EMPTY_PROGRESS, PROGRESS_KEY, award, completeActivity, dayKey, earnedAchievements, knowledgeSummary, levelFor, liveStreak,
  newlyEarned, XP_REWARDS,
  parseProgress, recentPages, registerDay, visitPage,
  type Achievement, type ProgressState,
} from '../lib/progress';
import { reportUniverse } from '../lib/universeInteractions';
import { SPEAKING_PRACTICE } from '../lib/coreSearch';
import { crossHorizonGate, horizonStatus } from '../lib/eventHorizon';
import { TEACHER_COMMAND_CENTER_ROUTE, findPage, hashKey } from '../lib/sitePages';

/** Fired by a game/practice component when the learner actually finishes. */
export const COMPLETE_EVENT = 'cmc-complete';

/** Announce a completion from anywhere:
 *    window.dispatchEvent(new CustomEvent(COMPLETE_EVENT, { detail: { id: 'word-scramble' } }));
 *  The id is only used for de-duplication in the UI; XP is awarded once. */
export function rewardCompletion(id: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(COMPLETE_EVENT, { detail: { id } }));
}

function readStored(): ProgressState {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    return raw ? parseProgress(JSON.parse(raw)) : { ...EMPTY_PROGRESS };
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

function writeStored(state: ProgressState) {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable — the session still works in memory */
  }
}

export interface ProgressApi {
  state: ProgressState;
  knowledge: ReturnType<typeof knowledgeSummary>;
  horizon: ReturnType<typeof horizonStatus>;
  crossGate: (id: string) => void;
  recordDiscovery: (route: string) => void;
  /** Streak as of now (0 if a day was missed). */
  streak: number;
  level: ReturnType<typeof levelFor>;
  earned: Achievement[];
  /** Achievements unlocked since the page loaded — for a one-off celebration. */
  fresh: Achievement[];
  /** Dismiss the celebration. */
  clearFresh: () => void;
  /** The page the learner most recently opened that is not the current one. */
  recents: { id: string; at: number; page: ReturnType<typeof findPage> }[];
  /** XP awarded by the latest action, for a "+5 XP" flash. */
  lastGain: number;
}

const ProgressContext = createContext<ProgressApi | null>(null);

export function ProgressProvider({ children, currentPageId }: { children: ReactNode; currentPageId?: string }) {
  const [state, setState] = useState<ProgressState>({ ...EMPTY_PROGRESS });
  const [fresh, setFresh] = useState<Achievement[]>([]);
  const [lastGain, setLastGain] = useState(0);
  const latest = useRef(state);
  const commit = useCallback((next: ProgressState, before = latest.current) => {
    const today = dayKey();
    const previousGate = horizonStatus(before, today);
    const nextGate = horizonStatus(next, today);
    latest.current = next;
    setState(next);
    writeStored(next);
    if (nextGate.ready && nextGate.gate && (!previousGate.ready || previousGate.gate?.id !== nextGate.gate.id)) {
      reportUniverse('destination_unlocked', `horizon-${nextGate.gate.id}`, 'expedition');
    }
  }, []);

  // Hydrate from storage, then count today.
  useEffect(() => {
    const stored = readStored();
    const { state: next, isNewDay } = registerDay(stored, dayKey());
    const withVisitXp = isNewDay
      ? award(next, 'dailyVisit')
      : next;
    commit(withVisitXp, stored);
    // One-shot hydration. registerDay is idempotent within a day.
  }, [commit]);

  // Record the page currently open (and every page change).
  const record = useCallback((hash: string) => {
    const key = hashKey(hash);
    const page = findPage(key.startsWith('library/') ? 'library' : key);
    // Anchors and home are not "explored pages".
    const id = page?.id ?? (key === TEACHER_COMMAND_CENTER_ROUTE || key === SPEAKING_PRACTICE.id ? key : null);
    if (!id) return;
    const { state: next, xpGain, unlocked } = visitPage(latest.current, id);
    commit(next);
    if (xpGain) setLastGain(xpGain);
    unlocked.forEach(({ id }) => reportUniverse('achievement_unlocked', id, 'progress'));
    if (unlocked.length) setFresh((f) => [...f, ...unlocked]);
  }, [commit]);

  useEffect(() => {
    record(window.location.hash);
    const onChange = () => record(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, [record]);

  // A game or practice set finished.
  useEffect(() => {
    const onComplete = (event: Event) => {
      const id = (event as CustomEvent<{ id?: unknown }>).detail?.id;
      const next = completeActivity(latest.current, id);
      if (next === latest.current) return;
      const unlocked = newlyEarned(next, next.achievements);
      commit({ ...next, achievements: [...next.achievements, ...unlocked.map((item) => item.id)] });
      unlocked.forEach(({ id }) => reportUniverse('achievement_unlocked', id, 'progress'));
      if (unlocked.length) setFresh((f) => [...f, ...unlocked]);
      setLastGain(XP_REWARDS.complete);
    };
    window.addEventListener(COMPLETE_EVENT, onComplete);
    return () => window.removeEventListener(COMPLETE_EVENT, onComplete);
  }, [commit]);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== PROGRESS_KEY && event.key !== null) return;
      latest.current = readStored();
      setState(latest.current);
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const crossGate = useCallback((id: string) => {
    const next = crossHorizonGate(latest.current, id, dayKey());
    if (next === latest.current) return;
    const unlocked = newlyEarned(next, next.achievements);
    commit({ ...next, achievements: [...next.achievements, ...unlocked.map((item) => item.id)] });
    reportUniverse('destination_entered', `horizon-${id}`, 'expedition');
    if (horizonStatus(next, dayKey()).unlocked) reportUniverse('destination_unlocked', 'last-light', 'expedition');
    unlocked.forEach(({ id: achievement }) => reportUniverse('achievement_unlocked', achievement, 'progress'));
    if (unlocked.length) setFresh((current) => [...current, ...unlocked]);
  }, [commit]);

  // Drop the "+5 XP" flash after a beat.
  useEffect(() => {
    if (!lastGain) return;
    const t = window.setTimeout(() => setLastGain(0), 2400);
    return () => window.clearTimeout(t);
  }, [lastGain]);

  const api = useMemo<ProgressApi>(() => ({
    state,
    knowledge: knowledgeSummary(state),
    horizon: horizonStatus(state, dayKey()),
    crossGate,
    recordDiscovery: record,
    streak: liveStreak(state),
    level: levelFor(state.xp),
    earned: earnedAchievements(state),
    fresh,
    clearFresh: () => setFresh([]),
    recents: recentPages(state, 3, currentPageId)
      .map((r) => ({ ...r, page: findPage(r.id) }))
      .filter((r) => r.page),
    lastGain,
  }), [state, fresh, currentPageId, lastGain, record, crossGate]);

  return <ProgressContext.Provider value={api}>{children}</ProgressContext.Provider>;
}

/** Null outside the provider (tests, static page previews) — callers must
 *  render a neutral state rather than pretend there is progress. */
export function useProgress(): ProgressApi | null {
  return useContext(ProgressContext);
}
