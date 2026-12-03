// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { SpotlightCarousel, SPOTLIGHT_ROUTES } from '../components/SpotlightCarousel';
import { findPage } from '../lib/sitePages';

afterEach(cleanup);
describe('home spotlight', () => {
  it('uses existing destinations and navigates the chosen slide', () => {
    expect(SPOTLIGHT_ROUTES.every(id => findPage(id)?.id === id)).toBe(true);
    const navigate = vi.fn();
    render(<SpotlightCarousel onNavigate={navigate} />);
    fireEvent.click(screen.getByRole('button', { name: /CMC SPOTLIGHT/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Next spotlight' }));
    expect(screen.getByRole('heading', { name: findPage(SPOTLIGHT_ROUTES[1])!.title })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Explore/ }));
    expect(navigate).toHaveBeenCalledWith(SPOTLIGHT_ROUTES[1]);
    fireEvent.click(screen.getByRole('button', { name: 'Minimize Spotlight' }));
    expect(screen.queryByRole('button', { name: /Explore/ })).toBeNull();
  });
  it('hides for Sphere interactions and mounts only on home', () => {
    const css = readFileSync('src/components/spotlight-carousel.css', 'utf8');
    for (const attr of ['data-sphere-panel-open', 'data-galaxy-map-open', 'data-core-dialogue-open']) expect(css).toContain(attr);
    const app = readFileSync('src/App.tsx', 'utf8');
    expect(app).toContain('!page && !isTeacherCommandCenter && <SpotlightCarousel');
  });
});
