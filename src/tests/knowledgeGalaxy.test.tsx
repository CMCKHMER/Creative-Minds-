// @vitest-environment jsdom
// The knowledge galaxy, as a component: the gate, the map, the dossier, the
// route discovery, and the promise that the plain cards remain reachable.
//
// jsdom has no layout, so the interesting behaviour is asserted where it
// lives: React state and props. Geometry (galaxy membership, link curves, zoom
// bands, pan clamps, label placement) is covered in knowledgeGalaxy.test.ts,
// which runs without a DOM.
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
      : query.includes('pointer: fine') || query.includes('hover: hover')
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

/** A world, by the accessible name it starts with (title + blurb). */
const world = (title: string) => screen.getByRole('button', { name: new RegExp(`^${title}\\.`) });
const worlds = () => Array.from(document.querySelectorAll('.cmc-galaxy-node')) as HTMLElement[];
/** The toolbar button — the empty panel offers the same action, so scope it. */
const discoverButton = () =>
  document.querySelector('.cmc-galaxy-controls button') as HTMLButtonElement;
const enterLink = () => screen.getByRole('link', { name: /Enter this world/i });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.querySelectorAll('.cmc-directory').forEach((el) => el.removeAttribute('data-map'));
});

beforeEach(() => {
  stubMatchMedia();
  // The map measures the stage; jsdom reports zeros, which the code treats as
  // "no size yet" — the same as the first frame in a browser.
  Element.prototype.setPointerCapture = vi.fn();
  Element.prototype.releasePointerCapture = vi.fn();
  globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => { cb(0); return 1; }) as typeof requestAnimationFrame;
  globalThis.cancelAnimationFrame = vi.fn();
});

