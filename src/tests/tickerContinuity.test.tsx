// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TickerBanner } from '../components/TickerBanner';
import { fetchUniverseSignal } from '../lib/universeSignals';

vi.mock('../lib/universeSignals', async (importOriginal) => ({
  ...await importOriginal<typeof import('../lib/universeSignals')>(),
  fetchUniverseSignal: vi.fn(),
}));
vi.mock('../lib/announcementTeaser', () => ({ fetchTeasers: vi.fn(async () => []) }));

beforeEach(() => {
  vi.useFakeTimers();
  sessionStorage.clear();
  Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.clearAllMocks(); });

describe('anonymous continuous ticker', () => {
  it('shows only accurate aggregate submission labels and keeps the duplicate inaccessible', async () => {
    vi.mocked(fetchUniverseSignal).mockResolvedValue({ drillsToday: 12, activeStudents: 99, assignmentsWeek: 3, updatedAt: Date.now() });
    const { container } = render(<TickerBanner />);
    await act(async () => { await vi.advanceTimersByTimeAsync(750); });
    expect(screen.getAllByText('12 recorded practice submissions today').length).toBeGreaterThan(0);
    expect(screen.getAllByText('3 public assignment submissions in the last 7 days').length).toBeGreaterThan(0);
    expect(container.textContent).not.toContain('99 learners');
    expect(container.textContent).not.toContain('Top Teachers');
    expect(container.querySelector('.cmc-universe-feed__group--duplicate')?.getAttribute('aria-hidden')).toBe('true');
    expect([...container.querySelectorAll('.cmc-universe-feed__group--duplicate a')].every((a) => a.getAttribute('tabindex') === '-1')).toBe(true);
  });
  it('reports unavailable totals instead of inventing numbers', async () => {
    vi.mocked(fetchUniverseSignal).mockResolvedValue(null);
    render(<TickerBanner />);
    await act(async () => { await vi.advanceTimersByTimeAsync(750); });
    expect(screen.getAllByText('Activity totals temporarily unavailable').length).toBeGreaterThan(0);
    expect(screen.queryByText(/recorded practice submissions today/)).toBeNull();
  });
});
