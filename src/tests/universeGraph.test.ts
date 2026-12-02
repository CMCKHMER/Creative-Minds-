import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { buildUniverseGraph, createUniverseGraph, graphActivityRoute, graphActivitySkills, graphKey as k, projectLearnerGraph, projectRecommendation } from '../lib/universeGraph';
import { createCoreMemory } from '../lib/coreMemory';
import { decideCore } from '../lib/coreDecision';
import { readUniverseMemory } from '../lib/coreMemoryCatalog';

const fixture = { window: {} as Window, document: { currentScript: { hasAttribute: () => true } } };
runInNewContext(readFileSync('public/assets/js/cmc-galaxy-worlds.js', 'utf8'), fixture);
const galaxy = fixture.window.CMCGalaxy!;
const graph = buildUniverseGraph(galaxy);
const has = (from: string, relation: Parameters<typeof graph.outgoing>[1], to: string) => graph.outgoing(from, relation).some((edge) => edge.to === to && edge.source);

describe('Universe knowledge graph', () => {
  it('uses directional, sourced facts and distinguishes the TOEFL offerings', () => {
    expect(has(k('world', 'TOEFL World'), 'contains', k('destination', 'toefl-junior-assessments'))).toBe(true);
    expect(has(k('destination', 'toefl-ibt-exam'), 'contains', k('assessment', 'toefl-ibt-reading'))).toBe(true);
    expect(has(k('destination', 'toefl-junior-assessments'), 'contains', k('assessment', 'tj-speaking-01'))).toBe(true);
    expect(has(k('assessment', 'tj-speaking-01'), 'measures', k('skill', 'speaking'))).toBe(true);
    expect(graph.outgoing(k('destination', 'toefl-junior-assessments'), 'contains').some((e) => e.to === k('assessment', 'toefl-ibt-reading'))).toBe(false);
    expect(graph.outgoing(k('assessment', 'toefl-mini-test'), 'measures').map((e) => graph.get(e.to)?.id).sort()).toEqual(['language use', 'listening', 'reading']);
    expect(has(k('assessment', 'toefl-ibt-speaking'), 'measures', k('skill', 'speaking'))).toBe(false); // submission is not auto-graded
    expect(graphActivityRoute(graph, 'toefl-ibt-speaking')).toBe('toefl-ibt-mock');
    expect(graphActivityRoute(graph, 'toefl-ibt-imaginary')).toBeNull();
    expect(graphActivitySkills(graph, 'game:affix-architect')).toEqual(['vocabulary']);
  });
  it('records real demos, teacher links, books and survey pointers, not imagined unlocks', () => {
    expect(has(k('world', 'AI Academy'), 'contains', k('destination', 'interactive-demo'))).toBe(true);
    expect(has(k('destination', 'interactive-demo'), 'contains', k('activity', 'demo:auto-grader'))).toBe(true);
    expect(has(k('destination', 'teacher-command-center'), 'related-to', k('destination', 'resources'))).toBe(true);
    expect(has(k('learning-area', 'world-class-1'), 'contains', k('lesson', 'world-class-1-unit-12'))).toBe(true);
    expect(has(k('learning-area', 'world-class-1'), 'requires', k('requirement', 'clearance:teacher'))).toBe(true);
    expect(has(k('artifact', 'teacher-key'), 'points-to', k('destination', 'resources'))).toBe(true);
    expect(graph.outgoing(k('artifact', 'ancient-data-key'))).toEqual([]);
    expect(graph.nodes.some((n) => n.id === 'dark-matter-planet')).toBe(false);
    expect(graph.outgoing(k('achievement', 'horizon-pathfinder'), 'requires')).toEqual([]);
    expect(has(k('learning-area', 'last-light-archive'), 'requires', k('requirement', 'horizon:horizon'))).toBe(true);
    expect(graph.get(k('requirement', 'horizon:horizon'))?.thresholds).toEqual({ days: 90, active: 45, missions: 8, destinations: 12 });
    expect(graph.outgoing(k('destination', 'event-horizon'), 'requires')).toEqual([]); // public briefing
    expect(graph.edges.every((edge) => graph.get(edge.from) && graph.get(edge.to) && edge.source)).toBe(true);
  });
  it('validates the graph and lets new catalog activities drive decisions without new policy branches', () => {
    expect(() => createUniverseGraph({ nodes: [], edges: [{ from: 'missing', relation: 'contains', to: 'missing', source: 'test' }] })).toThrow();
    const customId = 'game:future-game';
    const extended = createUniverseGraph({ nodes: [...graph.nodes, { key: k('activity', customId), kind: 'activity', id: customId, title: 'Future game' }], edges: [...graph.edges,
      { from: k('destination', 'games'), relation: 'contains', to: k('activity', customId), source: 'test fixture' },
      { from: k('activity', customId), relation: 'opens-at', to: k('destination', 'games'), source: 'test fixture' },
      { from: k('activity', customId), relation: 'develops', to: k('skill', 'vocabulary'), source: 'test fixture' }] });
    const store = createCoreMemory({ read: () => null, write() {}, now: () => 10 });
    store.setScope('firebase:a'); store.complete(customId);
    const catalog = { ...readUniverseMemory(galaxy), graph: extended };
    expect(decideCore({ location: 'home', memory: store.getSnapshot(), catalog, access: {}, survey: null })).toMatchObject({ kind: 'PRACTICE', action: { route: 'games' }, evidence: [{ activity: customId }] });
    expect(graphActivityRoute(graph, customId)).toBeNull();
  });
  it('projects only the current store scope and never persists graph or decision proposals', () => {
    const store = createCoreMemory({ read: () => null, write() {}, now: () => 1 });
    expect(projectLearnerGraph(graph, store)).toBe(graph);
    store.setScope('firebase:a'); store.complete('game:affix-architect');
    const personal = projectLearnerGraph(graph, store);
    expect(personal.outgoing(k('user', 'firebase:a'), 'completed')[0].to).toBe(k('activity', 'game:affix-architect'));
    store.setScope('firebase:b');
    const other = projectLearnerGraph(graph, store);
    expect(other.get(k('user', 'firebase:a'))).toBeUndefined();
    expect(other.outgoing(k('user', 'firebase:b'), 'completed')).toEqual([]);
    store.setScope(null); expect(projectLearnerGraph(graph, store)).toBe(graph);
    const proposed = projectRecommendation(graph, 'games');
    expect(proposed.outgoing(k('recommendation', 'current'), 'suggests')[0].to).toBe(k('destination', 'games'));
    expect(graph.get(k('recommendation', 'current'))).toBeUndefined();
    expect(projectRecommendation(graph, 'unknown')).toBe(graph);
  });
});
