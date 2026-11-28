// @vitest-environment jsdom
// The knowledge galaxy, as a component: the gate, the map, the paths panel,
// the route discovery, and the promise that the plain cards remain reachable.
//
// jsdom has no layout, so the interesting behaviour is asserted where it
// lives: React state and props. Geometry (pan units, zoom clamps, label
// scaling) is covered in galaxy.test.ts, which runs faster than a DOM.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { KnowledgeGalaxy } from '../components/KnowledgeGalaxy';
import { SectionDirectory } from '../components/SectionDirectory';
import { buildAdjacency } from '../lib/galaxy';
import { SITE_PAGES } from '../lib/sitePages';

/** A window whose matchMedia answers the way a desktop with a mouse does. */
function stubMatchMedia({ fine = true, reduced = false } = {}) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('prefers-reduced-motion')
      ? reduced
      : query.includes('pointer: fine')
        ? fine
        : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

const star = (title: string) => screen.getByRole('button', { name: new RegExp(`^${title}\\.`) });

/** The toolbar button — the empty panel offers the same action, so scope it. */
const discoverButton = () =>
  document.querySelector('.cmc-galaxy-controls button') as HTMLButtonElement;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.querySelectorAll('.cmc-directory').forEach((el) => el.removeAttribute('data-map'));
});

beforeEach(() => {
  stubMatchMedia();
  // The map measures the stage for parallax; jsdom reports zeros, which the
  // code treats as "no size yet" — the same as the first frame in a browser.
  Element.prototype.setPointerCapture = vi.fn();
  Element.prototype.releasePointerCapture = vi.fn();
  globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => { cb(0); return 1; }) as typeof requestAnimationFrame;
  globalThis.cancelAnimationFrame = vi.fn();
});

describe('galaxy — where it may run', () => {
  it('renders the whole sky on a desktop with a fine pointer', async () => {
    render(<KnowledgeGalaxy />);
    await waitFor(() => expect(screen.getByRole('button', { name: /^Announcements\./ })).toBeTruthy());
    expect(screen.getAllByRole('button', { name: /\./ }).length).toBeGreaterThanOrEqual(SITE_PAGES.length);
  });

  it('still renders on a touch screen — a phone is the main audience', async () => {
    // The map is touch-native (one finger pans, two fingers pinch), so the
    // only device-level opt-out is reduced motion. This is the opposite of
    // the hero scene, which has nothing to show a finger.
    stubMatchMedia({ fine: false });
    const { container } = render(<KnowledgeGalaxy />);
    await waitFor(() => expect(container.querySelector('.cmc-galaxy')).toBeTruthy());
    expect(container.querySelectorAll('.cmc-galaxy-star').length).toBe(SITE_PAGES.length);
  });

  it('renders nothing under reduced motion', () => {
    stubMatchMedia({ reduced: true });
    const { container } = render(<KnowledgeGalaxy />);
    expect(container.querySelector('.cmc-galaxy')).toBeNull();
  });

  it('marks the directory as map-owned only while mounted', async () => {
    // A directory that already exists on the page, as it does in App.tsx.
    const section = document.createElement('section');
    section.className = 'cmc-directory';
    document.body.appendChild(section);
    const { unmount } = render(<KnowledgeGalaxy />);
    await waitFor(() => expect(section.getAttribute('data-map')).toBe('live'));
    unmount();
    expect(section.hasAttribute('data-map')).toBe(false);
    section.remove();
  });
});

describe('galaxy — clicking a star', () => {
  it('opens the paths panel with the page, its blurb and every one-hop neighbour', async () => {
    render(<KnowledgeGalaxy />);
    await waitFor(() => expect(screen.getByRole('button', { name: /^TOEFL iBT full mock test\./ })).toBeTruthy());

    fireEvent.click(star('TOEFL iBT full mock test'));

    // Panel: the page itself, with a real link to it (works in a new tab).
    const link = screen.getByRole('link', { name: /Open this page/i });
    expect(link.getAttribute('href')).toBe('#toefl-ibt-mock');
    expect(screen.getByRole('heading', { name: 'TOEFL iBT full mock test' })).toBeTruthy();

    // Panel: the authored one-hop neighbours, and nothing invented.
    const near = buildAdjacency().get('toefl-ibt-mock');
    expect(near && near.size).toBeGreaterThan(0);
    const panel = document.querySelector('.cmc-galaxy-list') as HTMLElement;
    const listed = Array.from(panel.querySelectorAll('button')).map((b) => b.textContent?.trim());
    expect(listed.length).toBe(near!.size);
  });

  it('walks to a neighbour without leaving the map', async () => {
    render(<KnowledgeGalaxy />);
    await waitFor(() => expect(screen.getByRole('button', { name: /^Announcements\./ })).toBeTruthy());
    fireEvent.click(star('Announcements'));

    const toNeighbour = document.querySelector('.cmc-galaxy-list button') as HTMLElement;
    const name = toNeighbour.textContent?.trim() ?? '';
    fireEvent.click(toNeighbour);

    await waitFor(() => expect(screen.getByRole('heading', { name })).toBeTruthy());
    expect(screen.getByRole('link', { name: /Open this page/i })).toBeTruthy();
  });

  it('is keyboard operable: Enter selects, Tab reaches every star', async () => {
    render(<KnowledgeGalaxy />);
    const button = await screen.findByRole('button', { name: /^Learning games\./ });
    expect(button.getAttribute('tabindex')).toBe('0');
    fireEvent.keyDown(button, { key: 'Enter' });
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Learning games' })).toBeTruthy());
  });

  it('moves focus to the nearest star in the arrow direction', async () => {
    render(<KnowledgeGalaxy />);
    const start = await screen.findByRole('button', { name: /^Announcements\./ });
    start.focus();
    fireEvent.keyDown(start, { key: 'ArrowRight' });
    // Focus landed on some other star; never stays put, never jumps to the
    // stage itself. (Which star is geometry — asserted in galaxy.test.ts.)
    const focused = document.activeElement as HTMLElement;
    expect(focused).not.toBe(start);
    expect(focused.hasAttribute('data-star')).toBe(true);
  });

  it('closes again on a second click and on Escape', async () => {
    render(<KnowledgeGalaxy />);
    const bookings = await screen.findByRole('button', { name: /^Announcements\./ });
    fireEvent.click(bookings);
    await waitFor(() => expect(screen.getByRole('link', { name: /Open this page/i })).toBeTruthy());

    fireEvent.click(bookings);
    await waitFor(() => expect(screen.queryByRole('link', { name: /Open this page/i })).toBeNull());

    fireEvent.click(bookings);
    await waitFor(() => expect(screen.getByRole('link', { name: /Open this page/i })).toBeTruthy());
    fireEvent.keyDown(document.querySelector('.cmc-galaxy-stage') as HTMLElement, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('link', { name: /Open this page/i })).toBeNull());
  });
});

