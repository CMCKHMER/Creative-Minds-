import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { buildContentIndex, completionState, contentStatus, searchContent, validateContentIndex } from '../lib/coreContent';
import { readUniverseMemory } from '../lib/coreUniverseCatalog';
import { createCoreMemory } from '../lib/coreMemory';
import { decideCore, type DecisionContext } from '../lib/coreDecision';
import { explainCoreDecision } from '../lib/coreDecisionVoice';
import { BRAIN_GAMES } from '../games/registry';
import { LEARNING_GAMES } from '../data/learningGames';
import { KID_GRADE_RESOURCES } from '../data/kidGradeResources';
import { RESOURCE_CATALOG } from '../data/landingData';
import { CLASSROOM_ASSIGNMENTS } from '../data/assignments';

const fixture = { window: {} as Window, document: { currentScript: { hasAttribute: () => true } } };
runInNewContext(readFileSync('public/assets/js/cmc-galaxy-worlds.js', 'utf8'), fixture);
const catalog = readUniverseMemory(fixture.window.CMCGalaxy);
const items = buildContentIndex(catalog);
const store = createCoreMemory({ read: () => null, write() {}, now: () => 1000 });
store.setScope('firebase:test');
const context = (extra: Partial<DecisionContext> = {}): DecisionContext => ({ catalog, memory: store.getSnapshot(), location: 'home', access: { account: true }, survey: null, ...extra });

describe('normalized content inventory', () => {
  it('indexes actual material, destination and non-activity knowledge without treating unknown as available', () => {
    expect(items.find((i) => i.id === 'game:affix-architect')).toMatchObject({ title: 'Affix Architect', route: 'games', type: 'game', skills: ['vocabulary'] });
    for (const type of ['lesson', 'assessment', 'teacher-resource', 'student-activity', 'destination', 'achievement', 'artifact', 'learning-area']) expect(items.some((item) => item.type === type)).toBe(true);
    expect(items.some((item) => item.id === 'activity:demo:auto-grader' && item.route === 'interactive-demo')).toBe(true);
    expect(items.filter((item) => item.type === 'achievement').every((item) => !item.recommendable)).toBe(true);
    expect(items.filter((item) => item.id.startsWith('lesson:world-class-1-unit')).every((item) => item.availability === 'unknown' && !item.recommendable)).toBe(true);
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    expect(validateContentIndex(items, catalog, context().memory, { account: true }, null).filter((issue) => issue.code === 'broken-route' || issue.code === 'duplicate-id')).toEqual([]);
  });
  it('checks known item routes and source files in the repository', () => {
    for (const grade of KID_GRADE_RESOURCES) for (const material of grade.materials) {
      if (material.href.startsWith('./')) expect(existsSync(`public/${material.href.slice(2).split(/[?#]/)[0]}`), material.href).toBe(true);
      else expect(items.find((i) => i.id === `student:${material.id}`)?.availability).toBe('unknown');
    }
    for (const game of LEARNING_GAMES) if (game.externalUrl?.startsWith('./')) expect(existsSync(`public/${game.externalUrl.slice(2)}`), game.externalUrl).toBe(true);
    for (const game of BRAIN_GAMES) if (game.status === 'live' && game.mode === 'standalone') expect(existsSync(`public/${game.launchUrl!.replace(/^\.\//, '')}`), game.launchUrl).toBe(true);
    for (const resource of RESOURCE_CATALOG) expect(CLASSROOM_ASSIGNMENTS[resource.id], resource.id).toBeDefined();
    for (const item of items.filter((x) => x.recommendable)) expect(catalog.destinations.some((d) => d.id === item.route), item.id).toBe(true);
  });
  it('fails closed on missing access, survey state, share state and unhandled prerequisites', () => {
    const game = items.find((i) => i.id === 'game:affix-architect')!;
    const book = items.find((i) => i.id.startsWith('workbook:'))!;
    const shared = items.find((i) => i.type === 'student-activity' && i.availability === 'unknown')!;
    expect(contentStatus(game, catalog, {}, null)).toBe('unknown');
    expect(contentStatus(game, catalog, { account: false }, null)).toBe('locked');
    expect(contentStatus(game, catalog, { account: true }, null)).toBe('available');
    expect(contentStatus(book, catalog, { account: true }, null)).toBe('unknown');
    expect(contentStatus(book, catalog, { account: true }, { charted: [], signal: null })).toBe('locked');
    expect(contentStatus(book, catalog, { account: true }, { charted: ['library'], signal: null })).toBe('available');
    expect(contentStatus(shared, catalog, { account: true }, null)).toBe('unknown');
    expect(contentStatus({ ...game, prerequisites: [{ type: 'future-policy', id: 'x' }] }, catalog, { account: true }, null)).toBe('unknown');
  });
  it('detects duplicates, missing titles, broken routes, removed history, stale and locked recommendations', () => {
    const game = items.find((i) => i.id === 'game:affix-architect')!;
    const broken = { ...game, id: 'broken', title: '', route: 'nonexistent' };
    const snapshot = { ...context().memory, learning: { ...context().memory.learning, completedActivities: [{ id: 'game:removed', count: 1 }] } };
    const issues = validateContentIndex([...items, game, broken], catalog, snapshot, { account: false }, null, { id: game.id, route: 'games', title: 'Old title' });
    expect(issues.map((i) => i.code)).toEqual(expect.arrayContaining(['duplicate-id', 'missing-content', 'broken-route', 'removed-memory', 'outdated-recommendation']));
    expect(validateContentIndex(items, catalog, snapshot, { account: false }, null, { id: game.id, route: 'games', title: game.title })).toContainEqual({ code: 'locked-recommendation', id: game.id });
    expect(validateContentIndex(items, catalog, snapshot, { account: true }, null, { id: game.id, route: 'old-route', title: game.title })).toContainEqual({ code: 'outdated-recommendation', id: game.id });
    expect(completionState(game, snapshot)).toBe('unknown');
  });
  it('recommends only a real, accessible item for exact content searches, and rechecks changes', () => {
    const ids = searchContent(items, 'Affix Architect');
    expect(ids).toContain('game:affix-architect');
    const request = { type: 'search' as const, candidates: [], contentIds: ids };
    const decision = decideCore(context(), request);
    expect(decision).toMatchObject({ action: { type: 'open-route', route: 'games' }, content: { id: 'game:affix-architect', title: 'Affix Architect' } });
    expect(decideCore(context({ access: { account: false } }), request).action).toBeNull();
    expect(decideCore(context({ access: {} }), request).action).toBeNull();
    const removed = { ...catalog, destinations: catalog.destinations.filter((d) => d.id !== 'games') };
    expect(decideCore(context({ catalog: removed }), request).action).toBeNull();
    expect(searchContent(items, 'This title does not exist')).toEqual([]);
    expect(explainCoreDecision(decideCore(context()))).toBe("I don't currently have a strong activity to recommend here. You can explore this world manually.");
  });
});
