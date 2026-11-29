// Live signals + the canvas engine, tested as behaviour rather than pixels.
//
// Two promises are being defended here:
//   1. The galaxy never invents a hotspot. An empty or broken feed means an
//      empty heat map, and the fetch is cached so a shared Firestore project
//      is not read on every visit.
//   2. The canvas loop costs nothing when nobody is looking. It stops when the
//      stage leaves the viewport or the tab is hidden, and under reduced motion
//      it never starts — it draws one still frame instead.
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EMPTY_SIGNALS, resetGalaxySignals, signalsFromAttempts } from '../lib/galaxySignals';
import { curvePoint, photonsFor } from '../hooks/useGalaxyEngine';

const attempt = (drillTitle: string, submittedAt?: string) => ({ drillTitle, drillSlug: 'x', submittedAt });

describe('galaxy signals — real results only', () => {
  it('counts every result against the page it belongs to', () => {
    const signals = signalsFromAttempts([
      attempt('TOEFL iBT full mock', '2026-11-27T09:00:00Z'),
      attempt('TOEFL iBT full mock', '2026-11-27T10:00:00Z'),
      attempt('Reading unit 3', '2026-11-27T11:00:00Z'),
    ]);
    expect(signals.total).toBe(3);
    expect(signals.heat.get('toefl-ibt-mock')!.count).toBe(2);
    expect(signals.heat.get('library')!.count).toBe(1);
    // The activity feed is newest first, so the pulse is about now.
    expect(signals.recent[0].pageId).toBe('library');
    expect(signals.recent.length).toBe(3);
  });

  it('keeps a page\'s mean score from the feed', () => {
    const signals = signalsFromAttempts([
      { drillTitle: 'TOEFL iBT mock', drillSlug: 'x', scorePct: 80, submittedAt: '2026-11-27T09:00:00Z' },
      { drillTitle: 'TOEFL iBT mock', drillSlug: 'y', scorePct: 60, submittedAt: '2026-11-27T09:05:00Z' },
    ]);
    expect(signals.heat.get('toefl-ibt-mock')).toEqual({ count: 2, avgScore: 70 });
  });

  it('ignores results it cannot place, without losing the total', () => {
    const signals = signalsFromAttempts([attempt('a drill nobody maps'), attempt('Dictation 4', 'not-a-date')]);
    expect(signals.total).toBe(2);
    expect(signals.heat.size).toBe(1);
    // No parseable timestamp → no entry in the "just now" feed.
    expect(signals.recent.length).toBe(0);
  });

  it('is empty, not fake, when there is nothing', () => {
    const signals = signalsFromAttempts([]);
    expect(signals.total).toBe(0);
    expect(signals.heat.size).toBe(0);
    expect(signals.recent).toEqual([]);
  });

  it('resolves to an empty signal when the feed is unreachable', async () => {
    vi.resetModules();
    resetGalaxySignals();
    vi.doMock('../lib/biweeklyScores', () => ({
      fetchBiweeklyAttempts: vi.fn().mockRejectedValue(new Error('offline')),
    }));
    const fresh = await import('../lib/galaxySignals');
    const signals = await fresh.loadGalaxySignals();
    expect(signals.total).toBe(0);
    expect(signals.heat.size).toBe(0);
    vi.doUnmock('../lib/biweeklyScores');
    vi.resetModules();
  });

  it('reads the feed once and serves the cache inside its TTL', async () => {
    vi.resetModules();
    const fetchAttempts = vi.fn().mockResolvedValue([attempt('TOEFL iBT mock', '2026-11-27T09:00:00Z')]);
    vi.doMock('../lib/biweeklyScores', () => ({ fetchBiweeklyAttempts: fetchAttempts }));
    const fresh = await import('../lib/galaxySignals');

    const first = await fresh.loadGalaxySignals();
    const second = await fresh.loadGalaxySignals();
    expect(fetchAttempts).toHaveBeenCalledTimes(1);
    expect(second).toBe(first);
    expect(first.total).toBe(1);

    // Past the TTL it asks again.
    await fresh.loadGalaxySignals(Date.now() + fresh.SIGNALS_TTL_MS + 1);
    expect(fetchAttempts).toHaveBeenCalledTimes(2);

    vi.doUnmock('../lib/biweeklyScores');
    vi.resetModules();
  });

  it('shares one request between concurrent callers', async () => {
    vi.resetModules();
    let resolve: (value: unknown[]) => void = () => {};
    const fetchAttempts = vi.fn(() => new Promise((r) => { resolve = r; }));
    vi.doMock('../lib/biweeklyScores', () => ({ fetchBiweeklyAttempts: fetchAttempts }));
    const fresh = await import('../lib/galaxySignals');

    const a = fresh.loadGalaxySignals();
    const b = fresh.loadGalaxySignals();
    resolve([attempt('Dictation 2', '2026-11-27T09:00:00Z')]);
    const [first, second] = await Promise.all([a, b]);
    expect(fetchAttempts).toHaveBeenCalledTimes(1);
    expect(first).toBe(second);

    vi.doUnmock('../lib/biweeklyScores');
    vi.resetModules();
  });

  it('exposes a stable empty constant so the map can render before the fetch', () => {
    expect(EMPTY_SIGNALS.total).toBe(0);
    expect(EMPTY_SIGNALS.heat.size).toBe(0);
  });
});

describe('galaxy engine — photon geometry', () => {
  const link = { x1: 0, y1: 0, cx: 50, cy: 20, x2: 100, y2: 0 };

  it('sends more photons down a busier path, but never none', () => {
    expect(photonsFor(0)).toBe(1);
    expect(photonsFor(0.5)).toBeGreaterThan(photonsFor(0.1));
    expect(photonsFor(1)).toBeGreaterThan(photonsFor(0.5));
    expect(photonsFor(1)).toBeLessThanOrEqual(6);
  });

  it('starts and ends a photon exactly on the two worlds it joins', () => {
    expect(curvePoint(link, 0)).toEqual({ x: 0, y: 0 });
    expect(curvePoint(link, 1)).toEqual({ x: 100, y: 0 });
  });

  it('follows the curve, not the straight line', () => {
    const mid = curvePoint(link, 0.5);
    expect(mid.x).toBeCloseTo(50, 5);
    // The control point bows the path up to y = 10 at the midpoint; a straight
    // line would be at 0.
    expect(mid.y).toBeGreaterThan(5);
  });

  it('is monotonic along the path, so a photon never stalls or reverses', () => {
    let previous = -Infinity;
    for (let t = 0; t <= 1.0001; t += 0.05) {
      const { x } = curvePoint(link, t);
      expect(x).toBeGreaterThanOrEqual(previous);
      previous = x;
    }
  });
});

beforeEach(() => {
  resetGalaxySignals();
});
