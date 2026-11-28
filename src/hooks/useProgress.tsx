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
  EMPTY_PROGRESS, PROGRESS_KEY, award, dayKey, earnedAchievements, levelFor, liveStreak,
  parseProgress, recentPages, registerDay, visitPage,
  type Achievement, type ProgressState,
} from '../lib/progress';
import { findPage, hashKey } from '../lib/sitePages';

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
  const mounted = useRef(false);

  // Hydrate from storage, then count today.
  useEffect(() => {
    const stored = readStored();
    const { state: next, isNewDay } = registerDay(stored, dayKey());
    const withVisitXp = isNewDay
      ? award(next, 'dailyVisit')
      : next;
    setState(withVisitXp);
    writeStored(withVisitXp);
    mounted.current = true;
    // One-shot hydration. registerDay is idempotent within a day.
  }, []);

  // Record the page currently open (and every page change).
  const record = useCallback((hash: string) => {
    const key = hashKey(hash);
    const page = findPage(key);
    // Anchors and home are not "explored pages".
    if (!page) return;
    setState((prev) => {
      const { state: next, xpGain, unlocked } = visitPage(prev, page.id);
      if (next === prev) return prev;
      writeStored(next);
      if (xpGain) setLastGain(xpGain);
      if (unlocked.length) setFresh((f) => [...f, ...unlocked]);
      return next;
    });
  }, []);

  useEffect(() => {
    record(window.location.hash);
    const onChange = () => record(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, [record]);

  // A game or practice set finished.
  useEffect(() => {
    const onComplete = () => {
      setState((prev) => {
        const next = award(prev, 'complete');
        writeStored(next);
        setLastGain(25);
        return next;
      });
    };
    window.addEventListener(COMPLETE_EVENT, onComplete as EventListener);
    return () => window.removeEventListener(COMPLETE_EVENT, onComplete as EventListener);
  }, []);

  // Drop the "+5 XP" flash after a beat.
  useEffect(() => {
    if (!lastGain) return;
    const t = window.setTimeout(() => setLastGain(0), 2400);
    return () => window.clearTimeout(t);
  }, [lastGain]);

  const api = useMemo<ProgressApi>(() => ({
    state,
    streak: liveStreak(state),
    level: levelFor(state.xp),
    earned: earnedAchievements(state),
    fresh,
    clearFresh: () => setFresh([]),
    recents: recentPages(state, 3, currentPageId)
      .map((r) => ({ ...r, page: findPage(r.id) }))
      .filter((r) => r.page),
    lastGain,
  }), [state, fresh, currentPageId, lastGain]);

  return <ProgressContext.Provider value={api}>{children}</ProgressContext.Provider>;
}

/** Null outside the provider (tests, static page previews) — callers must
 *  render a neutral state rather than pretend there is progress. */
export function useProgress(): ProgressApi | null {
  return useContext(ProgressContext);
}
