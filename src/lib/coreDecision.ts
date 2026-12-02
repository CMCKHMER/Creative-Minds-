import type { CoreMemorySnapshot } from './coreMemory';
import { knownRoute, practiceSkills, readUniverseMemory } from './coreMemoryCatalog';
import { SPEAKING_PRACTICE } from './coreSearch';

export type CoreGate = 'teacher' | 'member' | 'account' | 'planner' | 'admin' | 'classroom';
export type CoreAccess = Readonly<Partial<Record<CoreGate, boolean>>>;
export type SurveyRing = 'inner' | 'mid' | 'outer';
type Catalog = ReturnType<typeof readUniverseMemory>;
export type SurveyBearing = { ring: SurveyRing; signal: string };
export type CoreSurvey = { charted: readonly string[]; signal: SurveyBearing | null };

type RouteReason = 'active-task' | 'missed-items' | 'recent-practice' | 'preferred-practice' | 'requested-practice'
  | 'related-world' | 'requested-route' | 'selected-route' | 'expedition-briefing' | 'requested-creation';
export type CoreDecision =
  | Readonly<{ kind: 'NO_RECOMMENDATION'; reason: 'no-evidence' | 'sealed'; action: null }>
  | Readonly<{ kind: 'CONTINUE'; reason: 'active-task'; action: { type: 'stay' } }>
  | Readonly<{ kind: 'DISCOVER'; reason: 'available-signal'; action: { type: 'show-survey' } & SurveyBearing }>
  | Readonly<{ kind: 'UNLOCK'; reason: 'clearance-required'; action: { type: 'view-access'; route: string } }>
  | Readonly<{ kind: 'PRACTICE' | 'EXPLORE' | 'REVIEW' | 'CREATE'; reason: RouteReason; action: { type: 'open-route'; route: string } }>;

export type DecisionContext = {
  location: string | null;
  memory: CoreMemorySnapshot;
  access: CoreAccess;
  catalog: Catalog;
  survey: CoreSurvey | null;
  crossings?: number;
};
export type DecisionRequest = { type: 'next' } | { type: 'selected'; route: string } | { type: 'search'; candidates: readonly string[] };
const none: CoreDecision = Object.freeze({ kind: 'NO_RECOMMENDATION', reason: 'no-evidence', action: null });
const sealed: CoreDecision = Object.freeze({ kind: 'NO_RECOMMENDATION', reason: 'sealed', action: null });

function open(kind: 'PRACTICE' | 'EXPLORE' | 'REVIEW' | 'CREATE', reason: RouteReason, route: string): CoreDecision {
  return { kind, reason, action: { type: 'open-route', route } };
}

function activityRoute(activity: string | null): string | null {
  if (!activity) return null;
  if (activity.startsWith('workbook:')) return 'library';
  if (activity.startsWith('game:')) return 'games';
  if (activity === 'toefl-mini-test' || activity === 'practice:mini-mock') return 'toefl-mini-test';
  if (activity === SPEAKING_PRACTICE.id) return activity;
  if (activity.startsWith('toefl-ibt-')) return 'toefl-ibt-mock';
  return null;
}

// These are recommendation prerequisites, not permissions or navigation rules.
// Some destinations expose a public landing but strictly gate the activity itself.
function routeGate(id: string, destination: Catalog['destinations'][number]): CoreGate | undefined {
  if (id === 'users-admin') return 'admin';
  if (id === 'toefl-itp-planner') return 'planner';
  if (id === 'live-results') return 'classroom';
  if (destination.requirements?.some(({ type }) => type === 'account')) return 'account';
  const gate = destination.requirements?.find(({ type }) => type === 'clearance')?.id;
  return gate === 'teacher' || gate === 'member' ? gate : undefined;
}

const practiceRoutes = new Set(['toefl-junior-assessments', 'toefl-mini-test', 'toefl-ibt-mock', SPEAKING_PRACTICE.id, 'games', 'brain-lounge', 'gep-isec']);

