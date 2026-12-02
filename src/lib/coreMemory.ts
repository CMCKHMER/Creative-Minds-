import { MINI_MOCK_SKILLS } from '../data/miniMockTest';
import { ACHIEVEMENTS } from './progress';
import { knownArtifact, knownDestination, knownRoute, memoryPathway, practiceSkills, readUniverseMemory } from './coreMemoryCatalog';
import { subscribeCoreInteractions, takeStandaloneInteractions, type RecordedInteraction } from './universeInteractions';

export type MemoryOwner = `${'firebase' | 'supabase'}:${string}`;
export type MemoryScope = MemoryOwner | null | undefined; // guest | unresolved (capture paused)
export type Evidence = { id: string; count: number };
export type SearchMemory = { topic: string | null; at: number };
export type PracticeResult = { id: string; correct: number; total: number; answered: number; at: number };
type PrivateResult = PracticeResult & { practiced: readonly string[]; review: readonly string[] };
export type RecommendationFeedback = { type: 'PRACTICE' | 'EXPLORE' | 'REVIEW' | 'CREATE'; destination: string; context: string | null; at: number; response: 'helpful' | 'not-for-me' };
type RecommendationMemory = { id: string; feedback: 'accepted' | 'dismissed'; at: number };
type LearningActivity = { id: string; phase: 'started' | 'finished'; at: number };
type Trail = {
  currentDestination: string | null; previousDestination: string | null; recentDestinations: string[]; recentSelections: string[];
  recentArrivals: { id: string; at: number }[]; recentSearches: SearchMemory[]; recentLearningActivities: LearningActivity[]; currentTask: string | null;
  recentRecommendations: RecommendationMemory[]; observedAchievements: string[]; observedWorldUnlocks: string[];
};
type Profile = {
  visits: Evidence[]; completed: Evidence[]; accepted: Evidence[]; dismissed: Evidence[];
  artifacts: string[]; unlocks: string[]; results: PracticeResult[]; feedback: RecommendationFeedback[];
};
const LIMIT = 96, RECENT = 16;
export const CORE_MEMORY_SESSION_KEY = 'cmc-core-memory-session-v1';
export const CORE_MEMORY_ACCOUNT_PREFIX = 'cmc-core-memory-account-v1:';
const emptyTrail = (): Trail => ({ currentDestination: null, previousDestination: null, recentDestinations: [], recentSelections: [], recentArrivals: [], recentSearches: [], recentLearningActivities: [], currentTask: null, recentRecommendations: [], observedAchievements: [], observedWorldUnlocks: [] });
const emptyProfile = (): Profile => ({ visits: [], completed: [], accepted: [], dismissed: [], artifacts: [], unlocks: [], results: [], feedback: [] });
const machineId = (id: unknown): id is string => typeof id === 'string' && /^[a-z0-9][a-z0-9:_-]{0,79}$/.test(id);
const activityId = (id: unknown): id is string => machineId(id) && (/^(game|workbook|practice):/.test(id) || id === 'toefl-mini-test' || Object.prototype.hasOwnProperty.call(practiceSkills, id));
const achievementId = (id: string) => ACHIEVEMENTS.some((item) => item.id === id);
const recommendationId = (id: string) => knownRoute(id) || id.startsWith('survey:') && typeof window !== 'undefined' && window.CMCGalaxy?.worlds.some(({ signal }) => signal === id.slice(7)) === true;
const unlockId = (id: string) => knownDestination(id) || id === 'last-light';
const prepend = <T,>(items: readonly T[], item: T, limit = RECENT): T[] => [item, ...items].slice(0, limit);
const add = (items: string[], id: string) => prepend(items.filter((item) => item !== id), id, LIMIT);
const increment = (items: Evidence[], id: string) => prepend(items.filter((item) => item.id !== id), {
  id, count: Math.min(100_000, (items.find((item) => item.id === id)?.count ?? 0) + 1),
}, LIMIT);
const record = (value: unknown): Record<string, unknown> => value && typeof value === 'object' ? value as Record<string, unknown> : {};
const list = (value: unknown, limit: number): unknown[] => Array.isArray(value) ? value.slice(0, limit) : [];
const time = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
function ids(value: unknown, valid: (id: string) => boolean, limit = LIMIT) {
  return [...new Set(list(value, limit).filter((id): id is string => machineId(id) && valid(id)))];
}
function evidence(value: unknown, valid: (id: string) => boolean) {
  const clean: Evidence[] = [];
  for (const item of list(value, LIMIT)) {
    const { id, count } = record(item);
    if (machineId(id) && valid(id) && time(count) && count > 0 && count <= 100_000 && !clean.some((row) => row.id === id)) clean.push({ id, count });
  }
  return clean;
}
function result(value: unknown): PracticeResult | null {
  const { id, correct, total, answered, at } = record(value);
  return activityId(id) && time(correct) && time(total) && time(answered) && time(at) && total > 0 && total <= 1000 && correct <= answered && answered <= total
    ? { id, correct, total, answered, at } : null;
}
function feedbackRecord(value: unknown): RecommendationFeedback | null {
  const { type, destination, context, at, response } = record(value);
  if ((type !== 'PRACTICE' && type !== 'EXPLORE' && type !== 'REVIEW' && type !== 'CREATE') ||
      !machineId(destination) || !knownRoute(destination) || destination === 'toefl-ibt-exam' ||
      !(context === null || (machineId(context) && knownDestination(context))) || !time(at) ||
      (response !== 'helpful' && response !== 'not-for-me')) return null;
  return { type, destination, context, at, response };
}
function readProfile(value: unknown): Profile {
  const row = record(value);
  return {
    feedback: list(row.feedback, 32).flatMap((item) => { const clean = feedbackRecord(item); return clean ? [clean] : []; }),
    visits: evidence(row.visits, knownRoute), completed: evidence(row.completed, activityId),
    accepted: evidence(row.accepted, recommendationId), dismissed: evidence(row.dismissed, recommendationId),
    artifacts: ids(row.artifacts, knownArtifact), unlocks: ids(row.unlocks, knownRoute),
    results: list(row.results, LIMIT).flatMap((value) => {
      const score = result(value);
      return score && score.id.startsWith('game:') && Object.prototype.hasOwnProperty.call(practiceSkills, score.id) ? [score] : [];
    }),
  };
}
function readTrail(value: unknown): Trail {
  const row = record(value);
  const destination = (id: unknown) => machineId(id) && knownDestination(id) ? id : null;
  return {
    currentDestination: destination(row.currentDestination), previousDestination: destination(row.previousDestination),
    recentDestinations: ids(row.recentDestinations, knownRoute, RECENT),
    recentArrivals: list(row.recentArrivals, RECENT).flatMap((value) => { const { id, at } = record(value); return machineId(id) && knownRoute(id) && time(at) ? [{ id, at }] : []; }),
    recentSelections: list(row.recentSelections, RECENT).filter((id): id is string => machineId(id) && (knownDestination(id) || id === 'dark-matter-planet')),
    recentSearches: list(row.recentSearches, RECENT).flatMap((value) => {
      const { topic, at } = record(value);
      return time(at) ? [{ topic: machineId(topic) && knownRoute(topic) ? topic : null, at }] : [];
    }),
    recentLearningActivities: list(row.recentLearningActivities, RECENT).flatMap((value) => {
      const { id, phase, at } = record(value);
      return activityId(id) && (phase === 'started' || phase === 'finished') && time(at) ? [{ id, phase, at }] : [];
    }),
    recentRecommendations: list(row.recentRecommendations, RECENT).flatMap((value) => {
      const { id, feedback, at } = record(value);
      return machineId(id) && recommendationId(id) && (feedback === 'accepted' || feedback === 'dismissed') && time(at) ? [{ id, feedback, at }] : [];
    }),
    // Tasks are live UI state; a reload does not prove a task resumed.
    currentTask: null, observedAchievements: ids(row.observedAchievements, achievementId), observedWorldUnlocks: ids(row.observedWorldUnlocks, unlockId),
  };
}
const ranked = (rows: Evidence[]) => rows.filter(({ count }) => count >= 2).sort((a, b) => b.count - a.count).slice(0, RECENT);
const known = <T,>(values: T[]): readonly T[] | null => values.length ? values : null;
function readonlySnapshot<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const entry of Object.values(value)) readonlySnapshot(entry);
    Object.freeze(value);
  }
  return value;
}
function summarize(trail: Trail, profile: Profile, privateResults: PrivateResult[], scope: MemoryScope) {
  const practiced = new Set(profile.completed.flatMap(({ id }) => practiceSkills[id] ?? []));
  // A topic is suggested for review only if the latest measured result still has misses.
  const review = profile.results.flatMap(({ id, correct, answered }) => correct < answered ? practiceSkills[id] ?? [] : []);
  privateResults.forEach(({ practiced: skills }) => skills.forEach((skill) => practiced.add(skill)));
  const latestPrivate = privateResults[0];
  const worlds = new Map<string, number>();
  for (const { id, count } of profile.visits) {
    const world = memoryPathway(id);
    if (world) worlds.set(world, (worlds.get(world) ?? 0) + count);
  }
  const repeatedWorlds = ranked([...worlds].map(([id, count]) => ({ id, count })));
  const repeatedRoutes = ranked(profile.visits);
  const repeatedActivities = ranked(profile.completed);
  return readonlySnapshot({
    session: { ...trail, currentPathway: trail.currentDestination ? memoryPathway(trail.currentDestination) : null, privateResults: known(privateResults) },
    learning: {
      persistence: scope === undefined ? 'unresolved' : scope === null ? 'session' : 'device-account',
      completedActivities: known(profile.completed),
      progress: profile.completed.length ? { distinctActivitiesCompleted: profile.completed.length } : null,
      assessmentPerformance: known([...privateResults.map((score) => ({ ...score, retention: 'tab-only' as const })), ...profile.results.map((score) => ({ ...score, retention: 'device-account' as const }))]), skillsPracticed: known([...practiced]),
      skillsNeedingPractice: known([...new Set([...review, ...(latestPrivate?.review ?? [])])]),
      achievements: known(trail.observedAchievements.map((id) => ({ id, origin: 'device-observation' as const }))),
      worldsUnlocked: known([...new Set([...profile.unlocks, ...trail.observedWorldUnlocks])]), artifactsDiscovered: known(profile.artifacts),
    },
    preferences: {
      feedback: known(profile.feedback),
      frequentlyVisitedWorlds: known(repeatedWorlds), contentRevisited: known(repeatedRoutes.map(({ id }) => id)),
      preferredLearningActivities: known(repeatedActivities), recommendationsAccepted: known(profile.accepted),
      recommendationsDismissed: known(profile.dismissed),
      apparentInterests: known([...new Set([...repeatedWorlds.map(({ id }) => id), ...repeatedActivities.flatMap(({ id }) => practiceSkills[id] ?? [])])]),
    },
  });
}
export type CoreMemorySnapshot = ReturnType<typeof summarize>;

