import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { publicTicker } = require('../../functions/lib/publicTicker.cjs');

describe('public ticker projection', () => {
  it('publishes only anonymous counters even if input contains private fields', () => {
    expect(publicTicker({ drillsToday: 2, assignmentsWeek: 3, leaderboard: [{ name: 'Student', score: 99 }], studentUid: 'private', activeStudents: 4 }, 0)).toEqual({
      drillsToday: 2, assignmentsWeek: 3, updatedAt: '1970-01-01T00:00:00.000Z',
    });
  });
});
