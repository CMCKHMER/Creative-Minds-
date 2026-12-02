import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

type Cue = { state: string; target: string | null };
type Presence = {
  begin(id: number, route: string): void;
  resolve(id: number, recommended: boolean): void;
  show(state: string, target?: string): void;
  listen(): void;
  cancel(): void;
  sample(): Cue & { progress: number };
};
const window = {} as { CMCCorePresence: { create(now: () => number, publish: (cue: Cue) => void): Presence } };
runInNewContext(readFileSync('public/assets/js/cmc-core-presence.js', 'utf8'), { window });
function clock() {
  let now = 0;
  const cues: Cue[] = [];
  const presence = window.CMCCorePresence.create(() => now, (cue) => cues.push(cue));
  return { presence, cues, advance: (ms: number) => { now += ms; return presence.sample(); } };
}

describe('Core presence (display only)', () => {
  it('presents the real response through an ordered, bounded visual sequence', () => {
    const { presence, advance, cues } = clock();
    expect(presence.sample().state).toBe('IDLE');
    presence.begin(1, 'brain-lounge');
    presence.resolve(1, true);
    expect(advance(459).state).toBe('LISTENING');
    expect(advance(1).state).toBe('THINKING');
    expect(advance(600)).toMatchObject({ state: 'RECOMMENDING', target: 'brain-lounge' });
    expect(advance(1500).state).toBe('IDLE');
    expect(cues.map(({ state }) => state)).toEqual(['LISTENING', 'THINKING', 'RECOMMENDING', 'IDLE']);
    expect(cues.every(Object.isFrozen)).toBe(true);
  });

  it('rejects stale results and does not depict a recommendation on abstention', () => {
    const { presence, advance } = clock();
    presence.begin(1, 'brain-lounge');
    advance(460);
    presence.begin(2, 'brain-lounge');
    presence.resolve(1, true);
    expect(advance(600).state).toBe('THINKING');
    presence.resolve(2, false);
    expect(presence.sample().state).toBe('IDLE');
    presence.begin(3, 'library');
    presence.cancel();
    presence.resolve(3, true);
    expect(advance(6000).state).toBe('IDLE');
  });

  it('keeps a lock steady and preserves a real route unlock through refresh', () => {
    const { presence, advance } = clock();
    presence.show('LOCKED', 'lms-workspace');
    presence.show('ACHIEVEMENT');
    expect(advance(8000).state).toBe('LOCKED');
    presence.show('UNLOCKED', 'lms-workspace');
    presence.begin(1, 'lms-workspace');
    presence.resolve(1, true);
    expect(advance(1200)).toMatchObject({ state: 'UNLOCKED', target: 'lms-workspace' });
    expect(advance(1000).state).toBe('IDLE');
  });

  it('expires ambient cues and unanswered requests without fabricating an outcome', () => {
    const { presence, advance } = clock();
    for (const state of ['DISCOVERY', 'WARNING', 'ACHIEVEMENT']) {
      presence.show(state);
      expect(presence.sample().state).toBe(state);
      expect(advance(2500).state).toBe('IDLE');
    }
    presence.listen();
    expect(advance(460).state).toBe('IDLE');
    presence.begin(1, 'library');
    expect(advance(460).state).toBe('THINKING');
    expect(advance(3400).state).toBe('IDLE');
  });
});

describe('audio-linked presence', () => {
  it('holds speaking for the audio lifecycle and finishes without overriding newer cues', () => {
    let now = 0;
    const root = window.CMCCorePresence.create(() => now, () => {}) as Presence & { speaking(): void; finished(): void };
    root.begin(1, 'library'); root.speaking();
    now += 10000; expect(root.sample().state).toBe('SPEAKING');
    root.finished(); expect(root.sample().state).toBe('FINISHED');
    now += 500; expect(root.sample().state).toBe('IDLE');
    root.speaking(); root.show('WARNING'); root.finished();
    expect(root.sample().state).toBe('WARNING');
  });
});
