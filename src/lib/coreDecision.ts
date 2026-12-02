import { buildContentIndex, contentStatus, type ContentItem } from './coreContent';
import type { CoreMemorySnapshot, RecommendationFeedback } from './coreMemory';
import { memoryPathway } from './coreMemoryCatalog';
import { knownRoute, readUniverseMemory } from './coreMemoryCatalog';
import { graphActivityRoute, graphActivitySkills, graphKey } from './universeGraph';

export type CoreGate = 'teacher' | 'member' | 'account' | 'planner' | 'admin' | 'classroom';
export type CoreAccess = Readonly<Partial<Record<CoreGate, boolean>>>;
export type SurveyRing = 'inner' | 'mid' | 'outer';
type Catalog = ReturnType<typeof readUniverseMemory>;
export type SurveyBearing = { ring: SurveyRing; signal: string };
export type CoreSurvey = { charted: readonly string[]; signal: SurveyBearing | null };

type RouteReason = 'active-task' | 'missed-items' | 'recent-practice' | 'preferred-practice' | 'requested-practice'
  | 'related-world' | 'requested-route' | 'selected-route' | 'expedition-briefing' | 'requested-creation';
export type CoreConfidence = 'HIGH' | 'MEDIUM' | 'LOW';
export type CoreEvidence =
  | { type: 'open-task' | 'attempt-with-misses' | 'recent-completion'; activity: string }
  | { type: 'repeated-completion'; activity: string; count: number }
  | { type: 'catalog-match' | 'route-selection' | 'clearance' | 'expedition' }
  | { type: 'connected-route'; route: string }
  | { type: 'repeat-visits'; count: number }
  | { type: 'shared-skill'; skill: string }
  | { type: 'detectable-signal'; ring: SurveyRing }
  | { type: 'feedback-pattern'; count: number; response: 'helpful' | 'not-for-me' };
type DecisionAction =
  | Readonly<{ kind: 'NO_RECOMMENDATION'; reason: 'no-evidence' | 'sealed'; action: null }>
  | Readonly<{ kind: 'CONTINUE'; reason: 'active-task'; action: { type: 'stay' } }>
  | Readonly<{ kind: 'DISCOVER'; reason: 'available-signal'; action: { type: 'show-survey' } & SurveyBearing }>
  | Readonly<{ kind: 'UNLOCK'; reason: 'clearance-required'; action: { type: 'view-access'; route: string } }>
  | Readonly<{ kind: 'PRACTICE' | 'EXPLORE' | 'REVIEW' | 'CREATE'; reason: RouteReason; action: { type: 'open-route'; route: string } }>;

export type CoreDecision = DecisionAction & Readonly<{
  target: string | null;
  confidence: CoreConfidence;
  evidence: readonly Readonly<CoreEvidence>[];
  content?: Readonly<{ id: string; title: string; route: string }>;
}>;

export type DecisionContext = {
  location: string | null;
  memory: CoreMemorySnapshot;
  access: CoreAccess;
  catalog: Catalog;
  survey: CoreSurvey | null;
  crossings?: number;
  now?: number; // supplied by the application, never read from a clock in policy
};
export type DecisionTrace = { stage: 'availability' | 'related'; route: string; outcome: string; score?: number; rank?: number };
export type DecisionRequest = { type: 'next' } | { type: 'selected'; route: string } | { type: 'search'; candidates: readonly string[]; contentIds?: readonly string[] };
function grounded(choice: DecisionAction, target: string | null, ...evidence: CoreEvidence[]): CoreDecision {
  // Confidence describes support for this step, never the learner's ability or permission.
  const confidence: CoreConfidence = evidence.some(({ type }) => type === 'open-task' || type === 'repeated-completion') ? 'HIGH'
    : evidence.some(({ type }) => type !== 'route-selection' && type !== 'detectable-signal') ? 'MEDIUM' : 'LOW';
  return { ...choice, target, confidence, evidence };
}
const none = grounded({ kind: 'NO_RECOMMENDATION', reason: 'no-evidence', action: null }, null);
const sealed = grounded({ kind: 'NO_RECOMMENDATION', reason: 'sealed', action: null }, null);

