// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Chess3D from './Chess3D';

vi.mock('./game/GameView', () => ({
  default: ({ onExit }: { onExit: () => void }) => <button onClick={onExit}>Return to setup</button>,
}));

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove('light');
  document.body.style.overflow = '';
  localStorage.clear();
});

describe('chess fullscreen layer', () => {
  it('portals outside the clipped stage, locks scrolling and restores it on exit', () => {
    document.body.style.overflow = 'auto';
    const stage = document.createElement('section');
    stage.style.overflow = 'hidden';
    document.body.appendChild(stage);
    const close = vi.fn();
    const view = render(<Chess3D onExit={close} />, { container: stage });
    const portal = document.querySelector('.cmc-chess-portal');
    expect(portal?.parentElement).toBe(document.body);
    expect(stage.contains(portal)).toBe(false);
    expect(document.body.style.overflow).toBe('hidden');
    expect(screen.getByText('Arena Chess 3D')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Lounge shelf/i }));
    expect(close).toHaveBeenCalledOnce();
    view.unmount();
    expect(document.body.style.overflow).toBe('auto');
    expect(document.querySelector('.cmc-chess-portal')).toBeNull();
    stage.remove();
  });

  it('keeps setup and pass-and-play controls usable in light mode', () => {
    document.documentElement.classList.add('light');
    render(<Chess3D onExit={() => {}} />);
    expect(document.querySelector('.chess-setup')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Pass & play Two players/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Return to setup' }));
    expect(screen.getByRole('button', { name: 'Begin the duel' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Squire/i }));
    expect(screen.getByRole('button', { name: /Squire/i }).getAttribute('aria-pressed')).toBe('true');
  });
});
