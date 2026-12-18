// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { WelcomePanel } from '../components/WelcomePanel';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('home welcome terminal', () => {
  it('expands mission information and routes Start Exploring to the existing quick links', () => {
    const onStartExploring = vi.fn();
    const { container, getByRole, getByText } = render(<WelcomePanel onStartExploring={onStartExploring} />);
    const missionButton = container.querySelector('.cmc-welcome-terminal .cmc-welcome-secondary') as HTMLButtonElement;

    expect(getByRole('heading', { name: 'Welcome to Creative Minds' })).toBeTruthy();
    expect(getByText('Explore. Discover. Learn. Create.')).toBeTruthy();
    expect(missionButton.textContent).toContain('Discover our mission +');
    fireEvent.click(missionButton);
    expect(missionButton.getAttribute('aria-expanded')).toBe('true');
    expect(getByText('We believe learning should inspire curiosity, creativity, critical thinking, and discovery.')).toBeTruthy();
    expect(getByText('Interactive educational experiences')).toBeTruthy();
    expect(getByText(/Teachers can access dedicated educational tools/)).toBeTruthy();
    expect(getByText(/To build an engaging digital learning environment/)).toBeTruthy();

    fireEvent.click(container.querySelector('.cmc-welcome-terminal .cmc-welcome-primary') as HTMLButtonElement);
    expect(onStartExploring).toHaveBeenCalledOnce();
  });

  it('opens and closes the compact dialog with keyboard support and restores focus', async () => {
    const { container, getByRole } = render(<WelcomePanel onStartExploring={vi.fn()} />);
    const launcher = container.querySelector('.cmc-welcome-compact-trigger') as HTMLButtonElement;
    launcher.focus();
    fireEvent.click(launcher);

    const dialog = getByRole('dialog', { name: 'Welcome to Creative Minds' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    const discover = dialog.querySelector('.cmc-welcome-secondary') as HTMLButtonElement;
    fireEvent.click(discover);
    expect(discover.getAttribute('aria-expanded')).toBe('true');
    expect(dialog.querySelectorAll('.cmc-welcome-details li')).toHaveLength(6);
    expect(dialog.querySelector('.cmc-welcome-details')?.textContent).toContain('Science laboratories and simulations');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(launcher));
  });

  it('uses the shared theme and reduced-motion system with responsive, bounded positioning', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/components/welcome-panel.css'), 'utf8');
    expect(css).toContain('var(--cmc-home-header-bottom');
    expect(css).toContain('@media (max-width: 1039px), (max-height: 700px)');
    expect(css).toContain('@media (min-width: 1040px) and (max-width: 1319px) and (min-height: 701px)');
    expect(css).toContain('left: clamp(16px, 2.4vw, 26px)');
    expect(css).toContain('html.light .cmc-welcome-terminal');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('max-height: calc(100dvh');
  });
});
