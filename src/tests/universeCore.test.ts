import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { corePathLabel, searchCore, SPEAKING_PRACTICE } from '../lib/coreSearch';
import { chartedSector, parseUniverseSignal, UNIVERSE_SIGNAL_URL } from '../lib/universeSignals';
import { summarizeClassMissions } from '../lib/attemptFeed';

describe('CMC AI Core guide', () => {
  it('resolves a natural-language speaking request to the actual dedicated practice', () => {
    const hits = searchCore('Show me TOEFL speaking resources.');
    expect(hits.map((hit) => hit.page.id)).toEqual([SPEAKING_PRACTICE.id, 'toefl-ibt-mock']);
    expect(corePathLabel(hits[0].page.id)).toBe('TOEFL World');
    expect(existsSync(`public/${SPEAKING_PRACTICE.path.slice(2)}`)).toBe(true);
  });
  it('recommends real workspaces, preserves exact search and does not fabricate answers', () => {
    expect(searchCore('Find my class results')[0].page.id).toBe('live-results');
    expect(searchCore('Recommend a learning game')[0].page.id).toBe('games');
    expect(searchCore('Reading room')[0].page.id).toBe('library');
    expect(searchCore('Open Angkor Wat 3D')[0].page.id).toBe('angkor-wat-3d');
    expect(searchCore('Show Phnom Penh landmarks')[0].page.id).toBe('phnom-penh-3d');
    expect(searchCore('Cambodian flag 3D')[0].page.id).toBe('cambodia-flag-3d');
    expect(searchCore('Cambodia 3D spatial map')[0].page.id).toBe('cambodia-map-3d');
    expect(searchCore('Khmer history archive')[0].page.id).toBe('khmer-history');
    expect(corePathLabel('angkor-wat-3d')).toBe('Khmer History Archive');
    expect(corePathLabel('cambodia-map-3d')).toBe('Khmer History Archive');
    expect(searchCore('Psychology of pulsars')).toEqual([]);
  });
});

describe('privacy-preserving universe activity', () => {
  const now = Date.parse('2026-12-01T10:00:00Z');
  const fields = {
    drillsToday: { integerValue: '3' }, assignmentsWeek: { integerValue: '7' }, activeStudents: { integerValue: '0' },
    updatedAt: { timestampValue: '2026-12-01T09:55:00Z' },
    leaderboard: { arrayValue: { values: [{ name: 'Never displayed' }] } },
  };
  it('reads only aggregate counters, including valid zeroes', () => {
    expect(UNIVERSE_SIGNAL_URL).toContain('/ticker_stats/latest?');
    expect(UNIVERSE_SIGNAL_URL).toContain('mask.fieldPaths=drillsThisWeek');
    expect(UNIVERSE_SIGNAL_URL).toContain('mask.fieldPaths=totalDrills');
    expect(UNIVERSE_SIGNAL_URL).not.toMatch(/leaderboard|drill_attempts/);
    expect(parseUniverseSignal({ fields }, now)).toEqual({ drillsToday: 3, assignmentsWeek: 7, activeStudents: 0, updatedAt: now - 300000 });
    expect(parseUniverseSignal({
      fields: {
        ...fields,
        drillsThisWeek: { integerValue: '104' },
        totalDrills: { integerValue: '581' },
        updatedAt: { stringValue: '2026-12-01T09:55:00.000Z' },
      },
    }, now)).toEqual({ drillsToday: 3, drillsThisWeek: 104, totalDrills: 581, assignmentsWeek: 7, activeStudents: 0, updatedAt: now - 300000 });
  });
  it('labels only known chartable sectors as a discovery', () => {
    expect(chartedSector('library')).toEqual({ route: 'library', name: 'Knowledge Vault' });
    expect(chartedSector('users-admin')).toBeNull();
  });
  it('tolerates mild client clock lag but rejects stale, malformed, or far-future data', () => {
    // Device clock 3 minutes behind server clock still accepts a fresh rollup.
    expect(parseUniverseSignal({ fields }, now - 8 * 60_000)).toEqual({ drillsToday: 3, assignmentsWeek: 7, activeStudents: 0, updatedAt: now - 300000 });
    expect(parseUniverseSignal({ fields }, now + 30 * 60_000)).toBeNull();
    expect(parseUniverseSignal({ fields }, now - 30 * 60_000)).toBeNull();
    expect(parseUniverseSignal({ fields: { ...fields, drillsToday: { integerValue: '' } } }, now)).toBeNull();
    expect(parseUniverseSignal({ fields: { ...fields, drillsThisWeek: { integerValue: '-1' } } }, now)).toBeNull();
    expect(parseUniverseSignal({ fields: { ...fields, totalDrills: { integerValue: 'abc' } } }, now)).toBeNull();
  });
});

it('class planets do not turn ungraded work or missing scores into zeroes', () => {
  const summaries = summarizeClassMissions([
    { classId: 'A', scorePct: 0 }, { classId: 'A', scorePct: 80 }, { classId: 'A', scorePct: 0, drillSource: 'assignment' },
    { classId: 'B' }, { classId: 'B', scorePct: 110 }, { scorePct: 100 },
  ]);
  expect([...summaries]).toEqual([['A', { submissions: 3, avgScore: 40 }], ['B', { submissions: 2, avgScore: null }]]);
});
