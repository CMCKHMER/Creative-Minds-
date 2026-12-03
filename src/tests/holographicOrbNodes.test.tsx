// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { IntelligenceOverlay } from '../components/IntelligenceOverlay';

const paths = ['#teacher-tools', '#kid-grades', '#toefl-ibt-mock', '#resources', '#live-results', '#toefl-junior-assessments'];
const media = (matches: boolean) => vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches }));
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('home holographic destinations', () => {
  it('retains all six real links and the separate Intelligence Systems link', () => {
    const { container } = render(<IntelligenceOverlay onNavigate={vi.fn()} />);
    expect(container.querySelectorAll('.cmc-orb-node')).toHaveLength(6);
    for (const href of paths) expect(container.querySelector(`a.cmc-orb-node[href="${href}"]`)).toBeTruthy();
    expect(container.querySelector('a[href="#features"]:not(.cmc-orb-node)')).toBeTruthy();
  });
  it('lights the matching path on focus, then plays once before navigating', () => {
    vi.useFakeTimers(); media(false);
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ x: 10, y: 200, left: 10, top: 200, width: 80, height: 80, right: 90, bottom: 280, toJSON: () => ({}) });
    const navigate = vi.fn();
    const { container } = render(<IntelligenceOverlay onNavigate={navigate} />);
    const node = screen.getByRole('link', { name: /teacher studio/i });
    expect(container.querySelectorAll('.cmc-orb-paths__base')).toHaveLength(6);
    fireEvent.focus(node);
    expect(node.getAttribute('data-orb-active')).toBe('true');
    expect(container.querySelectorAll('.cmc-orb-paths__signal[data-active="true"]')).toHaveLength(1);
    fireEvent.click(node);
    expect(node.getAttribute('data-orb-opening')).toBe('true');
    expect(container.querySelectorAll('.cmc-orb-paths__signal[data-opening="true"]')).toHaveLength(1);
    fireEvent.click(screen.getByRole('link', { name: /live results/i }));
    act(() => vi.advanceTimersByTime(479));
    expect(navigate).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('teacher-tools', undefined, expect.objectContaining({ x: expect.any(Number), y: expect.any(Number) }));
  });
  it('cancels pending opening on Escape and preserves modified link clicks', () => {
    vi.useFakeTimers(); media(false);
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    const navigate = vi.fn();
    render(<IntelligenceOverlay onNavigate={navigate} />);
    const node = screen.getByRole('link', { name: /teacher studio/i });
    fireEvent.click(node, { ctrlKey: true });
    expect(navigate).not.toHaveBeenCalled();
    fireEvent.click(node);
    fireEvent.keyDown(window, { key: 'Escape' });
    act(() => vi.advanceTimersByTime(500));
    expect(navigate).not.toHaveBeenCalled();
    expect(node.hasAttribute('data-orb-opening')).toBe(false);
  });
  it('navigates immediately with reduced motion', () => {
    media(true);
    const navigate = vi.fn();
    render(<IntelligenceOverlay onNavigate={navigate} />);
    fireEvent.click(screen.getByRole('link', { name: /teacher studio/i }));
    expect(navigate).toHaveBeenCalledTimes(1);
  });
  it('keeps contrast, ring-only hover, both themes, and reduced-motion styles', () => {
    const css = readFileSync('src/components/orb-nodes.css', 'utf8');
    expect(css).toContain('html.light .cmc-app');
    expect(css).toContain('transform: none !important');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('cmc-orb-paths__signal[data-opening');
  });
});
