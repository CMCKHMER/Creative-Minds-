// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TickerBanner } from '../components/TickerBanner';
import { fetchTeasers } from '../lib/announcementTeaser';
import { fetchUniverseSignal } from '../lib/universeSignals';

vi.mock('../lib/universeSignals', async (importOriginal) => ({
  ...await importOriginal<typeof import('../lib/universeSignals')>(),
  fetchUniverseSignal: vi.fn(),
}));
vi.mock('../lib/announcementTeaser', () => ({ fetchTeasers: vi.fn(async () => []) }));

const hasSignalText = (text: string) =>
  screen.getAllByText((_, el) => el?.tagName === 'SPAN' && el.textContent?.replace(/\s+/g, ' ').trim() === text);

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(fetchTeasers).mockResolvedValue([]);
  sessionStorage.clear();
  Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.resetAllMocks(); });

describe('anonymous continuous ticker', () => {
  it('shows only accurate aggregate submission labels and keeps the duplicate inaccessible', async () => {
    vi.mocked(fetchUniverseSignal).mockResolvedValue({
      drillsToday: 12,
      drillsThisWeek: 104,
      totalDrills: 581,
      activeStudents: 99,
      assignmentsWeek: 3,
      updatedAt: Date.now(),
    });
    const { container } = render(<TickerBanner />);
    await act(async () => { await vi.advanceTimersByTimeAsync(750); });
    expect(hasSignalText('12 recorded practice submissions today').length).toBeGreaterThan(0);
    expect(hasSignalText('104 recorded practice submissions in the last 7 days').length).toBeGreaterThan(0);
    expect(hasSignalText('581 total recorded public submissions').length).toBeGreaterThan(0);
    expect(hasSignalText('3 public assignment submissions in the last 7 days').length).toBeGreaterThan(0);
    expect(container.textContent).not.toContain('99 learners');
    expect(container.textContent).not.toContain('Top Teachers');
    const firstSignal = container.querySelector('.cmc-universe-feed__group:not(.cmc-universe-feed__group--duplicate) .cmc-universe-feed__signal');
    expect(firstSignal?.textContent).toContain('12 recorded practice submissions today');
    expect(container.querySelector('.cmc-universe-feed__group--duplicate')?.getAttribute('aria-hidden')).toBe('true');
    expect([...container.querySelectorAll('.cmc-universe-feed__group--duplicate a')].every((a) => a.getAttribute('tabindex') === '-1')).toBe(true);
  });

  it('leads with weekly and all-time totals when today is still zero', async () => {
    vi.mocked(fetchUniverseSignal).mockResolvedValue({
      drillsToday: 0,
      drillsThisWeek: 104,
      totalDrills: 581,
      activeStudents: 22,
      assignmentsWeek: 0,
      updatedAt: Date.now(),
    });
    const { container } = render(<TickerBanner />);
    await act(async () => { await vi.advanceTimersByTimeAsync(750); });
    const signals = [...container.querySelectorAll('.cmc-universe-feed__group:not(.cmc-universe-feed__group--duplicate) .cmc-universe-feed__signal')];
    expect(signals[0]?.textContent).toContain('104 recorded practice submissions in the last 7 days');
    expect(signals[1]?.textContent).toContain('581 total recorded public submissions');
    expect(signals[2]?.textContent).toContain('0 recorded practice submissions today');
    expect(signals[3]?.textContent).toContain('0 public assignment submissions in the last 7 days');
    expect(container.querySelector('.cmc-universe-feed__summary')?.textContent).toContain('Rollup updated just now');
  });

  it('retries after a transient failure and refreshes on the 5-minute schedule and drill submit events', async () => {
    vi.mocked(fetchUniverseSignal)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ drillsToday: 1, drillsThisWeek: 105, totalDrills: 582, activeStudents: 22, assignmentsWeek: 0, updatedAt: Date.now() + 30_750 })
      .mockResolvedValueOnce({ drillsToday: 2, drillsThisWeek: 106, totalDrills: 583, activeStudents: 22, assignmentsWeek: 0, updatedAt: Date.now() + 50_000 })
      .mockResolvedValue({ drillsToday: 3, drillsThisWeek: 107, totalDrills: 584, activeStudents: 22, assignmentsWeek: 0, updatedAt: Date.now() + 350_000 });
    render(<TickerBanner />);
    await act(async () => { await vi.advanceTimersByTimeAsync(750); });
    expect(screen.getAllByText('Activity totals temporarily unavailable').length).toBeGreaterThan(0);

    // Recovers after the 30s retry backoff instead of waiting 5–10 minutes.
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
    expect(hasSignalText('1 recorded practice submission today').length).toBeGreaterThan(0);

    // Throttled refresh on cmc-drill-submitted (ignored immediately, runs after 15s).
    await act(async () => { window.dispatchEvent(new CustomEvent('cmc-drill-submitted')); });
    expect(fetchUniverseSignal).toHaveBeenCalledTimes(2);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
      window.dispatchEvent(new CustomEvent('cmc-drill-submitted'));
    });
    expect(fetchUniverseSignal).toHaveBeenCalledTimes(3);
    expect(hasSignalText('2 recorded practice submissions today').length).toBeGreaterThan(0);

    // Next 5-minute scheduled poll fires without skipping.
    await act(async () => { await vi.advanceTimersByTimeAsync(5 * 60_000); });
    expect(fetchUniverseSignal).toHaveBeenCalledTimes(4);
    expect(hasSignalText('3 recorded practice submissions today').length).toBeGreaterThan(0);
  });

  it('reports unavailable totals instead of inventing numbers', async () => {
    vi.mocked(fetchUniverseSignal).mockResolvedValue(null);
    render(<TickerBanner />);
    await act(async () => { await vi.advanceTimersByTimeAsync(750); });
    expect(screen.getAllByText('Activity totals temporarily unavailable').length).toBeGreaterThan(0);
    expect(screen.queryByText(/recorded practice submissions today/)).toBeNull();
  });
});
