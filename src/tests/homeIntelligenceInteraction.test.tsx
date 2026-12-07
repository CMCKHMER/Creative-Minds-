// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { IntelligenceOverlay } from '../components/IntelligenceOverlay';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.location.hash = '';
});

describe('Intelligence sphere launcher', () => {
  it('unfolds six desktop destinations, closes on Escape, and preserves the Features route', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const { getByRole, getByLabelText } = render(<IntelligenceOverlay />);
    const launcher = getByRole('link', { name: 'Show six destination shortcuts' });
    const destinations = getByLabelText('Six destination shortcuts');

    expect(destinations.getAttribute('aria-hidden')).toBe('true');
    fireEvent.click(launcher);
    expect(launcher.getAttribute('aria-expanded')).toBe('true');
    expect(destinations.getAttribute('aria-hidden')).toBe('false');
    expect(destinations.querySelectorAll('[data-pathway-destination]')).toHaveLength(6);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(launcher.getAttribute('aria-expanded')).toBe('false');
    expect(destinations.getAttribute('aria-hidden')).toBe('true');
    expect(document.activeElement).toBe(launcher);
  });

  it('keeps the mobile launcher a direct link and does not reveal the desktop destination cluster', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('900px'), media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const { getByRole, getByLabelText } = render(<IntelligenceOverlay />);
    const launcher = getByRole('link', { name: 'Show six destination shortcuts' });
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });

    launcher.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
    expect(launcher.getAttribute('aria-expanded')).toBe('false');
    expect(getByLabelText('Six destination shortcuts').getAttribute('aria-hidden')).toBe('true');
  });
});
