import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENTS, EMPTY_PROGRESS, XP_REWARDS, award, dayKey, daysBetween, earnedAchievements,
  completeActivity, knowledgeSummary, levelFor, liveStreak, newlyEarned, parseProgress, recentPages, registerDay, visitPage,
  type ProgressState,
} from '../lib/progress';

const base = (over: Partial<ProgressState> = {}): ProgressState => ({ ...EMPTY_PROGRESS, ...over });

describe('dayKey', () => {
  it('uses the local calendar day, zero-padded', () => {
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(dayKey(new Date(2026, 10, 28))).toBe('2026-11-28');
  });
});

describe('daysBetween', () => {
  it('counts whole days across month and year boundaries', () => {
    expect(daysBetween('2026-01-31', '2026-02-01')).toBe(1);
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2026-03-01', '2026-03-01')).toBe(0);
    expect(daysBetween('2026-03-05', '2026-03-01')).toBe(-4);
  });

  it('returns NaN for a malformed key rather than a wrong number', () => {
    expect(Number.isNaN(daysBetween('nope', '2026-01-01'))).toBe(true);
    expect(Number.isNaN(daysBetween('2026-01-01', ''))).toBe(true);
  });
});

describe('registerDay', () => {
  it('starts a streak at 1 on the first visit', () => {
    const { state, isNewDay, streak } = registerDay(base(), '2026-11-01');
    expect(isNewDay).toBe(true);
    expect(streak).toBe(1);
    expect(state.lastDay).toBe('2026-11-01');
    expect(state.days).toEqual(['2026-11-01']);
  });

  it('does nothing on a second visit the same day', () => {
    const first = registerDay(base(), '2026-11-01').state;
    const again = registerDay(first, '2026-11-01');
    expect(again.isNewDay).toBe(false);
    expect(again.state).toBe(first); // identity: no write, no re-render
    expect(again.streak).toBe(1);
  });

  it('advances the streak on the next consecutive day', () => {
    let s = registerDay(base(), '2026-11-01').state;
    s = registerDay(s, '2026-11-02').state;
    const third = registerDay(s, '2026-11-03');
    expect(third.streak).toBe(3);
    expect(third.state.days).toHaveLength(3);
  });

  it('restarts the streak after a missed day — a streak must be loseable', () => {
    const s = registerDay(base(), '2026-11-01').state;
    const afterGap = registerDay(s, '2026-11-04');
    expect(afterGap.streak).toBe(1);
  });

  it('survives a clock that moved backwards without inflating the streak', () => {
    const s = registerDay(base(), '2026-11-05').state;
    const back = registerDay(s, '2026-11-04');
    expect(back.streak).toBe(1);
  });

  it('caps the stored day list so storage cannot grow without bound', () => {
    let s = base();
    for (let i = 0; i < 420; i++) {
      const d = new Date(2025, 0, 1 + i);
      s = registerDay(s, dayKey(d)).state;
    }
    expect(s.days.length).toBeLessThanOrEqual(400);
  });
});

describe('liveStreak', () => {
  it('shows the stored streak on the day itself and the day after', () => {
    const s = base({ lastDay: '2026-11-10', streak: 4 });
    expect(liveStreak(s, '2026-11-10')).toBe(4);
    expect(liveStreak(s, '2026-11-11')).toBe(4);
  });

  it('reads 0 once a day has been missed', () => {
    const s = base({ lastDay: '2026-11-10', streak: 4 });
    expect(liveStreak(s, '2026-11-12')).toBe(0);
  });

  it('is 0 with no history', () => {
    expect(liveStreak(base(), '2026-11-10')).toBe(0);
  });
});

describe('levelFor', () => {
  it('starts at level 1 with no XP', () => {
    const l = levelFor(0);
    expect(l.level).toBe(1);
    expect(l.title).toBe('Visitor');
    expect(l.progress).toBe(0);
  });

  it('reports progress through the current band', () => {
    const l = levelFor(120); // band is 60 → 180
    expect(l.level).toBe(2);
    expect(l.progress).toBeCloseTo(0.5, 5);
  });

  it('clamps at the top level with a full bar', () => {
    const l = levelFor(99999);
    expect(l.progress).toBe(1);
    expect(Number.isFinite(l.ceiling)).toBe(false);
  });

  it('treats junk input as zero instead of producing NaN', () => {
    expect(levelFor(Number.NaN).level).toBe(1);
    expect(levelFor(-50).level).toBe(1);
  });
});

describe('award', () => {
  it('adds the reward for the kind', () => {
    expect(award(base(), 'dailyVisit').xp).toBe(XP_REWARDS.dailyVisit);
    expect(award(base({ xp: 10 }), 'complete').xp).toBe(10 + XP_REWARDS.complete);
  });

  it('is monotonic — XP never goes down', () => {
    let s = base();
    for (const kind of ['dailyVisit', 'explore', 'complete'] as const) s = award(s, kind);
    const before = s.xp;
    s = award(s, 'explore');
    expect(s.xp).toBeGreaterThan(before);
  });
});

