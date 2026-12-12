import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { decideCore, type DecisionContext } from '../lib/coreDecision';
import { explainCoreEvidence } from '../lib/coreDecisionVoice';
import { createCoreMemory } from '../lib/coreMemory';
import { readUniverseMemory } from '../lib/coreUniverseCatalog';
import { searchCore, CORE_RECOMMENDATION_SCORE } from '../lib/coreSearch';

const game = 'game:affix-architect';
const fixture = { window: {} as Window, document: { currentScript: { hasAttribute: () => true } } };
runInNewContext(readFileSync('public/assets/js/cmc-galaxy-worlds.js', 'utf8'), fixture);
const catalog = readUniverseMemory(fixture.window.CMCGalaxy);
function setup() {
  let now = 1;
  const memory = createCoreMemory({ read: () => null, write() {}, now: () => (now += 500) });
  memory.setScope('firebase:reader');
  const context = (fields: Partial<DecisionContext> = {}): DecisionContext => ({ memory: memory.getSnapshot(), location: 'home', survey: null, access: { account: true }, catalog, ...fields });
  const feedback = (id: string, type: 'recommendation_accepted' | 'recommendation_dismissed') => memory.observe({ type, target: id, source: 'core', at: now += 500 });
  return { memory, context, feedback };
}
const query = (text: string) => ({ type: 'search' as const, candidates: searchCore(text).filter(({ score }) => score === CORE_RECOMMENDATION_SCORE).map(({ page }) => page.id) });