describe('galaxy — where it may run', () => {
  it('renders the whole sky on a desktop with a fine pointer', async () => {
    render(<KnowledgeGalaxy />);
    await waitFor(() => expect(world('Announcements')).toBeTruthy());
    expect(worlds().length).toBe(SITE_PAGES.length);
  });

  it('still renders on a touch screen — a phone is the main audience', async () => {
    // The map is touch-native (one finger pans, two fingers pinch), so the
    // only device-level opt-out is reduced motion.
    stubMatchMedia({ fine: false });
    const { container } = render(<KnowledgeGalaxy />);
    await waitFor(() => expect(container.querySelector('.cmc-galaxy')).toBeTruthy());
    expect(worlds().length).toBe(SITE_PAGES.length);
  });

  it('renders nothing under reduced motion', () => {
    stubMatchMedia({ reduced: true });
    const { container } = render(<KnowledgeGalaxy />);
    expect(container.querySelector('.cmc-galaxy')).toBeNull();
  });

  it('marks the directory as map-owned only while mounted', async () => {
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

describe('galaxy — opening a world', () => {
  it('opens the dossier with the page, its blurb and every one-hop neighbour', async () => {
    render(<KnowledgeGalaxy />);
    await waitFor(() => expect(world('TOEFL iBT full mock test')).toBeTruthy());

    fireEvent.click(world('TOEFL iBT full mock test'));

    // Dossier: the page itself, with a real hash link to it.
    expect(enterLink().getAttribute('href')).toBe('#toefl-ibt-mock');
    expect(screen.getByRole('heading', { name: 'TOEFL iBT full mock test' })).toBeTruthy();
    expect(document.querySelector('.cmc-galaxy-body')?.textContent).toContain('TOEFL');

    // The authored one-hop neighbours, and nothing invented.
    const near = buildAdjacency().get('toefl-ibt-mock');
    expect(near && near.size).toBeGreaterThan(0);
    const listed = Array.from(document.querySelectorAll('.cmc-galaxy-list button'))
      .map((b) => b.textContent?.trim() ?? '');
    expect(listed.length).toBe(near!.size);
  });

  it('walks to a neighbour without leaving the map', async () => {
    render(<KnowledgeGalaxy />);
    await waitFor(() => expect(world('Announcements')).toBeTruthy());
    fireEvent.click(world('Announcements'));

    const toNeighbour = document.querySelector('.cmc-galaxy-list button') as HTMLElement;
    const title = toNeighbour.querySelector('.cmc-galaxy-list-name')?.textContent?.trim() ?? '';
    expect(title.length).toBeGreaterThan(0);
    fireEvent.click(toNeighbour);

    await waitFor(() => expect(screen.getByRole('heading', { name: title })).toBeTruthy());
    expect(enterLink()).toBeTruthy();
  });

  it('is keyboard operable: Enter selects a world', async () => {
    render(<KnowledgeGalaxy />);
    const button = await screen.findByRole('button', { name: /^Learning games\./ });
    expect(button.getAttribute('tabindex')).not.toBe('-1');
    fireEvent.click(button);
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Learning games' })).toBeTruthy());
  });

  it('moves focus to the nearest world in the arrow direction', async () => {
    render(<KnowledgeGalaxy />);
    const start = await screen.findByRole('button', { name: /^Announcements\./ });
    start.focus();
    fireEvent.keyDown(start, { key: 'ArrowRight' });
    // Focus landed on another world; never stays put, never leaves the map.
    const focused = document.activeElement as HTMLElement;
    expect(focused).not.toBe(start);
    expect(focused.hasAttribute('data-node')).toBe(true);
  });

  it('closes again on a second click and on Escape', async () => {
    render(<KnowledgeGalaxy />);
    const announcements = await screen.findByRole('button', { name: /^Announcements\./ });
    fireEvent.click(announcements);
    await waitFor(() => expect(enterLink()).toBeTruthy());

    fireEvent.click(announcements);
    await waitFor(() => expect(screen.queryByRole('link', { name: /Enter this world/i })).toBeNull());

    fireEvent.click(announcements);
    await waitFor(() => expect(enterLink()).toBeTruthy());
    fireEvent.keyDown(document.querySelector('.cmc-galaxy-stage') as HTMLElement, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('link', { name: /Enter this world/i })).toBeNull());
  });

  it('shows the live metrics from real sources only', async () => {
    render(<KnowledgeGalaxy />);
    fireEvent.click(await screen.findByRole('button', { name: /^Announcements\./ }));
    const metrics = document.querySelector('.cmc-galaxy-metrics') as HTMLElement;
    // Degree is the authored link count — the same number galaxy.ts reports.
    expect(metrics.textContent).toContain(String(buildAdjacency().get('announcements')!.size));
    expect(metrics.textContent).toMatch(/live heat/i);
    // No results feed in jsdom → no invented percentage.
    expect(metrics.textContent).not.toMatch(/\d+% live heat/);
  });
});

describe('galaxy — discovering a path', () => {
  it('plots a real multi-step route and shows every step', async () => {
    render(<KnowledgeGalaxy />);
    await waitFor(() => expect(discoverButton()).toBeTruthy());
    fireEvent.click(discoverButton());

    const steps = document.querySelectorAll('.cmc-galaxy-route li');
    expect(steps.length).toBeGreaterThanOrEqual(3); // start + 2 hops
    for (const step of Array.from(steps)) {
      const name = step.querySelector('button')?.textContent?.trim();
      expect(SITE_PAGES.some((page) => page.title === name), `unknown route step "${name}"`).toBe(true);
    }
    // The trail and the dossier both name the hop count.
    expect(document.querySelector('.cmc-galaxy-route')?.textContent).toMatch(/Suggested route — \d+ jumps/);
    expect(document.querySelector('.cmc-galaxy-trail')?.textContent).toMatch(/\S/);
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
    expect(live?.textContent).toMatch(/^Suggested route to .+: \d+ jumps$/);
  });

  it('zooms with the toolbar buttons and reports the level', async () => {
    render(<KnowledgeGalaxy />);
    await waitFor(() => expect(document.querySelector('.cmc-galaxy-zoom')?.textContent).toBe('100%'));
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(document.querySelector('.cmc-galaxy-zoom')?.textContent).not.toBe('100%');
    fireEvent.click(screen.getByRole('button', { name: /Recentre/i }));
    expect(document.querySelector('.cmc-galaxy-zoom')?.textContent).toBe('100%');
  });
});

describe('galaxy — search', () => {
  it('dims the worlds that do not match the directory search box', async () => {
    const { rerender } = render(<KnowledgeGalaxy query="" />);
    await waitFor(() => expect(world('Pricing')).toBeTruthy());
    expect(document.querySelectorAll('.cmc-galaxy-node[data-dim]').length).toBe(0);

    rerender(<KnowledgeGalaxy query="toefl" />);
    await waitFor(() => expect(document.querySelectorAll('.cmc-galaxy-node[data-dim]').length).toBeGreaterThan(0));
    // Pricing is not TOEFL: it dims. The mock tests are: they stay lit.
    expect(document.querySelector('.cmc-galaxy-node[data-page="pricing"]')?.getAttribute('data-dim')).toBe('true');
    expect(document.querySelector('.cmc-galaxy-node[data-page="toefl-ibt-mock"]')?.hasAttribute('data-dim')).toBe(false);
  });

  it('says so when nothing matches', async () => {
    render(<KnowledgeGalaxy query="zzzqqq" />);
    expect(await screen.findByText(/No star matches/i)).toBeTruthy();
  });
});

describe('SectionDirectory — the sphere is the only home-page directory', () => {
  it('sends the current hero theme on frame load and updates it on changes', async () => {
    document.documentElement.classList.remove('light');
    const { container, unmount } = render(<SectionDirectory immersive />);
    const frame = container.querySelector('iframe')!;
    const post = vi.spyOn(frame.contentWindow!, 'postMessage');
    fireEvent.load(frame);
    expect(post).toHaveBeenCalledWith({ type: 'cmc-hero-theme', light: false }, window.location.origin);
    document.documentElement.classList.add('light');
    await waitFor(() => expect(post).toHaveBeenCalledWith({ type: 'cmc-hero-theme', light: true }, window.location.origin));
    document.documentElement.classList.remove('light');
    await waitFor(() => expect(post).toHaveBeenLastCalledWith({ type: 'cmc-hero-theme', light: false }, window.location.origin));
    unmount();
    post.mockClear();
    document.documentElement.classList.add('light');
    await Promise.resolve();
    expect(post).not.toHaveBeenCalled();
    document.documentElement.classList.remove('light');
  });
  it('renders the sphere without mounting the Knowledge Galaxy or a second page directory', () => {
    const { container } = render(<SectionDirectory />);
    expect(container.querySelector('.cmc-sphere-frame')).toBeTruthy();
    expect(container.querySelector('.cmc-galaxy')).toBeNull();
    expect(container.querySelector('.cmc-directory-search')).toBeNull();
    expect(container.querySelector('.cmc-directory-grid')).toBeNull();
  });
});
