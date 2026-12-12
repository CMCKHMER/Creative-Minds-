import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { CORE_MEMORY_ACCOUNT_PREFIX, CORE_MEMORY_SESSION_KEY, createCoreMemory, memoryOwner } from '../lib/coreMemory';
import { readUniverseMemory } from '../lib/coreUniverseCatalog';
import type { RecordedInteraction } from '../lib/universeInteractions';

function harness() {
  const session = new Map<string, unknown>();
  const local = new Map<string, unknown>();
  let clock = 1000;
  const store = createCoreMemory({
    read: (area, key) => (area === 'local' ? local : session).get(key) ?? null,
    write: (area, key, value) => (area === 'local' ? local : session).set(key, JSON.parse(JSON.stringify(value))),
    now: () => clock += 300,
  });
  const publish = (type: RecordedInteraction['type'], target: string, source: RecordedInteraction['source'] = 'app') => store.observe({ type, target, source, at: clock += 300 });
  return { store, session, local, publish };
}

const games = 'game:affix-architect';
const firebase = 'firebase:a';
const supabase = 'supabase:a';

describe('Core memory', () => {
  it('keeps explicit, validated feedback scoped, bounded and separate from navigation', () => {
    const { store, local } = harness();
    store.setScope(firebase);
    const guard = store.captureIdentity();
    const entry = { type: 'PRACTICE' as const, destination: 'games', context: 'home', response: 'helpful' as const };
    expect(store.recordRecommendationFeedback(entry, guard)).toBe(true);
    expect(store.getSnapshot().preferences.feedback).toMatchObject([{ ...entry, at: expect.any(Number) }]);
    expect(store.recordRecommendationFeedback({ ...entry, destination: 'unknown' }, guard)).toBe(false);
    store.setScope(supabase);
    expect(store.getSnapshot().preferences.feedback).toBeNull();
    expect(store.recordRecommendationFeedback(entry, guard)).toBe(false);
    store.setScope(firebase);
    expect(store.getSnapshot().preferences.feedback).toHaveLength(1);
    for (let i = 0; i < 40; i++) store.recordRecommendationFeedback(entry, store.captureIdentity());
    expect(store.getSnapshot().preferences.feedback).toHaveLength(32);
    expect(JSON.stringify(local.get(CORE_MEMORY_ACCOUNT_PREFIX + firebase))).not.toContain('email');
    store.setScope(null);
    expect(store.getSnapshot().preferences.feedback).toBeNull();
  });

  it('separates selection, locked access and arrival and maintains the current pathway', () => {
    const { store, publish } = harness();
    publish('destination_entered', 'library'); // No actor has resolved yet.
    expect(store.getSnapshot().session.currentDestination).toBeNull();
    store.setScope(null);
    store.arrive('home');
    publish('destination_selected', 'library');
    publish('destination_locked', 'lms-workspace', 'map');
    expect(store.getSnapshot().session).toMatchObject({ currentDestination: 'home', currentPathway: null, recentSelections: ['library'] });
    publish('destination_entered', 'library');
    publish('destination_entered', 'library');
    expect(store.getSnapshot().session).toMatchObject({ currentDestination: 'library', previousDestination: 'home', currentPathway: 'Knowledge Vault' });
    expect(store.getSnapshot().preferences.frequentlyVisitedWorlds).toBeNull();
    publish('destination_locked', 'lms-workspace');
    expect(store.getSnapshot().session.currentDestination).toBeNull();
    expect(store.getSnapshot().session.previousDestination).toBe('library');
  });

  it('never imports browser-wide history and isolates provider namespaces, same-tab sign-out and task results', () => {
    const { store, local, session, publish } = harness();
    local.set('cmc-progress-v1', { completed: ['workbook:unknown-owner'], achievements: ['first-light'] });
    store.setScope(null);
    store.complete(games);
    expect(local.size).toBe(1);
    store.setScope(firebase);
    expect(store.getSnapshot().learning.completedActivities).toBeNull();
    store.arrive('games');
    store.complete(games);
    const priorTask = store.captureIdentity(firebase);
    publish('recommendation_accepted', 'games', 'core');
    store.recordSearch('games');
    expect(priorTask()).toBe(true);
    store.setScope(supabase);
    expect(priorTask()).toBe(false);
    expect(store.getSnapshot().learning.completedActivities).toBeNull();
    expect(store.getSnapshot().session.recentSearches).toEqual([]);
    expect(store.getSnapshot().preferences.recommendationsAccepted).toBeNull();
    store.setScope(undefined);
    expect(session.get(CORE_MEMORY_SESSION_KEY)).toBeNull();
    store.setScope(firebase);
    expect(priorTask()).toBe(false);
    expect(store.getSnapshot().learning.completedActivities).toEqual([{ id: games, count: 1 }]);
    expect(store.getSnapshot().session.currentDestination).toBeNull();
    expect(store.getSnapshot().preferences.recommendationsAccepted).toEqual([{ id: 'games', count: 1 }]);
    expect(memoryOwner('firebase', 'a@example.org')).toBeUndefined();
  });

  it('ranks repeat evidence, not a single selection, and stores only normalized search topics', () => {
    const { store, publish, local, session } = harness();
    store.setScope(firebase);
    store.arrive('library');
    store.arrive('resources');
    expect(store.getSnapshot().preferences.frequentlyVisitedWorlds).toEqual([{ id: 'Knowledge Vault', count: 2 }]);
    expect(store.getSnapshot().preferences.contentRevisited).toBeNull();
    store.arrive('library');
    store.complete(games);
    expect(store.getSnapshot().preferences.preferredLearningActivities).toBeNull();
    store.complete(games);
    publish('recommendation_dismissed', 'games', 'core');
    store.recordSearch('amy@example.org is looking for help');
    store.recordSearch('games');
    expect(store.getSnapshot().preferences).toMatchObject({ contentRevisited: ['library'], preferredLearningActivities: [{ id: games, count: 2 }], apparentInterests: ['Knowledge Vault', 'vocabulary'], recommendationsDismissed: [{ id: 'games', count: 1 }] });
    expect(store.getSnapshot().session.recentSearches.map(({ topic }) => topic)).toEqual(['games', null]);
    expect(JSON.stringify([...local, ...session])).not.toContain('amy@example.org');
    expect(JSON.stringify([...local])).not.toContain('recentSearches');
  });

  it('tracks actual scores and review evidence; private assessment scores stay volatile', () => {
    const { store, local, session } = harness();
    store.setScope(firebase);
    store.complete(games);
    expect(store.getSnapshot().learning).toMatchObject({ progress: { distinctActivitiesCompleted: 1 }, skillsPracticed: ['vocabulary'], skillsNeedingPractice: null, assessmentPerformance: null });
    store.recordResult({ id: games, correct: 1, answered: 2, total: 4 });
    expect(store.getSnapshot().learning.skillsNeedingPractice).toEqual(['vocabulary']);
    store.recordResult({ id: games, correct: 2, answered: 2, total: 4 });
    expect(store.getSnapshot().learning.skillsNeedingPractice).toBeNull();
    store.recordResult({ id: 'toefl-mini-test', correct: 1, answered: 2, total: 8, practiced: ['Reading', 'Listening', 'not-a-skill'], review: ['Listening', 'Language Use'] });
    expect(store.getSnapshot().learning).toMatchObject({ skillsPracticed: ['vocabulary', 'reading', 'listening'], skillsNeedingPractice: ['listening'], assessmentPerformance: [{ id: 'toefl-mini-test', correct: 1, retention: 'tab-only' }, { id: games, correct: 2, retention: 'device-account' }] });
    store.arrive('library'); // Force another session write after the score.
    expect(JSON.stringify([...local, ...session])).not.toContain('toefl-mini-test');
    store.setScope(null);
    expect(store.getSnapshot().learning.assessmentPerformance).toBeNull();
    store.setScope(firebase);
    expect(store.getSnapshot().learning.assessmentPerformance).toHaveLength(1);
  });

  it('updates and clears only the matching task and limits session history', () => {
    const { store } = harness();
    store.setScope(null);
    const first = store.startTask('workbook:a');
    const second = store.startTask('workbook:b');
    first();
    expect(store.getSnapshot().session.currentTask).toBe('workbook:b');
    second();
    expect(store.getSnapshot().session.currentTask).toBeNull();
    for (let i = 0; i < 50; i++) store.recordSearch('library');
    expect(store.getSnapshot().session.recentSearches).toHaveLength(16);
    expect(Object.isFrozen(store.getSnapshot().session.recentSearches)).toBe(true);
  });

  it('retains verified survey observations without personalizing device-wide unlocks', () => {
    const { store, publish } = harness();
    vi.stubGlobal('window', { CMCGalaxy: { surveyKey: '', makeSurvey: () => ({ nextSignal: () => undefined, revealed: () => false }), worlds: [], artifacts: [{ id: 'lesson-crystal', name: 'Lesson Crystal', world: 'gep-isec', destination: 'gep-isec' }], collectibles: [] } });
    try {
      store.setScope(firebase);
      publish('artifact_discovered', 'lesson-crystal', 'map');
      publish('artifact_discovered', 'unsupported-unknown', 'map');
      publish('achievement_unlocked', 'first-step', 'progress');
      publish('destination_unlocked', 'library', 'map');
      publish('destination_unlocked', 'horizon-umbra', 'expedition');
      expect(store.getSnapshot().learning).toMatchObject({ artifactsDiscovered: ['lesson-crystal'], achievements: [{ id: 'first-step', origin: 'device-observation' }], worldsUnlocked: ['library', 'horizon-umbra'] });
      store.setScope(supabase);
      expect(store.getSnapshot().learning.artifactsDiscovered).toBeNull();
      store.setScope(firebase);
      expect(store.getSnapshot().learning).toMatchObject({ artifactsDiscovered: ['lesson-crystal'], achievements: null, worldsUnlocked: ['library'] });
    } finally { vi.unstubAllGlobals(); }
  });

  it('validates persistence and tolerates unavailable browser storage', () => {
    const { store, local, session } = harness();
    local.set(`${CORE_MEMORY_ACCOUNT_PREFIX}${firebase}`, { visits: [{ id: 'library', count: -1 }], results: [{ id: games, correct: 4, total: 1, answered: 1, at: 5 }] });
    session.set(CORE_MEMORY_SESSION_KEY, { owner: supabase, trail: { currentDestination: 'library' } });
    store.setScope(firebase);
    expect(store.getSnapshot().session.currentDestination).toBeNull();
    expect(store.getSnapshot().learning.assessmentPerformance).toBeNull();
    const blocked = createCoreMemory({ read() { throw Error(); }, write() { throw Error(); }, now: () => 50 });
    blocked.setScope(firebase);
    blocked.complete(games);
    expect(blocked.getSnapshot().learning.completedActivities?.[0]).toEqual({ id: games, count: 1 });
  });
});

