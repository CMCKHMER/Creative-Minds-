import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createCoreMemory } from '../lib/coreMemory';
import { readUniverseMemory } from '../lib/coreMemoryCatalog';
import { availableMissionItem, createMissionPlan, missionDetails, parseMissionPlan, reconcileMissionPlan, replaceMission } from '../lib/dailyMissions';
import { dayKey } from '../lib/progress';
import type { DecisionContext } from '../lib/coreDecision';

const fixture = { window: {} as Window, document: { currentScript: { hasAttribute: () => true } } };
runInNewContext(readFileSync('public/assets/js/cmc-galaxy-worlds.js', 'utf8'), fixture);
const catalog = readUniverseMemory(fixture.window.CMCGalaxy);
const start = new Date(2026, 11, 1, 10).getTime();
function setup() {
  let now = start - 5000;
  const storage = new Map<string, unknown>();
  const memory = createCoreMemory({ read: (_, k) => storage.get(k), write: (_, k, v) => storage.set(k, v), now: () => now });
  memory.setScope('firebase:a');
  const context = (extra: Partial<DecisionContext> = {}): DecisionContext => ({ location: 'home', memory: memory.getSnapshot(), catalog, access: { account: true }, survey: null, now, ...extra });
  return { memory, context, setTime: (t: number) => { now = t; } };
}

describe('daily mission policy', () => {
  it('offers a real exploration demo to new users without inventing progress', () => {
    const { context } = setup();
    const plan = createMissionPlan(context({ access: { account: false } }), start)!;
    expect(plan.missions).toHaveLength(1);
    expect(plan.missions[0]).toMatchObject({ role: 'DISCOVERY', state: 'AVAILABLE' });
    const item = availableMissionItem(plan.missions[0], context({ access: { account: false } }))!;
    expect(item.route).toBe('interactive-demo');
    expect(missionDetails(plan.missions[0], item).why).toMatch(/no assessment of your ability/i);
  });
  it('uses real progress for primary and a genuinely shorter same-skill support', () => {
    const { memory, context } = setup(); memory.complete('game:context-clue-sleuth');
    const plan = createMissionPlan(context(), start)!;
    expect(plan.missions.map((m) => m.role)).toEqual(['PRIMARY', 'SUPPORT', 'DISCOVERY']);
    expect(plan.missions[0].contentId).toBe('game:context-clue-sleuth');
    expect(plan.missions[1].contentId).toBe('game:affix-architect');
    for (const m of plan.missions) expect(availableMissionItem(m, context())).toBeTruthy();
  });
  it('only completes on matching post-plan scoped app observations, not old history or other activities', () => {
    const { memory, context, setTime } = setup(); memory.complete('game:context-clue-sleuth');
    const plan = createMissionPlan(context(), start)!;
    expect(reconcileMissionPlan(plan, context(), start).missions[0].state).toBe('AVAILABLE');
    setTime(start + 1000); const stop = memory.startTask('game:context-clue-sleuth');
    expect(reconcileMissionPlan(plan, context(), start + 1000).missions[0].state).toBe('IN PROGRESS');
    memory.complete('game:affix-architect');
    expect(reconcileMissionPlan(plan, context(), start + 1000).missions[0].state).toBe('IN PROGRESS');
    setTime(start + 2000); memory.complete('game:context-clue-sleuth'); stop();
    expect(reconcileMissionPlan(plan, context(), start + 2000).missions[0].state).toBe('COMPLETED');
    memory.setScope('firebase:b');
    expect(reconcileMissionPlan(plan, context(), start + 2000).missions[0].state).toBe('AVAILABLE');
  });
  it('requires an actual post-plan arrival, not an earlier visit or selection', () => {
    const { memory, context, setTime } = setup();
    memory.arrive('interactive-demo'); const plan = createMissionPlan(context(), start)!;
    expect(reconcileMissionPlan(plan, context(), start).missions[0].state).toBe('AVAILABLE');
    setTime(start + 1000); memory.arrive('games'); setTime(start + 2000); memory.arrive('interactive-demo');
    expect(reconcileMissionPlan(plan, context(), start + 2000).missions[0].state).toBe('COMPLETED');
  });
  it('fails closed on permission changes, rolls unfinished missions over to expired, and preserves completion before midnight', () => {
    const { memory, context, setTime } = setup(); memory.complete('game:context-clue-sleuth');
    const plan = createMissionPlan(context(), start)!;
    expect(reconcileMissionPlan(plan, context({ access: {} }), start).missions[0].state).toBe('REPLACED');
    setTime(start + 1000); memory.complete('game:context-clue-sleuth');
    const tomorrow = new Date(2026, 11, 2, 10).getTime();
    const expired = reconcileMissionPlan(plan, context(), tomorrow);
    expect(expired.missions[0].state).toBe('COMPLETED');
    expect(expired.missions[1].state).toBe('EXPIRED');
    expect(expired.missions[2].state).toBe('EXPIRED');
    expect(createMissionPlan(context(), tomorrow)?.day).toBe(dayKey(new Date(tomorrow)));
  });
  it('allows only one replacement with bounded tab-only feedback, without modifying memory', () => {
    const { context, memory } = setup(); const before = memory.getSnapshot();
    const plan = createMissionPlan(context(), start)!;
    const updated = replaceMission(plan, 'DISCOVERY', context(), start + 1000);
    expect(updated.replaced).toMatchObject({ contentId: plan.missions[0].contentId, state: 'REPLACED' });
    expect(updated.missions[0].contentId).not.toBe(plan.missions[0].contentId);
    expect(updated.replacementUsed).toBe(true);
    expect(replaceMission(updated, 'DISCOVERY', context(), start + 2000)).toBe(updated);
    expect(memory.getSnapshot()).toBe(before);
  });
  it('rejects malformed stored plans and does not create plans for unresolved identities', () => {
    const { memory, context } = setup(); const plan = createMissionPlan(context(), start)!;
    expect(parseMissionPlan(JSON.parse(JSON.stringify(plan)))).toEqual(plan);
    expect(parseMissionPlan({ ...plan, missions: [...plan.missions, ...plan.missions] })).toBeNull();
    expect(parseMissionPlan({ ...plan, missions: [{ ...plan.missions[0], contentId: '<secret>' }] })).toBeNull();
    memory.setScope(undefined); expect(createMissionPlan(context(), start)).toBeNull();
  });
});
