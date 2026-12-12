import { describe, expect, it } from 'vitest';
import { createCoreMemory, CORE_MEMORY_ACCOUNT_PREFIX, CORE_MEMORY_SESSION_KEY, type MemoryScope } from '../lib/coreMemory';
import { decideCore, type DecisionContext } from '../lib/coreDecision';
import { readUniverseMemory } from '../lib/coreUniverseCatalog';
import { universeRoute } from '../lib/universeInteractions';

function device() {
  const session = new Map<string, unknown>(); const local = new Map<string, unknown>(); let at = 1000;
  const create = () => createCoreMemory({ read: (area, key) => (area === 'local' ? local : session).get(key), write: (area, key, value) => (area === 'local' ? local : session).set(key, structuredClone(value)), now: () => at += 500 });
  return { session, local, create };
}
const input = (memory: ReturnType<typeof createCoreMemory>, extra: Partial<DecisionContext> = {}): DecisionContext => ({ memory: memory.getSnapshot(), location: 'home', catalog: readUniverseMemory(), survey: null, access: { account: true }, ...extra });

describe('Living Brain verification scenarios', () => {
  it('restores only the correct account after reload and clears session across identities', () => {
    const d = device(); let store = d.create(); store.setScope('firebase:a');
    store.arrive('games'); store.complete('game:affix-architect'); store.recordSearch('games');
    store.recordRecommendationFeedback({ type: 'PRACTICE', destination: 'games', context: 'home', response: 'helpful' }, store.captureIdentity());
    store = d.create(); store.setScope('firebase:a');
    expect(store.getSnapshot().learning.completedActivities).toEqual([{ id: 'game:affix-architect', count: 1 }]);
    expect(store.getSnapshot().preferences.feedback).toHaveLength(1);
    expect(store.getSnapshot().session.currentTask).toBeNull();
    expect(decideCore(input(store))).toMatchObject({ reason: 'recent-practice', action: { route: 'games' } });
    store.setScope(null); store.setScope('firebase:b');
    expect(store.getSnapshot().learning.completedActivities).toBeNull(); expect(store.getSnapshot().preferences.feedback).toBeNull();
    expect(store.getSnapshot().session.recentSearches).toEqual([]);
    store.setScope(undefined); expect(d.session.get(CORE_MEMORY_SESSION_KEY)).toBeNull();
    store.setScope('firebase:a'); expect(store.getSnapshot().learning.completedActivities).toHaveLength(1);
    expect(store.getSnapshot().session.recentSearches).toEqual([]);
    const pending = store.captureIdentity(); store.setScope('firebase:b'); expect(pending()).toBe(false);
  });
  it('treats corrupt or incomplete memory as unknown rather than progress', () => {
    const d = device(); d.local.set(CORE_MEMORY_ACCOUNT_PREFIX + 'firebase:a', { completed: [{ id: 'game:affix-architect', count: -1 }], visits: null, feedback: [{ type: 'PRACTICE', destination: 'games', response: 'helpful' }] });
    const store = d.create(); store.setScope('firebase:a');
    expect(store.getSnapshot().learning.completedActivities).toBeNull(); expect(store.getSnapshot().preferences.feedback).toBeNull();
    expect(decideCore(input(store))).toMatchObject({ kind: 'NO_RECOMMENDATION', evidence: [] });
  });
  it('deduplicates a repeated immediate completion and keeps separate later completions', () => {
    const d = device(); const store = d.create(); store.setScope('firebase:a');
    store.observe({ type: 'lesson_completed', target: 'game:affix-architect', source: 'lesson', at: 2000 });
    store.observe({ type: 'lesson_completed', target: 'game:affix-architect', source: 'lesson', at: 2010 });
    expect(store.getSnapshot().learning.completedActivities).toEqual([{ id: 'game:affix-architect', count: 1 }]);
    store.observe({ type: 'lesson_completed', target: 'game:affix-architect', source: 'lesson', at: 3000 });
    expect(store.getSnapshot().learning.completedActivities).toEqual([{ id: 'game:affix-architect', count: 2 }]);
  });
  it('keeps explicit route decisions real and honors current access, including unresolved access', () => {
    const store = device().create(); store.setScope(null as MemoryScope);
    for (const route of ['games', 'brain-lounge', 'resources', 'toefl-junior-assessments']) {
      const decision = decideCore(input(store), { type: 'selected', route });
      expect(universeRoute(route)).toBe(route); expect(decision.action).toMatchObject({ type: 'open-route', route });
    }
    expect(decideCore(input(store, { access: { teacher: false } }), { type: 'selected', route: 'lms-workspace' })).toMatchObject({ kind: 'UNLOCK', action: { type: 'view-access' } });
    expect(decideCore(input(store), { type: 'selected', route: 'lms-workspace' }).action).toBeNull();
    expect(decideCore(input(store), { type: 'selected', route: 'toefl-ibt-exam' }).action).toBeNull();
  });
});