/** A decision is data only: no clock, randomness, storage, navigation, or generated text. */
export function decideCore(context: DecisionContext, request: DecisionRequest = { type: 'next' }): CoreDecision {
  const { memory, location, access, catalog, survey, crossings } = context;
  const destinations = new Map(catalog.destinations.map((destination) => [destination.id, destination]));
  const seen = new Set(memory.session.recentDestinations);
  const done = memory.learning.completedActivities ?? [];
  const currentTaskRoute = activityRoute(memory.session.currentTask);
  const gateStatus = (id: string) => {
    const entry = destinations.get(id);
    if (!entry || !knownRoute(id) || id === 'toefl-ibt-exam') return 'unavailable'; // The exam itself has its own direct page.
    const gate = routeGate(id, entry);
    if (!gate || access[gate] === true) return 'open';
    return access[gate] === false ? 'locked' : 'unavailable';
  };
  const charted = (id: string) => !destinations.get(id)?.requirements?.some(({ type }) => type === 'survey') || survey?.charted.includes(id) === true;
  const canSuggest = (id: string) => id !== 'users-admin' && gateStatus(id) === 'open' && (id === location || charted(id));
  const recentFeedback = new Set(memory.session.recentRecommendations.slice(0, 4).map(({ id }) => id));
  const dismissed = (id: string) => (memory.preferences.recommendationsDismissed?.find((item) => item.id === id)?.count ?? 0)
    > (memory.preferences.recommendationsAccepted?.find((item) => item.id === id)?.count ?? 0);
  const available = (id: string) => canSuggest(id) && !recentFeedback.has(id) && !dismissed(id);

  // Retain only the latest evidence per activity; an old miss must not override a newer result.
  const reviewed = new Set<string>();
  const reviewRoutes: string[] = [];
  for (const result of [...(memory.learning.assessmentPerformance ?? [])].sort((a, b) => b.at - a.at)) {
    if (reviewed.has(result.id)) continue;
    reviewed.add(result.id);
    if (result.answered > 0 && result.correct < result.answered) {
      const route = activityRoute(result.id);
      if (route) reviewRoutes.push(route);
    }
  }
  const recentPractice = memory.session.recentLearningActivities.find(({ phase }) => phase === 'finished');
  const recentPracticeRoute = activityRoute(recentPractice?.id ?? null);
  const preferredPractice = (memory.preferences.preferredLearningActivities ?? [])
    .filter(({ id }) => done.some((item) => item.id === id))
    .map(({ id }) => activityRoute(id)).filter((id): id is string => id !== null);

  if (request.type !== 'next') {
    const ids = request.type === 'selected' ? [request.route] : request.candidates;
    if (request.type === 'selected' && catalog.sealedSignals.some(({ id }) => id === request.route)) return sealed;
    // A direct request takes priority over preferences and recent feedback. Search
    // matching stays in the finder; this classifies one grounded next action.
    const route = ids.find((id) => gateStatus(id) === 'open' && (request.type === 'selected' || charted(id)));
    if (!route) {
      const locked = ids.find((id) => id !== 'users-admin' && gateStatus(id) === 'locked');
      return locked ? { kind: 'UNLOCK', reason: 'clearance-required', action: { type: 'view-access', route: locked } } : none;
    }
    if (route === currentTaskRoute && route === location) return { kind: 'CONTINUE', reason: 'active-task', action: { type: 'stay' } };
    if (reviewRoutes.includes(route)) return open('REVIEW', 'missed-items', route);
    if (route === 'lms-workspace') return open('CREATE', 'requested-creation', route);
    if (route === 'event-horizon' && crossings !== 3) return open('EXPLORE', 'expedition-briefing', route);
    if (practiceRoutes.has(route)) return open('PRACTICE', 'requested-practice', route);
    return open('EXPLORE', request.type === 'selected' ? 'selected-route' : 'requested-route', route);
  }

  if (memory.learning.persistence === 'unresolved') return none;
  if (currentTaskRoute && location === currentTaskRoute && canSuggest(currentTaskRoute)) {
    return { kind: 'CONTINUE', reason: 'active-task', action: { type: 'stay' } };
  }
  const review = reviewRoutes.find(available);
  if (review) return open('REVIEW', 'missed-items', review);
  if (recentPracticeRoute && available(recentPracticeRoute)) return open('PRACTICE', 'recent-practice', recentPracticeRoute);
  const preferred = preferredPractice.find(available);
  if (preferred) return open('PRACTICE', 'preferred-practice', preferred);

  const source = location ? destinations.get(location) : undefined;
  const worlds = memory.preferences.frequentlyVisitedWorlds ?? [];
  const skills = new Set([...(memory.learning.skillsPracticed ?? []), ...done.flatMap(({ id }) => practiceSkills[id] ?? [])]);
  const related = [...destinations.values()].filter((destination) => destination.id !== location && !seen.has(destination.id) && available(destination.id))
    .map((destination) => ({ id: destination.id, score:
      (source?.connectedDestinations.includes(destination.id) ? 4 : 0) +
      (worlds.some(({ id }) => id === destination.pathway) ? 2 : 0) +
      (destination.activities?.some((activity) => activity.skills.some((skill) => skills.has(skill))) ? 1 : 0),
    })).filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  if (related[0]) return open('EXPLORE', 'related-world', related[0].id);
  if (location === 'home' && survey?.signal) {
    const id = `survey:${survey.signal.signal}`;
    if (!recentFeedback.has(id) && !dismissed(id)) return { kind: 'DISCOVER', reason: 'available-signal', action: { type: 'show-survey', ...survey.signal } };
  }
  return none;
}

export function readCoreSurvey(ready = true): CoreSurvey | null {
  if (!ready || typeof window === 'undefined') return null;
  try {
    const galaxy = window.CMCGalaxy;
    if (!galaxy) return null;
    const storage = window.localStorage;
    storage.getItem(galaxy.surveyKey); // Distinguish inaccessible storage from an uncharted browser.
    const survey = galaxy.makeSurvey(storage);
    const pending = survey.nextSignal();
    const target = galaxy.worlds.find(({ route }) => route === pending);
    const ring = target?.ring;
    return { charted: galaxy.worlds.filter(({ signal, route }) => signal && survey.revealed(route)).map(({ route }) => route),
      signal: target?.signal && (ring === 'inner' || ring === 'mid' || ring === 'outer') ? { ring, signal: target.signal } : null };
  } catch { return null; }
}

export function coreDecisionLabel(decision: CoreDecision): string {
  switch (decision.kind) {
    case 'CONTINUE': return 'Continue here';
    case 'PRACTICE': return 'Open practice';
    case 'REVIEW': return 'Open practice for review';
    case 'EXPLORE': return decision.reason === 'expedition-briefing' ? 'Open expedition briefing' : 'Explore destination';
    case 'DISCOVER': return 'Locate signal';
    case 'UNLOCK': return 'View access';
    case 'CREATE': return 'Open Teacher Studio';
    default: return '';
  }
}
