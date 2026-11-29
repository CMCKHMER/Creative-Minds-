// Live signals for the knowledge galaxy.
//
// The galaxy shows two things that are supposed to look "live": a heat map of
// what learners are working on, and small pulses on the map when results land.
// Both must be real. This site has a public results feed
// (`src/lib/biweeklyScores.ts` → `drill_attempts`), so that is the only source
// either one reads.
//
// The rule this module exists to enforce: **an empty feed means an empty heat
// map.** No placeholder hotspots, no synthetic pings. A learner who has just
// opened the map should never see a fire where nobody has been. When the feed
// is unavailable the galaxy says "no live activity yet" and the map is calm —
// which is the truth.
//
// Everything here is defensive: a slow or blocked network must not stop the
// map rendering, so every failure resolves to an empty signal.

import { fetchBiweeklyAttempts } from './biweeklyScores';
import {
  heatByPage,
  pageForAttempt,
  type AttemptLike,
  type HeatEntry,
} from './knowledgeGalaxy';

export interface GalaxySignals {
  /** Per-page traffic from the public results feed. Empty when unavailable. */
  heat: Map<string, HeatEntry>;
  /** The most recent recorded results, newest first — the activity feed. */
  recent: Array<{ pageId: string; at: number }>;
  /** Total results seen in this fetch, for an honest "N results today" line. */
  total: number;
}

export const EMPTY_SIGNALS: GalaxySignals = { heat: new Map(), recent: [], total: 0 };

/** How long a cached signal stays fresh. One read per five minutes is plenty
 *  for a map that is a summary, not a dashboard, and keeps the public
 *  Firestore read count negligible on a shared project. */
export const SIGNALS_TTL_MS = 5 * 60_000;

let cache: { at: number; signals: GalaxySignals } | null = null;
let inflight: Promise<GalaxySignals> | null = null;

/** Turn a results feed into map signals. Pure, so the mapping is testable
 *  without a network (see src/tests/knowledgeGalaxy.test.ts). */
export function signalsFromAttempts(attempts: ReadonlyArray<AttemptLike & { submittedAt?: string }>): GalaxySignals {
  const heat = heatByPage(attempts);
  const recent: Array<{ pageId: string; at: number }> = [];
  for (const attempt of attempts) {
    const pageId = pageForAttempt(attempt);
    if (!pageId) continue;
    const at = attempt.submittedAt ? Date.parse(attempt.submittedAt) : NaN;
    if (Number.isFinite(at)) recent.push({ pageId, at });
  }
  recent.sort((a, b) => b.at - a.at);
  return { heat, recent: recent.slice(0, 12), total: attempts.length };
}

/**
 * Load the signs of life, cached for five minutes.
 *
 * Never throws: a failed fetch resolves to an empty signal, and the map shows
 * no hotspots rather than stale or invented ones. Concurrent callers share one
 * request.
 */
export async function loadGalaxySignals(now: number = Date.now()): Promise<GalaxySignals> {
  if (cache && now - cache.at < SIGNALS_TTL_MS) return cache.signals;
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const attempts = await fetchBiweeklyAttempts();
      const signals = signalsFromAttempts(attempts);
      cache = { at: Date.now(), signals };
      return signals;
    } catch {
      // Offline, blocked, or the project is closed to public reads. The map
      // works; it just has nothing live to say.
      const empty = EMPTY_SIGNALS;
      cache = { at: Date.now(), signals: empty };
      return empty;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

/** Test seam: forget the cache. */
export function resetGalaxySignals() {
  cache = null;
  inflight = null;
}
