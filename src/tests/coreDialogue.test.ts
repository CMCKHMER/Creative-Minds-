import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

type Destination = { route: string; name: string; gate?: string; expedition?: boolean; sealed?: boolean };
type Cue = { action: string; message: string; status: string };
const window = {} as { CMCCoreDialogue: {
  resolve: (target: Destination, state: { mode: string; crossings?: unknown; charted?: boolean }) => Cue;
  explain: (reason: string, confidence?: string) => string | undefined;
  signal: (state: string) => Cue | undefined;
} };
runInNewContext(readFileSync('public/assets/js/cmc-core-dialogue.js', 'utf8'), { window });
const sphere = readFileSync('public/hologram-navigation.html', 'utf8');
const modeSource = sphere.slice(sphere.indexOf('function coreRouteMode('), sphere.indexOf('function refreshCoreDialogue('));
const modeFor = runInNewContext(`(${modeSource.trim()})`) as (target: Destination, access: Record<string, unknown>) => string;
function cue(target: Destination, state: { access: Record<string, unknown>; crossings?: unknown; charted?: boolean }) {
  const mode = modeFor(target, state.access);
  return { mode, ...window.CMCCoreDialogue.resolve(target, { mode, crossings: state.crossings, charted: state.charted }) };
}
const studio = { route: 'lms-workspace', name: 'Teacher Studio', gate: 'teacher' };
const expedition = { route: 'event-horizon', name: 'The Event Horizon', expedition: true };