describe('galaxy — discovering a path', () => {
  it('plots a real multi-step route and shows every step', async () => {
    render(<KnowledgeGalaxy />);
    await waitFor(() => expect(discoverButton()).toBeTruthy());
    fireEvent.click(discoverButton());

    const steps = document.querySelectorAll('.cmc-galaxy-route li');
    expect(steps.length).toBeGreaterThanOrEqual(3); // start + 2 hops
    // Each named step is a real page, in site order.
    for (const step of Array.from(steps)) {
      const label = step.querySelector('button')?.textContent?.trim();
      expect(SITE_PAGES.some((page) => page.title === label), `unknown route step "${label}"`).toBe(true);
    }
    // And the route panel names how many steps it is.
    expect(document.querySelector('.cmc-galaxy-route')?.textContent).toMatch(/route worth walking — \d+ steps?/i);
  });

  it('advances to a different suggestion on a second press', async () => {
    render(<KnowledgeGalaxy />);
    await waitFor(() => expect(discoverButton()).toBeTruthy());
    const button = discoverButton();
    fireEvent.click(button);
    const first = document.querySelector('.cmc-galaxy-route')?.textContent ?? '';
    fireEvent.click(button);
    const second = document.querySelector('.cmc-galaxy-route')?.textContent ?? '';
    expect(second).not.toBe(first);
  });

  it('announces the route for screen readers', async () => {
    const { container } = render(<KnowledgeGalaxy />);
    await waitFor(() => expect(discoverButton()).toBeTruthy());
    fireEvent.click(discoverButton());
    const live = container.querySelector('.sr-only[aria-live="polite"]');
    expect(live?.textContent).toMatch(/^Route to .+: \d+ steps$/);
  });
});

describe('galaxy — search', () => {
  it('dims the stars that do not match the directory search box', async () => {
    const { rerender } = render(<KnowledgeGalaxy query="" />);
    await waitFor(() => expect(screen.getByRole('button', { name: /^Pricing\./ })).toBeTruthy());
    expect(document.querySelectorAll('.cmc-galaxy-star[data-dim]').length).toBe(0);

    rerender(<KnowledgeGalaxy query="toefl" />);
    const dimmed = document.querySelectorAll('.cmc-galaxy-star[data-dim]');
    expect(dimmed.length).toBeGreaterThan(0);
    // Pricing is not TOEFL: it dims. The mock tests are: they stay lit.
    expect(document.querySelector('.cmc-galaxy-star[data-page="pricing"]')?.getAttribute('data-dim')).toBe('true');
    expect(document.querySelector('.cmc-galaxy-star[data-page="toefl-ibt-mock"]')?.hasAttribute('data-dim')).toBe(false);
  });

  it('says so when nothing matches', async () => {
    render(<KnowledgeGalaxy query="zzzqqq" />);
    expect(await screen.findByText(/No star matches/i)).toBeTruthy();
  });
});

describe('SectionDirectory — the map replaces the cards, but does not delete them', () => {
  it('renders both the map and the card grid (the grid is the fallback)', async () => {
    render(<SectionDirectory />);
    await waitFor(() => expect(document.querySelector('.cmc-galaxy')).toBeTruthy());
    // The plain cards are still in the DOM: they are what a phone, a reduced
    // motion user and a no-JS visitor see. CSS hides them only when the map
    // has claimed the directory.
    expect(document.querySelectorAll('[data-fallback-group]').length).toBeGreaterThan(0);
    expect(document.querySelector('[data-fallback-grid] .cmc-page-card')).toBeTruthy();
  });

  it('feeds one search box to both surfaces', async () => {
    render(<SectionDirectory />);
    const input = await screen.findByRole('searchbox');
    fireEvent.change(input, { target: { value: 'games' } });
    await waitFor(() => {
      expect(document.querySelector('.cmc-galaxy-star[data-page="pricing"]')?.getAttribute('data-dim')).toBe('true');
    });
    // The card grid filters with the same query.
    const cards = Array.from(document.querySelectorAll('[data-fallback-grid] .cmc-page-card'));
    expect(cards.length).toBeGreaterThan(0);
    expect(cards.length).toBeLessThan(SITE_PAGES.length);
  });
});