function open(kind: 'PRACTICE' | 'EXPLORE' | 'REVIEW' | 'CREATE', reason: RouteReason, route: string, ...evidence: CoreEvidence[]): CoreDecision {
  return grounded({ kind, reason, action: { type: 'open-route', route } }, route, ...evidence);
}
function continueTask(activity: string) {
  return grounded({ kind: 'CONTINUE', reason: 'active-task', action: { type: 'stay' } }, activity, { type: 'open-task', activity });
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

/** Bounded recency window, not a permanent preference or a claim about ability. */
export function feedbackPattern(feedback: readonly RecommendationFeedback[], predicate: (row: RecommendationFeedback) => boolean, now?: number) {
  const rows = feedback.slice(0, 12).filter((row) => (now === undefined || (row.at <= now && now - row.at <= 30 * 86_400_000)) && predicate(row));
  const helpful = rows.filter((row) => row.response === 'helpful').length;
  const negative = rows.length - helpful;
  const difference = helpful - negative;
  return { count: rows.length, weight: rows.length >= 2 && Math.abs(difference) >= 2 ? Math.sign(difference) * Math.min(2, Math.abs(difference)) : 0 };
}

/** A decision is data only: no clock, randomness, storage, navigation, or generated text. */
export function decideCore(context: DecisionContext, request: DecisionRequest = { type: 'next' }, trace?: DecisionTrace[]): CoreDecision {
  const { memory, location, access, catalog, survey, crossings } = context;
  const items = buildContentIndex(catalog);
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item.id, (counts.get(item.id) ?? 0) + 1);
  const usable = (item: ContentItem) => item.recommendable && counts.get(item.id) === 1 && contentStatus(item, catalog, access, survey) === 'available';
  const activityContent = (id: string | null) => id ? items.find((item) => item.memoryId === id && usable(item)) : undefined;
  const routeContent = (route: string) => items.find((item) => item.route === route && usable(item));
  const activityRoute = (id: string | null) => { const item = activityContent(id); return item?.route && graphActivityRoute(catalog.graph, id) === item.route ? item.route : null; };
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
  const feedback = memory.preferences.feedback ?? [];
  const routePattern = (id: string) => feedbackPattern(feedback, (row) => row.destination === id, context.now);
  // Suppression is reversible: only the latest 12 explicit ratings count.
  const available = (id: string) => {
    const eligible = canSuggest(id);
    const suppressed = eligible && routePattern(id).weight <= -2;
    trace?.push({ stage: 'availability', route: id, outcome: !eligible ? 'Unavailable, locked, or not charted' : suppressed ? 'Suppressed by repeated recent feedback' : 'Eligible' });
    return eligible && !suppressed;
  };

  // Retain only the latest evidence per activity; an old miss must not override a newer result.
  const reviewed = new Set<string>();
  const reviewRoutes: { route: string; activity: string }[] = [];
  for (const result of [...(memory.learning.assessmentPerformance ?? [])].sort((a, b) => b.at - a.at)) {
    if (reviewed.has(result.id)) continue;
    reviewed.add(result.id);
    if (result.answered > 0 && result.correct < result.answered) {
      const route = activityRoute(result.id);
      if (route) reviewRoutes.push({ route, activity: result.id });
    }
  }
  const recentPractice = memory.session.recentLearningActivities.find(({ phase }) => phase === 'finished');
  const recentPracticeRoute = activityRoute(recentPractice?.id ?? null);
  const preferredPractice = (memory.preferences.preferredLearningActivities ?? [])
    .filter(({ id }) => done.some((item) => item.id === id))
    .map(({ id, count }) => ({ id, count, route: activityRoute(id) }));

  function evaluate(): CoreDecision {
  if (request.type !== 'next') {
    if (request.type === 'search' && request.contentIds?.length) {
      const match = request.contentIds.map((id) => items.find((item) => item.id === id)).find((item) => item && usable(item) && item.route && canSuggest(item.route));
      if (!match?.route) return none;
      return { ...open('PRACTICE', 'requested-practice', match.route, { type: 'catalog-match' }), content: { id: match.id, title: match.title, route: match.route } };
    }
    const ids = request.type === 'selected' ? [request.route] : request.candidates;
    if (request.type === 'selected' && catalog.sealedSignals.some(({ id }) => id === request.route)) return sealed;
    // A direct request takes priority over preferences and recent feedback. Search
    // matching stays in the finder; this classifies one grounded next action.
    const route = ids.find((id) => gateStatus(id) === 'open' && (request.type === 'selected' || charted(id)));
    if (!route) {
      const locked = ids.find((id) => id !== 'users-admin' && gateStatus(id) === 'locked');
      return locked ? grounded({ kind: 'UNLOCK', reason: 'clearance-required', action: { type: 'view-access', route: locked } }, locked, { type: 'clearance' }) : none;
    }
    const task = memory.session.currentTask;
    if (task && route === currentTaskRoute && route === location) return continueTask(task);
    const review = reviewRoutes.find((item) => item.route === route);
    if (review) return open('REVIEW', 'missed-items', route, { type: 'attempt-with-misses', activity: review.activity });
    const basis: CoreEvidence = { type: request.type === 'selected' ? 'route-selection' : 'catalog-match' };
    if (route === 'lms-workspace') return open('CREATE', 'requested-creation', route, basis);
    if (route === 'event-horizon' && crossings !== 3) return open('EXPLORE', 'expedition-briefing', route, { type: 'expedition' });
    const repeat = preferredPractice.find((item) => item.route === route);
    if (repeat) return open('PRACTICE', 'preferred-practice', route, { type: 'repeated-completion', activity: repeat.id, count: repeat.count });
    if (recentPractice && recentPracticeRoute === route) return open('PRACTICE', 'recent-practice', route, { type: 'recent-completion', activity: recentPractice.id });
    if (catalog.graph.outgoing(graphKey('destination', route), 'supports').some(({ to }) => to === graphKey('learning-area', 'practice'))) {
      if (request.type === 'search' && !routeContent(route)) return none;
      return open('PRACTICE', 'requested-practice', route, basis);
    }
    return open('EXPLORE', request.type === 'selected' ? 'selected-route' : 'requested-route', route, basis);
  }

  if (memory.learning.persistence === 'unresolved') return none;
  if (memory.session.currentTask && currentTaskRoute && location === currentTaskRoute && canSuggest(currentTaskRoute)) {
    return continueTask(memory.session.currentTask);
  }
  const review = reviewRoutes.find(({ route }) => available(route));
  if (review) return open('REVIEW', 'missed-items', review.route, { type: 'attempt-with-misses', activity: review.activity });
  const preferred = preferredPractice.find(({ route }) => route && available(route));
  if (recentPractice && recentPracticeRoute && available(recentPracticeRoute)) {
    const repeat = preferredPractice.find(({ route }) => route === recentPracticeRoute);
    return repeat ? open('PRACTICE', 'preferred-practice', recentPracticeRoute, { type: 'repeated-completion', activity: repeat.id, count: repeat.count })
      : open('PRACTICE', 'recent-practice', recentPracticeRoute, { type: 'recent-completion', activity: recentPractice.id });
  }
  if (preferred?.route) return open('PRACTICE', 'preferred-practice', preferred.route, { type: 'repeated-completion', activity: preferred.id, count: preferred.count });

  const source = location ? destinations.get(location) : undefined;
  const worlds = memory.preferences.frequentlyVisitedWorlds ?? [];
  const skills = new Set([...(memory.learning.skillsPracticed ?? []), ...done.filter(({ id }) => Boolean(activityContent(id))).flatMap(({ id }) => graphActivitySkills(catalog.graph, id))]);
  const related = [...destinations.values()].filter((destination) => {
    if (destination.id === location || seen.has(destination.id)) {
      trace?.push({ stage: 'related', route: destination.id, outcome: destination.id === location ? 'Current location' : 'Recently visited' });
      return false;
    }
    return Boolean(routeContent(destination.id)) && available(destination.id);
  })
    .map((destination) => {
      const evidence: CoreEvidence[] = [];
      let score = 0;
      if (source?.connectedDestinations.includes(destination.id)) { score += 4; evidence.push({ type: 'connected-route', route: source.id }); }
      const world = worlds.find(({ id }) => id === destination.pathway);
      if (world) { score += 2; evidence.push({ type: 'repeat-visits', count: world.count }); }
      const skill = items.filter((item) => item.route === destination.id && usable(item)).flatMap((item) => item.skills)
        .find((item) => skills.has(item));
      if (skill) { score += 1; evidence.push({ type: 'shared-skill', skill }); }
      // Feedback can adjust an independently grounded candidate, never invent one.
      if (score > 0 && destination.pathway) {
        const pattern = feedbackPattern(feedback, (row) => memoryPathway(row.destination) === destination.pathway, context.now);
        if (pattern.weight) {
          score += pattern.weight;
          evidence.push({ type: 'feedback-pattern', count: pattern.count, response: pattern.weight > 0 ? 'helpful' : 'not-for-me' });
        }
      }
      trace?.push({ stage: 'related', route: destination.id, outcome: score > 0 ? 'Scored' : 'No positive grounded score', score });
      return { id: destination.id, score, evidence };
    }).filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  related.forEach((entry, index) => trace?.push({ stage: 'related', route: entry.id, outcome: index === 0 ? 'Highest score' : entry.score < related[0].score ? 'Lower score than winner' : 'Equal score; route-ID tie-break', score: entry.score, rank: index + 1 }));
  if (related[0]) return open('EXPLORE', 'related-world', related[0].id, ...related[0].evidence);
  if (location === 'home' && survey?.signal) {
    const id = `survey:${survey.signal.signal}`;
    return grounded({ kind: 'DISCOVER', reason: 'available-signal', action: { type: 'show-survey', ...survey.signal } }, id, { type: 'detectable-signal', ring: survey.signal.ring });
  }
  return none;
  }
  const decision = evaluate();
  const route = decision.action?.type === 'open-route' ? decision.action.route : decision.action?.type === 'stay' ? location : null;
  const activityEvidence = decision.evidence.find((e) => e.type === 'open-task' || e.type === 'attempt-with-misses' || e.type === 'recent-completion' || e.type === 'repeated-completion');
  const exact = activityEvidence && 'activity' in activityEvidence ? activityContent(activityEvidence.activity) : undefined;
  const skillEvidence = decision.evidence.find((e) => e.type === 'shared-skill');
  const matchedSkill = route && skillEvidence?.type === 'shared-skill' ? items.find((item) => item.route === route && usable(item) && item.skills.includes(skillEvidence.skill)) : undefined;
  const content = decision.content ? items.find((item) => item.id === decision.content?.id && usable(item)) : exact ?? matchedSkill ?? (route && (request.type !== 'selected' || decision.reason === 'related-world') ? routeContent(route) : undefined);
  if (content?.route && route === content.route) return { ...decision, content: { id: content.id, title: content.title, route: content.route } };
  return decision;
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