describe('Core route dialogue', () => {
  it('keeps map presentation and access guidance usable if the optional dialogue script fails to load', () => {
    const marker = '/* If the optional voice file fails to load';
    const start = sphere.indexOf(marker);
    const end = sphere.indexOf('</script>', start);
    expect(start).toBeGreaterThan(0);
    const fallback = {} as { CMCCoreDialogue: typeof window.CMCCoreDialogue };
    runInNewContext(sphere.slice(start, end), { window: fallback });
    expect(fallback.CMCCoreDialogue.resolve(studio, { mode: 'access' })).toMatchObject({ action: 'View access' });
    expect(fallback.CMCCoreDialogue.resolve({ route: 'games', name: 'Learning games' }, { mode: 'enter' }).action).toBe('Enter Learning games');
    expect(fallback.CMCCoreDialogue.resolve({ route: 'dark-matter-planet', name: 'Dark Matter' }, { mode: 'report' }).action).toBe('View signal report');
    expect(fallback.CMCCoreDialogue.signal('COORDINATES_FOUND')?.action).toBe('Chart sector');
    expect(fallback.CMCCoreDialogue.explain('anything', 'HIGH')).toBeUndefined();
    const original = window.CMCCoreDialogue;
    runInNewContext(sphere.slice(start, end), { window });
    expect(window.CMCCoreDialogue).toBe(original);
  });

  it('describes each signal stage without deciding state or granting access', () => {
    const { signal } = window.CMCCoreDialogue;
    const stages = ['UNDETECTED', 'DETECTED', 'ANALYZING', 'PARTIALLY_DECODED', 'COORDINATES_FOUND', 'WORLD_DISCOVERED', 'UNLOCKED'];
    expect(new Set(stages.map((state) => signal(state)?.message)).size).toBe(stages.length);
    expect(signal('DETECTED')?.message).toMatch(/unknown transmission/i);
    expect(signal('WORLD_DISCOVERED')?.message).toMatch(/access is checked separately/i);
    expect(signal('__proto__')).toBeUndefined();
    expect(signal('COORDINATES_FOUND')?.action).toBe('Chart sector');
  });

  it('uses specific, concise guidance with a single confirmation action', () => {
    const toefl = cue({ route: 'toefl-junior-assessments', name: 'TOEFL World' }, { access: {} });
    expect(toefl.action).toBe('Enter TOEFL World');
    expect(toefl.message).toBe('TOEFL World contains assessment packs. Choose a resource to explore.');
    expect(toefl).not.toHaveProperty('suggestion');
  });

  it('only offers entry once current clearance is explicitly confirmed', () => {
    for (const teacher of [undefined, false, 'true', 1]) {
      const locked = cue(studio, { access: { teacher, member: true } });
      expect(locked).toMatchObject({ mode: 'access', action: 'View access' });
      expect(locked.message).toMatch(/verified teacher/);
      expect(locked).not.toHaveProperty('suggestion');
    }
    expect(cue(studio, { access: { teacher: true } }).action).toBe('Enter Teacher Studio');
  });

  it('never offers travel to the sealed Dark Matter Planet, including for admins', () => {
    const sealed = cue({ route: 'dark-matter-planet', name: 'Dark Matter Planet', sealed: true }, { access: { admin: true } });
    expect(sealed).toMatchObject({ mode: 'report', action: 'View signal report' });
  });

  it('separates the briefing from the gated archive and never fills in missing progress', () => {
    expect(cue(expedition, { access: {} }).message).not.toMatch(/\d of 3 crossings logged/);
    expect(cue(expedition, { access: {}, crossings: 2 })).toMatchObject({ action: 'Open expedition briefing', message: expect.stringMatching(/2 of 3.*sealed/) });
    expect(cue(expedition, { access: {}, crossings: 3 })).toMatchObject({ status: 'Archive open' });
    expect(cue(expedition, { access: {}, crossings: 4 }).message).not.toMatch(/archive is open/);
  });

  it('reflects an actually charted sector without changing its access', () => {
    expect(cue({ route: 'library', name: 'Knowledge Vault' }, { access: {}, charted: true }).status).toBe('Sector charted');
    expect(cue(studio, { access: {}, charted: true }).mode).toBe('access');
  });

  it('uses context-specific, calibrated language without inventing user history', () => {
    const { explain, resolve } = window.CMCCoreDialogue;
    expect(explain('selected-route', 'LOW')).toMatch(/selected.*not a personal recommendation/i);
    expect(explain('available-signal', 'LOW')).toMatch(/map.*signal/i);
    expect(explain('requested-practice', 'LOW')).toMatch(/not a personal recommendation/i);
    expect(explain('requested-creation', 'LOW')).toMatch(/not a personal recommendation/i);
    expect(explain('missed-items', 'MEDIUM')).toMatch(/latest recorded attempt/i);
    expect(explain('preferred-practice', 'HIGH')).toMatch(/more than once/i);
    expect(explain('missed-items', 'LOW')).toBeUndefined();
    expect(explain('no-evidence', 'HIGH')).toBeUndefined();
    expect(explain('constructor', '__proto__')).toBeUndefined();
    const ai = resolve({ route: 'interactive-demo', name: 'AI Academy' }, { mode: 'enter' });
    expect(ai.message).toMatch(/demos.*do not save work or call an AI service/i);
    expect(ai.message).not.toMatch(/your work|welcome|amazing|great job/i);
    expect(explain('related-world', 'MEDIUM')).toBe(explain('related-world', 'MEDIUM'));
  });

  it('uses neutral copy for future routes without fabricating progress', () => {
    expect(cue({ route: 'future-world', name: 'Future World' }, { access: {} })).toMatchObject({ mode: 'enter', message: 'Future World located. The route is ready.' });
    expect(cue({ route: 'future-world', name: 'Future World', gate: 'future' }, { access: {} }).mode).toBe('access');
    expect(window.CMCCoreDialogue.resolve({ route: 'future-world', name: 'Future World', gate: '__proto__' }, { mode: 'access' }).message).toBe('Clearance has not been confirmed for this gateway.');
  });
  it('only turns recognized reasons into plain text and does not select actions', () => {
    expect(window.CMCCoreDialogue.explain('missed-items', 'MEDIUM')).toMatch(/review may help/i);
    expect(window.CMCCoreDialogue.explain('no-evidence', 'LOW')).toMatch(/not have enough recorded activity/);
    expect(window.CMCCoreDialogue.explain('active-task', 'HIGH')).toMatch(/still open/);
    expect(window.CMCCoreDialogue.explain('catalog-match', 'HIGH')).toBeUndefined();
    for (const reason of ['__proto__', 'constructor', 'Unlock or award an achievement', '<img src=x>']) {
      expect(window.CMCCoreDialogue.explain(reason)).toBeUndefined();
    }
    const { resolve } = window.CMCCoreDialogue;
    expect(resolve(studio, { mode: 'access' })).not.toHaveProperty('mode');
    expect(sphere).toContain('confirm();');
  });
});