describe('visitPage', () => {
  it('awards explore XP only the first time a page is opened', () => {
    const first = visitPage(base(), 'games', 1000);
    expect(first.xpGain).toBe(XP_REWARDS.explore);
    expect(first.state.seen).toEqual(['games']);
    expect(first.state.lastSeen.games).toBe(1000);

    const again = visitPage(first.state, 'games', 2000);
    expect(again.xpGain).toBe(0);
    expect(again.state.xp).toBe(first.state.xp);
    expect(again.state.lastSeen.games).toBe(2000); // timestamp still updates
  });

  it('grants achievements once, not on every visit', () => {
    const first = visitPage(base(), 'features');
    expect(first.unlocked.map((a) => a.id)).toEqual(['first-step']);
    expect(first.state.achievements).toContain('first-step');

    const second = visitPage(first.state, 'pricing');
    expect(second.unlocked.map((a) => a.id)).toEqual([]);
  });

  it('unlocks the explorer badge on the fifth distinct page', () => {
    const s = base();
    let last = visitPage(s, 'p1');
    for (const id of ['p2', 'p3', 'p4', 'p5']) last = visitPage(last.state, id);
    expect(last.state.seen).toHaveLength(5);
    expect(last.unlocked.map((a) => a.id)).toContain('explorer');
  });

  it('caps the seen list', () => {
    let s = base();
    for (let i = 0; i < 250; i++) s = visitPage(s, `page-${i}`).state;
    expect(s.seen.length).toBeLessThanOrEqual(200);
  });
});

describe('achievements', () => {
  it('are ordered and unique', () => {
    const ids = ACHIEVEMENTS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('newlyEarned excludes ones already held', () => {
    const state = base({ seen: ['a'] });
    expect(newlyEarned(state, []).map((a) => a.id)).toEqual(['first-step']);
    expect(newlyEarned(state, ['first-step'])).toEqual([]);
  });

  it('awards the streak badges from the stored streak', () => {
    expect(earnedAchievements(base({ streak: 7 })).map((a) => a.id)).toContain('streak-7');
  });
});

describe('recentPages', () => {
  it('returns newest first and excludes the current page', () => {
    const s = base({
      seen: ['a', 'b', 'c'],
      lastSeen: { a: 100, b: 300, c: 200 },
    });
    expect(recentPages(s, 3).map((r) => r.id)).toEqual(['b', 'c', 'a']);
    expect(recentPages(s, 3, 'b').map((r) => r.id)).toEqual(['c', 'a']);
  });

  it('honours the limit', () => {
    const s = base({ seen: ['a', 'b', 'c'], lastSeen: { a: 1, b: 2, c: 3 } });
    expect(recentPages(s, 2)).toHaveLength(2);
  });
});

describe('parseProgress', () => {
  it('returns a fresh record for junk', () => {
    expect(parseProgress(null)).toEqual(EMPTY_PROGRESS);
    expect(parseProgress('nope')).toEqual(EMPTY_PROGRESS);
    expect(parseProgress(42)).toEqual(EMPTY_PROGRESS);
  });

  it('drops values of the wrong type instead of throwing', () => {
    const parsed = parseProgress({
      xp: 'lots', days: [1, '2026-01-01'], streak: -3, seen: ['ok', null],
      lastSeen: { ok: 5, ghost: 9 }, achievements: ['first-step'], lastDay: 7,
    });
    expect(parsed.xp).toBe(0);
    expect(parsed.days).toEqual(['2026-01-01']);
    expect(parsed.streak).toBe(0);
    expect(parsed.seen).toEqual(['ok']);
    expect(parsed.lastSeen).toEqual({ ok: 5 }); // 'ghost' was never seen
    expect(parsed.lastDay).toBe('');
  });

  it('round-trips a real record', () => {
    const state = visitPage(registerDay(base(), '2026-11-01').state, 'games').state;
    expect(parseProgress(JSON.parse(JSON.stringify(state)))).toEqual(state);
  });
});

describe('Knowledge Energy', () => {
  it('keeps historical energy and starts completion metrics at zero', () => {
    const state = parseProgress({ xp: 70, seen: ['games', 'resources'] });
    expect(knowledgeSummary(state)).toEqual({ energy: 70, intelligence: 0, rank: 'Pathfinder', discovery: 2 });
  });

  it('rewards each real activity exactly once and rejects malformed IDs', () => {
    const active = completeActivity(EMPTY_PROGRESS, 'practice:mini-mock');
    expect(active.xp).toBe(XP_REWARDS.complete);
    expect(knowledgeSummary(active).intelligence).toBe(100);
    expect(completeActivity(active, 'practice:mini-mock')).toBe(active);
    expect(completeActivity(active, { id: 'fake' })).toBe(active);
    expect(parseProgress(JSON.parse(JSON.stringify(active)))).toEqual(active);
  });
});
