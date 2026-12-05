// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { existsSync, readFileSync } from 'node:fs';
import { SpotlightCarousel, SPOTLIGHT_ROUTES } from '../components/SpotlightCarousel';
import { findPage } from '../lib/sitePages';

afterEach(cleanup);
describe('home spotlight', () => {
  it('uses existing destinations and navigates the chosen slide', () => {
    expect(SPOTLIGHT_ROUTES.every(id => findPage(id)?.id === id)).toBe(true);
    const navigate = vi.fn();
    render(<SpotlightCarousel onNavigate={navigate} />);
    const carousel = screen.getByRole('complementary', { name: 'CMC Spotlight' });
    expect(screen.queryByRole('button', { name: /Explore/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /CMC SPOTLIGHT/i }));
    expect(carousel.className).toContain('cmc-spotlight--parked');
    expect(screen.getByRole('button', { name: 'Center spotlight' }).getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'Center spotlight' }));
    expect(carousel.className).toContain('cmc-spotlight--centered');
    fireEvent.click(screen.getByRole('button', { name: 'Next spotlight' }));
    expect(screen.getByRole('heading', { name: findPage(SPOTLIGHT_ROUTES[1])!.title })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Explore/ }));
    expect(navigate).toHaveBeenCalledWith(SPOTLIGHT_ROUTES[1]);
    expect(document.querySelector('.cmc-spotlight-veil--visible')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Return Spotlight to dock' }));
    expect(carousel.className).toContain('cmc-spotlight--parked');
    expect(document.querySelector('.cmc-spotlight-veil--visible')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Minimize Spotlight' }));
    expect(screen.queryByRole('button', { name: /Explore/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /CMC SPOTLIGHT/i }));
    expect(screen.getByRole('button', { name: /Explore/ })).toBeTruthy();
  });
  it('returns to the dock with Escape and keeps the current slide', () => {
    render(<SpotlightCarousel onNavigate={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /CMC SPOTLIGHT/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Next spotlight' }));
    fireEvent.click(screen.getByRole('button', { name: 'Center spotlight' }));
    fireEvent.keyDown(screen.getByRole('button', { name: 'Move aside' }), { key: 'Escape' });
    expect(screen.getByRole('button', { name: 'Center spotlight' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: findPage(SPOTLIGHT_ROUTES[1])!.title })).toBeTruthy();
  });
  it('advances the image and destination every three seconds and can pause', () => {
    vi.useFakeTimers();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    try {
      const { container } = render(<SpotlightCarousel onNavigate={vi.fn()} />);
      fireEvent.click(screen.getByRole('button', { name: /CMC SPOTLIGHT/i }));
      const image = container.querySelector('.cmc-spotlight__art') as HTMLImageElement;
      expect(image.getAttribute('src')).toContain('spotlight-teacher.webp');
      act(() => { vi.advanceTimersByTime(3000); });
      expect(image.getAttribute('src')).toContain('spotlight-toefl.webp');
      expect(screen.getByRole('heading', { name: findPage(SPOTLIGHT_ROUTES[1])!.title })).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: 'Pause spotlight rotation' }));
      act(() => { vi.advanceTimersByTime(6000); });
      expect(image.getAttribute('src')).toContain('spotlight-toefl.webp');
    } finally {
      hidden.mockRestore();
      vi.useRealTimers();
    }
  });
  it('serves each image relative to the page, including a project subpath', () => {
    vi.stubEnv('BASE_URL', './');
    const { container } = render(<SpotlightCarousel onNavigate={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /CMC SPOTLIGHT/i }));
    const image = container.querySelector('.cmc-spotlight__art') as HTMLImageElement;
    const buttons = ['Teacher tools', 'TOEFL iBT full mock test', 'Reading room', 'The Brain Lounge'];
    const files = ['spotlight-teacher.webp', 'spotlight-toefl.webp', 'spotlight-reading.webp', 'spotlight-lounge.webp'];
    buttons.forEach((title, i) => {
      fireEvent.click(screen.getByRole('button', { name: `Show ${title}` }));
      const src = image.getAttribute('src')!;
      expect(new URL(src, 'https://example.com/Creative-Minds-/').pathname).toBe(`/Creative-Minds-/assets/images/${files[i]}`);
      expect(existsSync(`public/assets/images/${files[i]}`)).toBe(true);
    });
    vi.unstubAllEnvs();
  });
  it('hides for Sphere interactions and mounts only on home', () => {
    const css = readFileSync('src/components/spotlight-carousel.css', 'utf8');
    for (const attr of ['data-sphere-panel-open', 'data-galaxy-map-open', 'data-core-dialogue-open']) expect(css).toContain(attr);
    for (const part of ['__panel', '__art-shade', '__frame', '__slide h2', '__controls', '__dock']) expect(css).toContain(`html.light .cmc-spotlight${part}`);
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('cmc-spotlight-veil');
    expect(css).toContain('pointer-events: none');
    expect(css).toContain('opacity: .44');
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
    } finally { vi.unstubAllGlobals(); }
  });
});
