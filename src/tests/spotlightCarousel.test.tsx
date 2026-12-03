// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { SpotlightCarousel, SPOTLIGHT_ROUTES } from '../components/SpotlightCarousel';
import { findPage } from '../lib/sitePages';

afterEach(cleanup);
describe('home spotlight', () => {
  it('uses existing destinations and navigates the chosen slide', () => {
    expect(SPOTLIGHT_ROUTES.every(id => findPage(id)?.id === id)).toBe(true);
    const navigate = vi.fn();
    render(<SpotlightCarousel onNavigate={navigate} />);
    const carousel = screen.getByRole('complementary', { name: 'CMC Spotlight' });
    expect(carousel.className).toContain('cmc-spotlight--centered');
    fireEvent.click(screen.getByRole('button', { name: 'Move aside' }));
    expect(carousel.className).toContain('cmc-spotlight--parked');
    fireEvent.click(screen.getByRole('button', { name: 'Center spotlight' }));
    expect(carousel.className).toContain('cmc-spotlight--centered');
    fireEvent.click(screen.getByRole('button', { name: 'Next spotlight' }));
    expect(screen.getByRole('heading', { name: findPage(SPOTLIGHT_ROUTES[1])!.title })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Explore/ }));
    expect(navigate).toHaveBeenCalledWith(SPOTLIGHT_ROUTES[1]);
    fireEvent.click(screen.getByRole('button', { name: 'Minimize Spotlight' }));
    expect(screen.queryByRole('button', { name: /Explore/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /CMC SPOTLIGHT/i }));
    expect(screen.getByRole('button', { name: /Explore/ })).toBeTruthy();
  });
  it('advances the image and destination every three seconds and can pause', () => {
    vi.useFakeTimers();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    try {
      const { container } = render(<SpotlightCarousel onNavigate={vi.fn()} />);
      const panel = container.querySelector('.cmc-spotlight__panel') as HTMLElement;
      expect(panel.style.getPropertyValue('--spotlight-art')).toContain('spotlight-teacher.webp');
      act(() => { vi.advanceTimersByTime(3000); });
      expect(panel.style.getPropertyValue('--spotlight-art')).toContain('spotlight-toefl.webp');
      expect(screen.getByRole('heading', { name: findPage(SPOTLIGHT_ROUTES[1])!.title })).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: 'Pause spotlight rotation' }));
      act(() => { vi.advanceTimersByTime(6000); });
      expect(panel.style.getPropertyValue('--spotlight-art')).toContain('spotlight-toefl.webp');
    } finally {
      hidden.mockRestore();
      vi.useRealTimers();
    }
  });
  it('hides for Sphere interactions and mounts only on home', () => {
    const css = readFileSync('src/components/spotlight-carousel.css', 'utf8');
    for (const attr of ['data-sphere-panel-open', 'data-galaxy-map-open', 'data-core-dialogue-open']) expect(css).toContain(attr);
    const app = readFileSync('src/App.tsx', 'utf8');
    expect(app).toContain('!page && !isTeacherCommandCenter && <SpotlightCarousel');
  });
});
