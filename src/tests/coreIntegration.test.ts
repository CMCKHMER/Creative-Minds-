import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createCoreMemory } from '../lib/coreMemory';
import { readUniverseMemory } from '../lib/coreUniverseCatalog';
import { decideCore, type DecisionContext } from '../lib/coreDecision';
import { explainCoreEvidence } from '../lib/coreDecisionVoice';
import { hasRecommendationEvidence, subscribeDecisionRefresh } from '../lib/coreIntegration';
import { reportUniverse, subscribeCoreInteractions } from '../lib/universeInteractions';

const script = (path: string) => readFileSync(path, 'utf8');
function fixture() {
  const session = new Map<string, string>(); const local = new Map<string, unknown>();
  const w = { sessionStorage: { getItem: (key: string) => session.get(key) ?? null, setItem: (key: string, value: string) => session.set(key, value), removeItem: (key: string) => session.delete(key) }, addEventListener() {} } as unknown as Window;
  const dom = { currentScript: { hasAttribute: () => true } };
  runInNewContext(script('public/assets/js/cmc-galaxy-worlds.js'), { window: w, document: dom });
  runInNewContext(script('public/assets/js/cmc-core-dialogue.js'), { window: w });
  runInNewContext(script('public/assets/js/cmc-universe-interactions.js'), { window: w });
  vi.stubGlobal('window', w);
  let at = 1000;
  const memory = createCoreMemory({ read: (_, key) => local.get(key), write: (_, key, value) => local.set(key, JSON.parse(JSON.stringify(value))), now: () => at += 1000 });
  const disconnect = subscribeCoreInteractions((event, capture) => { if (event && capture !== false) memory.observe(event); });
  memory.setScope('firebase:a');
  const catalog = readUniverseMemory(w.CMCGalaxy);
  const context = (extra: Partial<DecisionContext> = {}): DecisionContext => ({ memory: memory.getSnapshot(), location: 'home', catalog, access: { account: true }, survey: null, ...extra });
  return { memory, context, w, disconnect, catalog };
}
afterEach(() => vi.unstubAllGlobals());

describe('Living Brain integration', () => {
  it('flows from actual observations through graph, decision, evidence and feedback without granting access', () => {
    const { memory, context, disconnect, w } = fixture();
    expect(decideCore(context()).action).toBeNull();
    expect(hasRecommendationEvidence(decideCore(context(), { type: 'selected', route: 'games' }))).toBe(false);
    reportUniverse('lesson_started', 'game:affix-architect', 'lesson');
    expect(decideCore(context({ location: 'games' }))).toMatchObject({ kind: 'CONTINUE', confidence: 'HIGH', evidence: [{ type: 'open-task' }] });
    reportUniverse('lesson_completed', 'game:affix-architect', 'lesson');
    const decision = decideCore(context());
    expect(decision).toMatchObject({ kind: 'PRACTICE', reason: 'recent-practice', confidence: 'MEDIUM', action: { route: 'games' } });
    expect(hasRecommendationEvidence(decision)).toBe(true);
    expect(explainCoreEvidence(decision)).toMatch(/recently completed Affix Architect/);
    expect(w.CMCCoreDialogue?.explain(decision.reason, decision.confidence)).toMatch(/recently completed/i);
    expect(decideCore(context({ access: { teacher: false } }), { type: 'selected', route: 'lms-workspace' })).toMatchObject({ kind: 'UNLOCK', action: { type: 'view-access' } });
    const record = () => memory.recordRecommendationFeedback({ type: 'PRACTICE', destination: 'games', context: 'home', response: 'not-for-me' }, memory.captureIdentity());
    record(); expect(decideCore(context()).action).toMatchObject({ route: 'games' });
    record(); expect(decideCore(context()).action).not.toMatchObject({ route: 'games' });
    expect(decideCore(context(), { type: 'selected', route: 'games' }).action).toMatchObject({ route: 'games' });
    const stale = memory.captureIdentity(); memory.setScope('firebase:b');
    expect(memory.recordRecommendationFeedback({ type: 'PRACTICE', destination: 'games', context: 'home', response: 'helpful' }, stale)).toBe(false);
    expect(memory.getSnapshot().learning.completedActivities).toBeNull();
    disconnect(); reportUniverse('lesson_completed', 'game:affix-architect', 'lesson');
    expect(memory.getSnapshot().learning.completedActivities).toBeNull();
  });
  it('refreshes a live Sphere decision after memory changes, coalesces bursts, and detaches safely', async () => {
    const { memory, disconnect } = fixture();
    const refresh = vi.fn(); const stop = subscribeDecisionRefresh(memory, refresh);
    memory.complete('game:affix-architect'); memory.complete('game:affix-architect');
    expect(refresh).not.toHaveBeenCalled(); await Promise.resolve(); expect(refresh).toHaveBeenCalledTimes(1);
    memory.setScope('firebase:b'); await Promise.resolve(); expect(refresh).toHaveBeenCalledTimes(2);
    memory.setScope(null); stop(); await Promise.resolve(); expect(refresh).toHaveBeenCalledTimes(2);
    memory.complete('game:affix-architect'); await Promise.resolve(); expect(refresh).toHaveBeenCalledTimes(2);
    disconnect();
  });
  it('caches only immutable static catalog facts and rebuilds when Galaxy data changes', () => {
    const { w, catalog, disconnect } = fixture();
    expect(readUniverseMemory(w.CMCGalaxy)).toBe(catalog);
    expect(Object.isFrozen(catalog.destinations)).toBe(true);
    expect(Object.isFrozen(catalog.destinations[0])).toBe(true);
    expect(readUniverseMemory({ ...w.CMCGalaxy!, worlds: [] })).not.toBe(catalog);
    disconnect();
  });
});