interface MemoryIO {
  read: (area: 'session' | 'local', key: string) => unknown;
  write: (area: 'session' | 'local', key: string, value: unknown) => void;
  now: () => number;
}
export function createCoreMemory(io: MemoryIO) {
  let scope: MemoryScope = undefined;
  let initialized = false;
  let trail = emptyTrail(), profile = emptyProfile(), privateResults: PrivateResult[] = [];
  let snapshot = summarize(trail, profile, privateResults, scope);
  let taskToken: object | null = null;
  let identity = {};
  const listeners = new Set<() => void>();
  const key = () => typeof scope === 'string' ? CORE_MEMORY_ACCOUNT_PREFIX + scope : null;
  function read(area: 'session' | 'local', id: string) { try { return io.read(area, id); } catch { return undefined; } }
  function write(area: 'session' | 'local', id: string, data: unknown) { try { io.write(area, id, data); } catch { /* browser storage can be unavailable */ } }
  function publish(saveSession = true) {
    if (saveSession && scope !== undefined) write('session', CORE_MEMORY_SESSION_KEY, { owner: scope, trail: { ...trail, currentTask: null }, guest: scope === null ? profile : null });
    snapshot = summarize(trail, profile, privateResults, scope);
    listeners.forEach((listen) => listen());
  }
  function updateProfile(updater: (current: Profile) => Profile) {
    const accountKey = key();
    const saved = accountKey && read('local', accountKey);
    profile = updater(saved ? readProfile(saved) : profile);
    if (accountKey) write('local', accountKey, profile);
  }
  function setScope(next: MemoryScope) {
    if (scope === next) return;
    const saved = !initialized && next !== undefined ? record(read('session', CORE_MEMORY_SESSION_KEY)) : {};
    scope = next;
    identity = {};
    trail = saved.owner === next ? readTrail(saved.trail) : emptyTrail();
    const accountKey = key();
    profile = accountKey ? readProfile(read('local', accountKey)) : saved.owner === null && next === null ? readProfile(saved.guest) : emptyProfile();
    privateResults = [];
    taskToken = null;
    if (next !== undefined) initialized = true;
    // Clear the previous tab owner immediately, including when auth is unresolved.
    if (next === undefined) write('session', CORE_MEMORY_SESSION_KEY, null);
    publish();
  }
  function arrive(id: string | null) {
    if (scope === undefined || (id !== null && !knownDestination(id)) || trail.currentDestination === id) return;
    trail = { ...trail, currentDestination: id, previousDestination: trail.currentDestination ?? trail.previousDestination,
      recentDestinations: id && knownRoute(id) ? prepend(trail.recentDestinations.filter((prior) => prior !== id), id) : trail.recentDestinations,
      recentArrivals: id && knownRoute(id) ? prepend(trail.recentArrivals, { id, at: io.now() }) : trail.recentArrivals, currentTask: null };
    taskToken = null;
    if (id && knownRoute(id)) updateProfile((p) => ({ ...p, visits: increment(p.visits, id) }));
    publish();
  }
  function activity(id: string, phase: LearningActivity['phase'], at: number) {
    const last = trail.recentLearningActivities[0];
    if (last?.id === id && last.phase === phase && Math.abs(at - last.at) < 250) {
      if (phase === 'started' && trail.currentTask !== id) {
        trail = { ...trail, currentTask: id };
        publish();
      }
      return;
    }
    trail = { ...trail, recentLearningActivities: prepend(trail.recentLearningActivities, { id, phase, at }),
      currentTask: phase === 'started' ? id : trail.currentTask === id ? null : trail.currentTask };
    if (phase === 'finished') updateProfile((p) => ({ ...p, completed: increment(p.completed, id) }));
    publish();
  }
  function observe({ type, target: id, at, source }: RecordedInteraction) {
    if (scope === undefined || !machineId(id) || !time(at)) return;
    if (type === 'destination_entered') { arrive(id); return; }
    if (type === 'destination_locked' && source === 'app') { arrive(null); return; }
    if (type === 'destination_selected' && (knownDestination(id) || id === 'dark-matter-planet')) {
      trail = { ...trail, recentSelections: prepend(trail.recentSelections, id) };
    } else if (type === 'lesson_started' && activityId(id)) { activity(id, 'started', at); return; }
    else if ((type === 'lesson_completed' || type === 'assessment_completed') && activityId(id)) { activity(id, 'finished', at); return; }
    else if (type === 'artifact_discovered' && knownArtifact(id)) updateProfile((p) => ({ ...p, artifacts: add(p.artifacts, id) }));
    else if (type === 'achievement_unlocked' && achievementId(id)) trail = { ...trail, observedAchievements: add(trail.observedAchievements, id) };
    else if (type === 'destination_unlocked' && unlockId(id)) {
      // Historical survey discoveries belong to the observer. Permission and device-wide XP never become personal grants.
      if (source === 'map' && knownRoute(id)) updateProfile((p) => ({ ...p, unlocks: add(p.unlocks, id) }));
      else trail = { ...trail, observedWorldUnlocks: add(trail.observedWorldUnlocks, id) };
    } else if ((type === 'recommendation_accepted' || type === 'recommendation_dismissed') && recommendationId(id)) {
      const field = type === 'recommendation_accepted' ? 'accepted' : 'dismissed';
      trail = { ...trail, recentRecommendations: prepend(trail.recentRecommendations, { id, feedback: field, at }) };
      updateProfile((p) => ({ ...p, [field]: increment(p[field], id) }));
    } else return;
    publish();
  }
  return {
    setScope, arrive, observe,
    getScope: () => scope,
    captureIdentity(expected?: MemoryOwner) {
      const captured = identity;
      const allowed = scope !== undefined && (!expected || scope === expected);
      return () => allowed && captured === identity;
    },
    refreshAccount(id: string | null) {
      const accountKey = key();
      if (!accountKey || (id && id !== accountKey)) return;
      const saved = read('local', accountKey);
      if (saved === undefined) return;
      profile = readProfile(saved);
      publish(false);
    },
    recordRecommendationFeedback(input: Omit<RecommendationFeedback, 'at'>, identityValid: () => boolean) {
      if (scope === undefined || !identityValid()) return false;
      const feedback = feedbackRecord({ ...input, at: io.now() });
      if (!feedback) return false;
      updateProfile((p) => ({ ...p, feedback: prepend(p.feedback, feedback, 32) }));
      publish();
      return true;
    },
    recordSearch(topic: string | null) {
      if (scope === undefined) return;
      trail = { ...trail, recentSearches: prepend(trail.recentSearches, { topic: topic && knownRoute(topic) ? topic : null, at: io.now() }) };
      publish();
    },
    complete(id: string) {
      if (scope !== undefined && activityId(id)) activity(id, 'finished', io.now());
    },
    startTask(id: string) {
      if (scope === undefined || !activityId(id)) return () => {};
      const token = {};
      taskToken = token;
      activity(id, 'started', io.now());
      return () => {
        if (taskToken !== token) return;
        taskToken = null;
        if (trail.currentTask !== id) return;
        trail = { ...trail, currentTask: null };
        publish();
      };
    },
    recordResult(input: Omit<PracticeResult, 'at'> & { practiced?: readonly string[]; review?: readonly string[] }) {
      if (scope === undefined) return;
      const score = result({ ...input, at: io.now() });
      if (!score) return;
      if (score.id === 'toefl-mini-test') {
        const practiced = MINI_MOCK_SKILLS.filter((skill) => input.practiced?.includes(skill)).map((skill) => skill.toLowerCase());
        const review = MINI_MOCK_SKILLS.filter((skill) => input.review?.includes(skill) && input.practiced?.includes(skill)).map((skill) => skill.toLowerCase());
        privateResults = prepend(privateResults, { ...score, practiced, review });
      } else if (typeof scope === 'string' && score.id.startsWith('game:') && Object.prototype.hasOwnProperty.call(practiceSkills, score.id)) {
        updateProfile((p) => ({ ...p, results: prepend(p.results.filter(({ id }) => id !== score.id), score, LIMIT) }));
      } else return;
      publish(false);
    },
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
  };
}