describe('Core decision policy', () => {
  it('returns no recommendation rather than guessing or inventing permission', () => {
    const { context, memory } = setup();
    expect(decideCore(context())).toMatchObject({ kind: 'NO_RECOMMENDATION', reason: 'no-evidence', action: null, confidence: 'LOW', evidence: [] });
    expect(decideCore(context(), query('Unmatched search'))).toMatchObject({ action: null });
    expect(decideCore(context(), { type: 'selected', route: 'not-a-real-route' })).toMatchObject({ action: null });
    expect(decideCore(context(), { type: 'selected', route: 'toefl-mini-test' })).toMatchObject({ action: null });
    memory.setScope(undefined);
    expect(decideCore(context({ survey: { charted: [], signal: { ring: 'mid', signal: 'fracture' } } })).kind).toBe('NO_RECOMMENDATION');
  });

  it('uses an active local task first, but does not infer resumability from an old start', () => {
    const { memory, context } = setup();
    const stop = memory.startTask(game);
    const location = 'games';
    expect(decideCore(context({ location }))).toMatchObject({ kind: 'CONTINUE', action: { type: 'stay' } });
    expect(decideCore(context()).kind).not.toBe('CONTINUE');
    stop();
    expect(decideCore(context({ location })).kind).not.toBe('CONTINUE');
    expect(decideCore(context({ location }), query('Recommend a learning game')).kind).toBe('PRACTICE');
  });

  it('uses latest actual missed items, not blanks or superseded attempts', () => {
    const { memory, context } = setup();
    memory.recordResult({ id: 'toefl-mini-test', correct: 0, answered: 0, total: 8 });
    expect(decideCore(context({ access: { member: true } })).kind).toBe('NO_RECOMMENDATION');
    memory.recordResult({ id: 'toefl-mini-test', correct: 1, answered: 2, total: 8 });
    expect(decideCore(context({ access: { member: false } })).kind).toBe('NO_RECOMMENDATION');
    expect(decideCore(context({ access: { member: true } }))).toMatchObject({ kind: 'REVIEW', reason: 'missed-items', action: { type: 'open-route', route: 'toefl-mini-test' } });
    memory.recordResult({ id: 'toefl-mini-test', correct: 2, answered: 2, total: 8 });
    expect(decideCore(context({ access: { member: true } })).kind).toBe('NO_RECOMMENDATION');
  });

  it('uses real completions, respects recent recommendation feedback, and lets a direct request override it', () => {
    const { memory, context, feedback } = setup();
    memory.complete(game);
    expect(decideCore(context())).toMatchObject({ kind: 'PRACTICE', reason: 'recent-practice', action: { route: 'games' } });
    feedback('games', 'recommendation_dismissed');
    // Closing or navigation alone is not an explicit negative rating.
    expect(decideCore(context()).action).toMatchObject({ route: 'games' });
    expect(decideCore(context(), query('Recommend a learning game'))).toMatchObject({ kind: 'PRACTICE', action: { route: 'games' } });
    const before = memory.getSnapshot();
    expect(decideCore(context())).toEqual(decideCore(context()));
    expect(memory.getSnapshot()).toBe(before);
  });

  it('uses repeated explicit feedback, not one rating, and lets preferences evolve', () => {
    const { memory, context } = setup();
    memory.complete(game);
    const rate = (response: 'helpful' | 'not-for-me') => memory.recordRecommendationFeedback({ type: 'PRACTICE', destination: 'games', context: 'home', response }, memory.captureIdentity());
    expect(rate('not-for-me')).toBe(true);
    expect(decideCore(context()).action).toMatchObject({ route: 'games' });
    expect(rate('not-for-me')).toBe(true);
    expect(decideCore(context()).action).not.toMatchObject({ route: 'games' });
    expect(decideCore(context(), { type: 'selected', route: 'games' }).action).toMatchObject({ route: 'games' });
    expect(rate('helpful')).toBe(true); expect(rate('helpful')).toBe(true);
    expect(decideCore(context()).action).toMatchObject({ route: 'games' });
    rate('not-for-me'); rate('not-for-me');
    expect(decideCore(context({ now: 31 * 86_400_000 })).action).toMatchObject({ route: 'games' });
  });

  it('uses category feedback only to rank already-grounded candidates and explains the signal', () => {
    const { memory, context } = setup();
    const candidateCatalog = { ...catalog, destinations: catalog.destinations.map((entry) => entry.id === 'brain-lounge'
      ? { ...entry, connectedDestinations: ['games', 'resources'] } : entry) };
    const contextFor = () => context({ location: 'brain-lounge', catalog: candidateCatalog });
    expect(decideCore(contextFor()).target).toBe('games');
    const rate = () => memory.recordRecommendationFeedback({ type: 'EXPLORE', destination: 'resources', context: 'brain-lounge', response: 'helpful' }, memory.captureIdentity());
    rate(); expect(decideCore(contextFor()).target).toBe('games');
    rate(); const choice = decideCore(contextFor());
    expect(choice.target).toBe('resources');
    expect(choice.evidence).toContainEqual({ type: 'feedback-pattern', count: 2, response: 'helpful' });
    expect(explainCoreEvidence(choice)).toMatch(/recent feedback.*2 ratings/i);
    expect(decideCore(context({ location: 'home' })).kind).toBe('NO_RECOMMENDATION');
  });

  it('can use repeated completion preferences after the tab context has cleared', () => {
    const saved = new Map<string, unknown>();
    let at = 0;
    const memory = createCoreMemory({ read: (_, key) => saved.get(key), write: (_, key, value) => { saved.set(key, value); }, now: () => at += 500 });
    memory.setScope('firebase:reader');
    memory.complete(game);
    memory.complete(game);
    memory.setScope(null);
    memory.setScope('firebase:reader');
    expect(decideCore({ ...setup().context(), memory: memory.getSnapshot() })).toMatchObject({ kind: 'PRACTICE', reason: 'preferred-practice', action: { route: 'games' } });
  });

  it('explores a related public destination and never turns uncharted sectors into unsolicited entry routes', () => {
    const { context } = setup();
    expect(decideCore(context({ location: 'brain-lounge' }))).toMatchObject({ kind: 'EXPLORE', action: { route: 'games' } });
    expect(decideCore(context({ location: 'resources' })).action).not.toMatchObject({ route: 'library' });
    // A shared atlas label is not evidence of a link, even when the vault is charted.
    expect(decideCore(context({ location: 'resources', survey: { charted: ['library'], signal: null } })).action).toBeNull();
    // Direct, user-selected catalog links retain their existing behavior.
    expect(decideCore(context(), { type: 'selected', route: 'library' })).toMatchObject({ kind: 'EXPLORE', action: { route: 'library' } });
  });

  it('distinguishes a real map bearing from a sealed signal and does not expose a hidden route', () => {
    const { context } = setup();
    expect(decideCore(context({ survey: { charted: [], signal: { ring: 'mid', signal: 'fracture' } } }))).toMatchObject({ kind: 'DISCOVER', reason: 'available-signal', confidence: 'LOW', target: 'survey:fracture', evidence: [{ type: 'detectable-signal', ring: 'mid' }], action: { type: 'show-survey', ring: 'mid', signal: 'fracture' } });
    expect(decideCore(context({ access: { admin: true } }), { type: 'selected', route: 'dark-matter-planet' })).toMatchObject({ kind: 'NO_RECOMMENDATION', reason: 'sealed', action: null, evidence: [] });
    expect(decideCore(context({ crossings: 2 }), { type: 'selected', route: 'event-horizon' })).toMatchObject({ kind: 'EXPLORE', reason: 'expedition-briefing' });
  });

  it('only offers existing access requirements for known locks, and offers creation only with clearance', () => {
    const { context } = setup();
    expect(decideCore(context({ access: { teacher: false } }), query('Create a worksheet'))).toMatchObject({ kind: 'UNLOCK', reason: 'clearance-required', confidence: 'MEDIUM', evidence: [{ type: 'clearance' }], action: { type: 'view-access', route: 'lms-workspace' } });
    expect(decideCore(context({ access: { teacher: true } }), query('Create a worksheet'))).toMatchObject({ kind: 'CREATE', action: { type: 'open-route', route: 'lms-workspace' } });
    expect(decideCore(context({ access: { admin: false } }), { type: 'selected', route: 'users-admin' })).toMatchObject({ action: null });
  });
  it('makes confidence traceable to actual scoped observations and names only the evidence it used', () => {
    const { context, memory } = setup();
    const noEvidence = decideCore(context());
    expect(explainCoreEvidence(noEvidence)).toMatch(/no recorded activity/i);
    const direct = decideCore(context(), { type: 'selected', route: 'games' });
    expect(direct).toMatchObject({ target: 'games', confidence: 'LOW', evidence: [{ type: 'route-selection' }] });
    expect(explainCoreEvidence(direct)).toMatch(/you selected/iu);
    const match = decideCore(context(), query('Recommend a learning game'));
    expect(match).toMatchObject({ confidence: 'MEDIUM', evidence: [{ type: 'catalog-match' }] });
    expect(explainCoreEvidence(match)).toMatch(/not a judgment about your progress/);
    memory.complete(game);
    expect(decideCore(context())).toMatchObject({ confidence: 'MEDIUM', evidence: [{ type: 'recent-completion', activity: game }] });
    memory.complete(game);
    const repeat = decideCore(context());
    expect(repeat).toMatchObject({ confidence: 'HIGH', evidence: [{ type: 'repeated-completion', activity: game, count: 2 }] });
    expect(explainCoreEvidence(repeat)).toMatch(/2 completions for Affix Architect/);
    memory.startTask(game);
    expect(decideCore(context({ location: 'games' }))).toMatchObject({ confidence: 'HIGH', target: game, evidence: [{ type: 'open-task', activity: game }] });
    memory.setScope(null);
    expect(decideCore(context()).evidence).toEqual([]);
  });
});
