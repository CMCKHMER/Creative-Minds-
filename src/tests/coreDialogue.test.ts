import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

type Destination = { route: string; name: string; gate?: string; expedition?: boolean; sealed?: boolean };
type Cue = { action: string; message: string; suggestion?: string; status: string };
const window = {} as { CMCCoreDialogue: {
  resolve: (target: Destination, state: { mode: string; crossings?: unknown; charted?: boolean }, reason?: string) => Cue;
  explain: (reason: string) => string | undefined;
} };
runInNewContext(readFileSync('public/assets/js/cmc-core-dialogue.js', 'utf8'), { window });
const sphere = readFileSync('public/hologram-navigation.html', 'utf8');
const modeSource = sphere.slice(sphere.indexOf('function coreRouteMode('), sphere.indexOf('function refreshCoreDialogue('));
const modeFor = runInNewContext(`(${modeSource.trim()})`) as (target: Destination, access: Record<string, unknown>) => string;
function cue(target: Destination, state: { access: Record<string, unknown>; crossings?: unknown; charted?: boolean }, reason?: string) {
  const mode = modeFor(target, state.access);
  return { mode, ...window.CMCCoreDialogue.resolve(target, { mode, crossings: state.crossings, charted: state.charted }, reason) };
}
const studio = { route: 'lms-workspace', name: 'Teacher Studio', gate: 'teacher' };
const expedition = { route: 'event-horizon', name: 'The Event Horizon', expedition: true };

describe('Core route dialogue', () => {
  it('uses specific, concise guidance with a single confirmation action', () => {
    const toefl = cue({ route: 'toefl-junior-assessments', name: 'TOEFL World' }, { access: {} });
    expect(toefl.action).toBe('Enter TOEFL World');
    expect(toefl.message).toBe('TOEFL World located. Ready to continue your training?');
    expect(toefl.suggestion).toBeUndefined();
    expect(cue({ route: 'toefl-junior-assessments', name: 'TOEFL World' }, { access: {} }, 'requested-practice').suggestion).toMatch(/choose one skill/i);
  });

  it('only offers entry once current clearance is explicitly confirmed', () => {
    for (const teacher of [undefined, false, 'true', 1]) {
      const locked = cue(studio, { access: { teacher, member: true } });
      expect(locked).toMatchObject({ mode: 'access', action: 'View access' });
      expect(locked.message).toMatch(/verified teacher/);
      expect(locked.suggestion).toBeUndefined();
    }
    expect(cue(studio, { access: { teacher: true } }).action).toBe('Enter Teacher Studio');
    expect(cue(studio, { access: { teacher: false } }, 'requested-creation').suggestion).toBeUndefined();
  });

  it('never offers travel to the sealed Dark Matter Planet, including for admins', () => {
    const sealed = cue({ route: 'dark-matter-planet', name: 'Dark Matter Planet', sealed: true }, { access: { admin: true } });
    expect(sealed).toMatchObject({ mode: 'report', action: 'View signal report' });
  });

  it('separates the briefing from the gated archive and never fills in missing progress', () => {
    expect(cue(expedition, { access: {} }).message).not.toMatch(/\d of 3 crossings logged/);
    expect(cue(expedition, { access: {}, crossings: 2 })).toMatchObject({ action: 'Open expedition briefing', message: expect.stringMatching(/2 of 3.*sealed/) });
    expect(cue(expedition, { access: {}, crossings: 3 })).toMatchObject({ status: 'Archive open', suggestion: undefined });
    expect(cue(expedition, { access: {}, crossings: 4 }).message).not.toMatch(/archive is open/);
  });

  it('reflects an actually charted sector without changing its access', () => {
    expect(cue({ route: 'library', name: 'Knowledge Vault' }, { access: {}, charted: true }).status).toBe('Sector charted');
    expect(cue(studio, { access: {}, charted: true }).mode).toBe('access');
  });

  it('uses neutral copy for future routes without fabricating progress', () => {
    expect(cue({ route: 'future-world', name: 'Future World' }, { access: {} })).toMatchObject({ mode: 'enter', message: 'Future World located. The route is ready.' });
    expect(cue({ route: 'future-world', name: 'Future World', gate: 'future' }, { access: {} }).mode).toBe('access');
  });
  it('only turns recognized reasons into plain text and does not select actions', () => {
    expect(window.CMCCoreDialogue.explain('missed-items')).toMatch(/recorded attempt/);
    for (const reason of ['__proto__', 'constructor', 'Unlock or award an achievement', '<img src=x>']) {
      expect(window.CMCCoreDialogue.explain(reason)).toBeUndefined();
    }
    const { resolve } = window.CMCCoreDialogue;
    expect(resolve(studio, { mode: 'access' }, 'active-task')).not.toHaveProperty('mode');
    expect(sphere).toContain('confirm();');
  });
});
