// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { existsSync, readFileSync } from 'node:fs';
import { SpotlightCarousel, SPOTLIGHT_ROUTES } from '../components/SpotlightCarousel';
import { TICKER_HIGHLIGHTS } from '../data/tickerHighlights';
import { fetchTeasers } from '../lib/announcementTeaser';
import { ACHIEVEMENTS } from '../lib/progress';
import { findPage, KHMER_SUBJECT_PAGES } from '../lib/sitePages';
import {
  ANNOUNCEMENTS_SYNC_EVENT,
  buildSpotlightDeck,
  UNIVERSE_STATS_SYNC_EVENT,
} from '../lib/spotlightFeed';
import { CLASSROOM_CREATED_SIGNAL, fetchUniverseSignal, SECTOR_CHARTED_SIGNAL } from '../lib/universeSignals';

vi.mock('../lib/universeSignals', async (importOriginal) => ({
  ...await importOriginal<typeof import('../lib/universeSignals')>(),
  fetchUniverseSignal: vi.fn(async () => null),
}));
vi.mock('../lib/announcementTeaser', async (importOriginal) => ({
  ...await importOriginal<typeof import('../lib/announcementTeaser')>(),
  fetchTeasers: vi.fn(async () => []),
}));

beforeEach(() => {
  localStorage.clear();
  vi.mocked(fetchUniverseSignal).mockResolvedValue(null);
  vi.mocked(fetchTeasers).mockResolvedValue([]);
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('home spotlight', () => {
  it('uses valid destinations, opens on fresh releases, and navigates the chosen slide', () => {
    expect(SPOTLIGHT_ROUTES.every((id) => findPage(id)?.id === id)).toBe(true);
    const navigate = vi.fn();
    render(<SpotlightCarousel onNavigate={navigate} />);
    const carousel = screen.getByRole('complementary', { name: 'CMC Spotlight' });
    expect(screen.queryByRole('button', { name: /Explore/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /CMC SPOTLIGHT/i }));
    expect(carousel.className).toContain('cmc-spotlight--parked');
    expect(screen.getByRole('button', { name: 'Center spotlight' }).getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'Center spotlight' }));
    expect(carousel.className).toContain('cmc-spotlight--centered');
    const firstHeading = screen.getByRole('heading', { level: 2 }).textContent;
    expect(firstHeading).toBe(TICKER_HIGHLIGHTS[0].title);
    fireEvent.click(screen.getByRole('button', { name: 'Next spotlight' }));
    const secondHeading = screen.getByRole('heading', { level: 2 }).textContent;
    expect(secondHeading).toBe(TICKER_HIGHLIGHTS[1].title);
    fireEvent.click(screen.getByRole('button', { name: 'Explore' }));
    expect(navigate).toHaveBeenCalledWith('independence-monument-3d');
    expect(KHMER_SUBJECT_PAGES['wat-phnom-3d']).toBeDefined();
    expect(KHMER_SUBJECT_PAGES['independence-monument-3d']).toBeDefined();
    expect(KHMER_SUBJECT_PAGES['cambodia-map-3d']).toBeDefined();
    expect(KHMER_SUBJECT_PAGES['cambodia-flag-3d']).toBeDefined();
    expect(KHMER_SUBJECT_PAGES['angkor-wat-3d']).toBeDefined();
    expect(document.querySelector('.cmc-spotlight-veil--visible')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Return Spotlight to dock' }));
    expect(carousel.className).toContain('cmc-spotlight--parked');
    expect(document.querySelector('.cmc-spotlight-veil--visible')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Minimize Spotlight' }));
    expect(screen.queryByRole('button', { name: 'Explore' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /CMC SPOTLIGHT/i }));
    expect(screen.getByRole('button', { name: 'Explore' })).toBeTruthy();
  });

  it('returns to the dock with Escape and keeps the current slide', () => {
    render(<SpotlightCarousel onNavigate={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /CMC SPOTLIGHT/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Next spotlight' }));
    const chosenTitle = screen.getByRole('heading', { level: 2 }).textContent!;
    fireEvent.click(screen.getByRole('button', { name: 'Center spotlight' }));
    fireEvent.keyDown(screen.getByRole('button', { name: 'Move aside' }), { key: 'Escape' });
    expect(screen.getByRole('button', { name: 'Center spotlight' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: chosenTitle })).toBeTruthy();
  });

  it('advances every three seconds and can pause', () => {
    vi.useFakeTimers();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    try {
      render(<SpotlightCarousel onNavigate={vi.fn()} />);
      fireEvent.click(screen.getByRole('button', { name: /CMC SPOTLIGHT/i }));
      const firstTitle = screen.getByRole('heading', { level: 2 }).textContent;
      act(() => { vi.advanceTimersByTime(3000); });
      const secondTitle = screen.getByRole('heading', { level: 2 }).textContent;
      expect(secondTitle).not.toBe(firstTitle);
      fireEvent.click(screen.getByRole('button', { name: 'Pause spotlight rotation' }));
      act(() => { vi.advanceTimersByTime(6000); });
      expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(secondTitle);
    } finally {
      hidden.mockRestore();
      vi.useRealTimers();
    }
  });

  it('rotates across visits instead of showing the same opening slide every time', () => {
    const first = render(<SpotlightCarousel onNavigate={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /CMC SPOTLIGHT/i }));
    const visitOneTitle = screen.getByRole('heading', { level: 2 }).textContent;
    first.unmount();

    const second = render(<SpotlightCarousel onNavigate={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /CMC SPOTLIGHT/i }));
    const visitTwoTitle = screen.getByRole('heading', { level: 2 }).textContent;
    expect(visitTwoTitle).not.toBe(visitOneTitle);
    second.unmount();

    // Even after all current highlights have been seen, successive visits rotate the opening deck.
    const allSeen = TICKER_HIGHLIGHTS.map((item) => `release:${item.id}`);
    const deckA = buildSpotlightDeck({ history: { visit: 1, lastKey: `release:${TICKER_HIGHLIGHTS[0].id}`, seenKeys: allSeen } });
    const deckB = buildSpotlightDeck({ history: { visit: 2, lastKey: deckA[0].key, seenKeys: allSeen } });
    expect(deckA[0].key).not.toBe(`release:${TICKER_HIGHLIGHTS[0].id}`);
    expect(deckB[0].key).not.toBe(deckA[0].key);
  });

  it('syncs immediately with live session accomplishments, announcements, and accurate aggregate stats', () => {
    render(<SpotlightCarousel onNavigate={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /CMC SPOTLIGHT/i }));

    act(() => {
      window.dispatchEvent(new CustomEvent(UNIVERSE_STATS_SYNC_EVENT, {
        detail: { drillsToday: 18, drillsThisWeek: 120, totalDrills: 640, activeStudents: 77, assignmentsWeek: 5, updatedAt: Date.now() },
      }));
    });
    expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('18 Practice Submissions Today');
    expect(document.body.textContent).not.toContain('77 learners');

    act(() => {
      window.dispatchEvent(new CustomEvent(ANNOUNCEMENTS_SYNC_EVENT, {
        detail: [{ id: 'p-42', title: 'Term 2 Reading Challenge Winners', pinned: true, createdAt: Date.now() }],
      }));
    });
    expect(screen.getByRole('heading', { name: 'Term 2 Reading Challenge Winners' })).toBeTruthy();

    act(() => {
      window.dispatchEvent(new CustomEvent(SECTOR_CHARTED_SIGNAL, { detail: 'library' }));
    });
    expect(screen.getByRole('heading', { name: 'Knowledge Vault Discovered' })).toBeTruthy();

    act(() => {
      window.dispatchEvent(new CustomEvent(CLASSROOM_CREATED_SIGNAL));
    });
    expect(screen.getByRole('heading', { name: 'Classroom Created' })).toBeTruthy();

    act(() => {
      window.dispatchEvent(new CustomEvent('cmc-complete', { detail: { id: 'word-scramble' } }));
    });
    expect(screen.getByRole('heading', { name: 'Word Scramble Completed' })).toBeTruthy();
  });

  it('does not yank a paused viewer away when a new accomplishment arrives', () => {
    render(<SpotlightCarousel onNavigate={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /CMC SPOTLIGHT/i }));
    const pinnedTitle = screen.getByRole('heading', { level: 2 }).textContent!;
    fireEvent.click(screen.getByRole('button', { name: 'Pause spotlight rotation' }));
    act(() => {
      window.dispatchEvent(new CustomEvent(CLASSROOM_CREATED_SIGNAL));
    });
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(pinnedTitle);
    expect(screen.getByRole('button', { name: 'Show Classroom Created' })).toBeTruthy();
  });

  it('promotes newly unlocked learner achievements to the front of the deck', () => {
    const deck = buildSpotlightDeck({
      freshAchievements: [ACHIEVEMENTS[1]],
      earnedAchievements: [ACHIEVEMENTS[0], ACHIEVEMENTS[1]],
    });
    expect(deck[0].kind).toBe('fresh-achievement');
    expect(deck[0].eyebrow).toBe('JUST UNLOCKED');
    expect(deck[0].title).toBe(ACHIEVEMENTS[1].title);
    expect(deck[0].fresh).toBe(true);
  });

  it('corrects legacy dispatch typos before showing Spotlight titles', () => {
    const deck = buildSpotlightDeck({
      announcements: [{ id: 'dispatch-typo', title: 'seecurity patches', pinned: true, createdAt: Date.now() }],
    });
    expect(deck[0].title).toBe('Security Patches');
  });

  it('skips duplicate fallback fetches when TickerBanner already synced live data', async () => {
    vi.useFakeTimers();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    try {
      render(<SpotlightCarousel onNavigate={vi.fn()} />);
      act(() => {
        window.dispatchEvent(new CustomEvent(UNIVERSE_STATS_SYNC_EVENT, {
          detail: { drillsToday: 4, drillsThisWeek: 50, totalDrills: 300, activeStudents: 5, assignmentsWeek: 1, updatedAt: Date.now() },
        }));
        window.dispatchEvent(new CustomEvent(ANNOUNCEMENTS_SYNC_EVENT, { detail: [] }));
      });
      await act(async () => { await vi.advanceTimersByTimeAsync(2500); });
      expect(fetchUniverseSignal).not.toHaveBeenCalled();
      expect(fetchTeasers).not.toHaveBeenCalled();
    } finally {
      hidden.mockRestore();
      vi.useRealTimers();
    }
  });

  it('serves every slide image relative to BASE_URL and confirms every image file exists', () => {
    vi.stubEnv('BASE_URL', './');
    const allSlides = buildSpotlightDeck({
      freshAchievements: [ACHIEVEMENTS[6]],
      earnedAchievements: [...ACHIEVEMENTS],
      announcements: [{ id: 'a1', title: 'Update', pinned: false, createdAt: Date.now() }],
      stats: { drillsToday: 3, drillsThisWeek: 20, totalDrills: 100, activeStudents: 5, assignmentsWeek: 2, updatedAt: Date.now() },
      maxSlides: 30,
    });
    for (const slide of allSlides) {
      expect(existsSync(`public/assets/images/${slide.image}`), slide.image).toBe(true);
    }
    const { container } = render(<SpotlightCarousel onNavigate={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /CMC SPOTLIGHT/i }));
    const image = container.querySelector('.cmc-spotlight__art') as HTMLImageElement;
    const dotButtons = [...container.querySelectorAll<HTMLButtonElement>('.cmc-spotlight__dots button')];
    expect(dotButtons.length).toBeGreaterThanOrEqual(4);
    for (const btn of dotButtons) {
      fireEvent.click(btn);
      const src = image.getAttribute('src')!;
      expect(new URL(src, 'https://example.com/Creative-Minds-/').pathname).toMatch(/^\/Creative-Minds-\/assets\/images\/.+\.(?:webp|jpg|png)$/);
    }
    vi.unstubAllEnvs();
  });

  it('hides for Sphere interactions and mounts only on home', () => {
    const css = readFileSync('src/components/spotlight-carousel.css', 'utf8');
    for (const attr of ['data-sphere-panel-open', 'data-galaxy-map-open', 'data-core-dialogue-open']) expect(css).toContain(attr);
    for (const part of ['__panel', '__art-shade', '__frame', '__slide h2', '__controls', '__dock']) expect(css).toContain(`html.light .cmc-spotlight${part}`);
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('cmc-spotlight-veil');
    expect(css).toContain('pointer-events: none');
    expect(css).toContain('opacity: .78');
    expect(css).toContain('#0813274d 67%');
    const app = readFileSync('src/App.tsx', 'utf8');
    expect(app).toContain('!page && !isTeacherCommandCenter && <SpotlightCarousel');
  });
});

describe('mobile Spotlight', () => {
  it('starts as a compact dock and opens the full centered carousel', () => {
    vi.stubGlobal('matchMedia', vi.fn((query: string) => ({ matches: query.includes('max-width: 620px'), addEventListener: vi.fn(), removeEventListener: vi.fn() })));
    try {
      const { container } = render(<SpotlightCarousel onNavigate={vi.fn()} />);
      expect(screen.queryByRole('button', { name: 'Next spotlight' })).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: /CMC SPOTLIGHT/i }));
      expect(container.querySelector('.cmc-spotlight--centered')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Next spotlight' })).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: 'Return Spotlight to dock' }));
      expect(container.querySelector('.cmc-spotlight--parked')).toBeTruthy();
      expect(screen.getByRole('button', { name: /CMC SPOTLIGHT/i })).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Next spotlight' })).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