export const coreMemory = createCoreMemory({
  read: (area, id) => JSON.parse(window[area === 'local' ? 'localStorage' : 'sessionStorage'].getItem(id) ?? 'null'),
  write: (area, id, value) => window[area === 'local' ? 'localStorage' : 'sessionStorage'].setItem(id, JSON.stringify(value)),
  now: Date.now,
});
/** Core clients can read a point-in-time view without accessing auth or storage directly. */
export const getCoreMemory = () => readonlySnapshot({ ...coreMemory.getSnapshot(), universe: readUniverseMemory() });
export function importStandaloneMemory() {
  const scope = coreMemory.getScope();
  if (scope !== undefined) takeStandaloneInteractions(scope).forEach(coreMemory.observe);
}
export function connectCoreMemory() {
  const unsubscribe = subscribeCoreInteractions((event, captureMemory) => { if (event && captureMemory !== false) coreMemory.observe(event); });
  const storage = (event: StorageEvent) => { if (event.storageArea === window.localStorage) coreMemory.refreshAccount(event.key); };
  window.addEventListener('storage', storage);
  return () => { unsubscribe(); window.removeEventListener('storage', storage); };
}

export function memoryOwner(provider: 'firebase' | 'supabase', id: unknown): MemoryOwner | undefined {
  return typeof id === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(id) ? `${provider}:${id}` : undefined;
}