describe('Universe catalog and standalone handoff', () => {
  it('projects the real galaxy and lesson catalog without inventing a Dark Matter route', () => {
    const context = { window: {} as Window, document: { currentScript: { hasAttribute: (name: string) => name === 'data-cmc-catalog-only' } } };
    runInNewContext(readFileSync('public/assets/js/cmc-galaxy-worlds.js', 'utf8'), context);
    const universe = readUniverseMemory(context.window.CMCGalaxy);
    expect(universe.worlds.find((world) => world.id === 'toefl-junior-assessments')).toMatchObject({ name: 'TOEFL World', skills: expect.arrayContaining(['speaking', 'reading']) });
    expect(universe.destinations.find((item) => item.id === 'library')?.requirements).toContainEqual({ type: 'survey', id: 'veil' });
    expect(universe.destinations.find((item) => item.id === 'brain-lounge')?.connectedDestinations).toContain('games');
    expect(universe.expedition[2].days).toBe(90);
    expect(universe.sealedSignals).toEqual([{ id: 'dark-matter-planet', title: 'Dark Matter Planet', route: null, unlockRequirements: null }]);
  });

  it('consumes only verified same-account standalone events, once, without adding identity to the regular stream', () => {
    const values = new Map<string, string>();
    let actor = { signedIn: false, uid: 'a', isExpired: false, isPendingTeacher: false };
    const context = { window: { CMC_GATE: { session: () => actor }, addEventListener: () => {}, sessionStorage: {
      getItem: (key: string) => values.get(key), setItem: (key: string, value: string) => values.set(key, value), removeItem: (key: string) => values.delete(key),
    }, CMCUniverseInteractions: undefined as Window['CMCUniverseInteractions'] } };
    runInNewContext(readFileSync('public/assets/js/cmc-universe-interactions.js', 'utf8'), context);
    const runtime = context.window.CMCUniverseInteractions!;
    const completed = { type: 'assessment_completed', target: 'toefl-ibt-listening', source: 'assessment' } as const;
    runtime.publish(completed);
    expect(runtime.takeStandalone?.(firebase)).toEqual([]);
    actor = { ...actor, signedIn: true };
    runtime.publish(completed, false); // The journal can keep an event not safe to attribute.
    expect(runtime.getSnapshot().latest?.target).toBe(completed.target);
    expect(runtime.takeStandalone?.(firebase)).toEqual([]);
    runtime.publish(completed);
    expect(runtime.takeStandalone?.(supabase)).toEqual([]);
    expect(runtime.takeStandalone?.(firebase)).toEqual([]);
    runtime.publish(completed);
    expect(runtime.takeStandalone?.(firebase)).toEqual([{ ...completed, at: expect.any(Number) }]);
    expect(runtime.takeStandalone?.(firebase)).toEqual([]);
    expect(runtime.getSnapshot().latest).toEqual({ ...completed, at: expect.any(Number) });
  });
});
