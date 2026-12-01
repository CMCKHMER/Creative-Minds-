import { describe, expect, it } from 'vitest';
import { LEARNING_GAMES } from '../data/learningGames';
import { atlasDestinations, ATLAS_SECTORS, corePathLabel } from '../lib/coreSearch';
import { crossHorizonGate, HORIZON_GATES, horizonStatus, readCrossings } from '../lib/eventHorizon';
import { dayKey, earnedAchievements, EMPTY_PROGRESS, parseProgress, type ProgressState } from '../lib/progress';
import { neighbours, SITE_PAGES } from '../lib/sitePages';

const origin = new Date(2026, 0, 1, 12);
const date = (offset: number) => dayKey(new Date(origin.getFullYear(), origin.getMonth(), origin.getDate() + offset, 12));
const state = (override?: Partial<ProgressState>): ProgressState => ({
  ...EMPTY_PROGRESS,
  days: Array.from({ length: 45 }, (_, i) => date(i * 2)),
  completed: LEARNING_GAMES.slice(0, 8).map((game) => `game:${game.id}`),
  seen: SITE_PAGES.slice(0, 12).map((page) => page.id),
  ...override,
});

describe('The Event Horizon expedition', () => {
  it('crosses three gates in sequence; the final gate is not ready at 89 days', () => {
    const mature = state();
    expect(crossHorizonGate(mature, 'horizon', date(100))).toBe(mature);
    expect(crossHorizonGate(mature, 'umbra', date(13))).toBe(mature);
    const first = crossHorizonGate(mature, 'umbra', date(14));
    expect(first.horizonCrossings).toEqual(['umbra']);
    expect(crossHorizonGate(first, 'echo', date(44))).toBe(first);
    const second = crossHorizonGate(first, 'echo', date(46));
    expect(second.horizonCrossings).toEqual(['umbra', 'echo']);
    expect(crossHorizonGate(second, 'horizon', date(89))).toBe(second);
    const arrived = crossHorizonGate(second, 'horizon', date(90));
    expect(horizonStatus(arrived, date(90)).unlocked).toBe(true);
    expect(earnedAchievements(arrived).some((badge) => badge.id === 'horizon-pathfinder')).toBe(true);
    expect(parseProgress(JSON.parse(JSON.stringify(arrived)))).toEqual(arrived);
  });

  it('ignores duplicate and future check-ins, invalid dates, XP, and non-qualifying destinations', () => {
    const pilot = state({ xp: 25000, days: [date(0), date(0), '2026-02-31', date(1000)], completed: ['game:scramble', 'game:scramble', 'fake'], seen: ['event-horizon', 'users-admin', 'games', 'games', 'not-a-page'] });
    expect(horizonStatus(pilot, date(90)).totals).toEqual({ days: 90, active: 1, missions: 1, destinations: 1 });
    expect(horizonStatus(pilot, date(90)).ready).toBe(false);
    expect(readCrossings(['umbra', 'horizon', 'echo'])).toEqual(['umbra']);
    expect(parseProgress({ xp: 900 }).horizonCrossings).toEqual([]);
  });

  it('keeps the final objective attainable using free missions and checks nonconsecutive days', () => {
    const final = HORIZON_GATES[2];
    expect(final.days).toBe(90);
    expect(final.missions).toBe(8);
    expect(LEARNING_GAMES.length).toBeGreaterThanOrEqual(final.missions);
    const nearlyDone = state({ horizonCrossings: ['umbra', 'echo'] });
    expect(horizonStatus(nearlyDone, date(90)).ready).toBe(true);
    expect(horizonStatus({ ...nearlyDone, completed: nearlyDone.completed.slice(1) }, date(90)).ready).toBe(false);
    expect(horizonStatus({ ...nearlyDone, days: nearlyDone.days.slice(1) }, date(100)).ready).toBe(false);
  });
});

it('maps every main destination into a sector without advertising admin tools to visitors', () => {
  const publicAtlas = atlasDestinations();
  expect(publicAtlas.some((page) => page.id === 'users-admin')).toBe(false);
  expect(neighbours('event-horizon', false)?.next.id).not.toBe('users-admin');
  const adminAtlas = atlasDestinations(true);
  for (const page of SITE_PAGES) expect(adminAtlas.find((dest) => dest.id === page.id)).toBeDefined();
  for (const page of adminAtlas) expect(ATLAS_SECTORS).toContain(corePathLabel(page.id));
  expect(new Set(adminAtlas.map((page) => page.id)).size).toBe(adminAtlas.length);
});
