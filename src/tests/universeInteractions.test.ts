// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getCoreInteractionContext, reportMapInteraction, reportUniverse, selectUniverseRoute, subscribeCoreInteractions } from '../lib/universeInteractions';

const script = readFileSync('public/assets/js/cmc-universe-interactions.js', 'utf8');
const key = 'cmc-universe-interactions-v1';
const boot = () => runInNewContext(script, { window });
beforeEach(() => { window.sessionStorage.clear(); boot(); });
afterEach(() => { delete window.CMCUniverseInteractions; vi.restoreAllMocks(); });

describe('CMC AI Core interaction context', () => {
  it('reports a map selection without claiming arrival and preserves it until arrival', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeCoreInteractions(listener);
    reportMapInteraction({ action: 'destination_selected', target: 'library' });
    reportMapInteraction({ action: 'destination_locked', target: 'lms-workspace' });
    reportMapInteraction({ action: 'destination_entered', target: 'lms-workspace' });
    expect(getCoreInteractionContext().lastEntered).toBeNull();
    expect(getCoreInteractionContext().lastSelected?.target).toBe('library');
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    reportUniverse('destination_entered', 'library', 'app');
    expect(getCoreInteractionContext().lastEntered?.target).toBe('library');
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('accepts a future map world, validates the schema, and excludes incidental data', () => {
    reportMapInteraction({ action: 'destination_selected', target: 'future-world-14', user: 'do not store' });
    reportMapInteraction({ action: 'destination_selected', target: 'https://not-a-route.invalid/' });
    reportMapInteraction({ action: 'lesson_completed', target: 'future-world-14' });
    selectUniverseRoute('arbitrary-unknown-route');
    expect(getCoreInteractionContext().recent).toHaveLength(1);
    expect(getCoreInteractionContext().latest).toEqual({ type: 'destination_selected', source: 'map', target: 'future-world-14', at: expect.any(Number) });
    expect(window.sessionStorage.getItem(key)).not.toContain('user');
  });

  it('holds bounded, immutable history through a standalone document handoff', () => {
    const isolated = () => {
      const doc = { sessionStorage: window.sessionStorage, addEventListener: vi.fn(), CMCUniverseInteractions: undefined as typeof window.CMCUniverseInteractions };
      runInNewContext(script, { window: doc });
      return doc.CMCUniverseInteractions!;
    };
    for (let i = 0; i < 90; i++) reportUniverse('artifact_discovered', `relic-${i}`, 'map');
    const original = getCoreInteractionContext();
    expect(original.recent).toHaveLength(64);
    expect(original.recent[0].target).toBe('relic-26');
    expect(Object.isFrozen(original.recent)).toBe(true);
    expect(Object.isFrozen(original.latest)).toBe(true);
    const bridge = isolated();
    bridge.publish({ type: 'destination_entered', target: 'teacher-command-center', source: 'bridge' });
    expect(isolated().getSnapshot().lastEntered?.target).toBe('teacher-command-center');
  });

  it('handles refused storage and isolates a failing subscriber', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('disabled'); });
    subscribeCoreInteractions(() => { throw new Error('subscriber'); });
    const listener = vi.fn();
    subscribeCoreInteractions(listener);
    expect(() => reportUniverse('assessment_completed', 'toefl-mini-test', 'assessment')).not.toThrow();
    expect(getCoreInteractionContext().latest?.type).toBe('assessment_completed');
    expect(listener).toHaveBeenCalledOnce();
  });

  it('coalesces duplicate anchor and React notifications, not later intentional selections', async () => {
    selectUniverseRoute('games');
    selectUniverseRoute('games');
    await Promise.resolve();
    selectUniverseRoute('games');
    expect(getCoreInteractionContext().recent).toHaveLength(2);
  });
});
