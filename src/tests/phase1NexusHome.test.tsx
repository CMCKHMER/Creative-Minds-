// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Phase1NexusHome } from '../components/Phase1NexusHome';

afterEach(cleanup);

function renderHome() {
  const onOpenCore = vi.fn();
  const onOpenQuickLinks = vi.fn();
  const onOpenWorldExplorer = vi.fn();
  const onNavigate = vi.fn();
  render(<Phase1NexusHome onOpenCore={onOpenCore} onOpenQuickLinks={onOpenQuickLinks} onOpenWorldExplorer={onOpenWorldExplorer} onNavigate={onNavigate} />);
  return { onOpenCore, onOpenQuickLinks, onOpenWorldExplorer, onNavigate };
}

describe('Phase 1 NEXUS home cockpit', () => {
  it('renders the featured destinations and opens the real destination catalog and World Explorer actions', () => {
    const { onOpenQuickLinks, onOpenWorldExplorer } = renderHome();
    expect(screen.getByRole('heading', { name: 'NEXUS' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /KHMER HISTORY ARCHIVE/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /ABOUT CMC/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /CMC AI CORE/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /INTELLIGENCE SYSTEMS/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Explore Galaxy' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open destination catalog' }));
    expect(onOpenWorldExplorer).toHaveBeenCalledOnce();
    expect(onOpenQuickLinks).toHaveBeenCalledOnce();
  });

  it('adds the welcome terminal to the right-side home HUD and routes its primary action to Quick Links', () => {
    const { onOpenQuickLinks } = renderHome();
    const terminal = document.querySelector('.cmc-welcome-terminal');
    expect(terminal).toBeTruthy();
    expect(terminal?.getAttribute('aria-label')).toBe('Creative Minds welcome panel');
    fireEvent.click(terminal?.querySelector('.cmc-welcome-primary') as HTMLButtonElement);
    expect(onOpenQuickLinks).toHaveBeenCalledOnce();
  });

  it('shows node details, enters the selected destination, and routes the AI core action to the existing assistant', () => {
    const { onOpenCore, onNavigate } = renderHome();
    fireEvent.click(screen.getByRole('button', { name: /ABOUT CMC/i }));
    expect(screen.getByRole('complementary', { name: 'Destination details' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Enter destination' }));
    expect(onNavigate).toHaveBeenCalledWith('features', 'ABOUT CMC');

    fireEvent.click(screen.getByRole('button', { name: /CMC AI CORE/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Open CMC Core' }));
    expect(onOpenCore).toHaveBeenCalledOnce();
  });

  it('keeps zoom bounded and the reset control returns to the default view', () => {
    renderHome();
    const zoomIn = screen.getByRole('button', { name: 'Zoom in' });
    for (let index = 0; index < 10; index += 1) fireEvent.click(zoomIn);
    expect(screen.getByText('140%')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reset galaxy view' }));
    expect(screen.getByText('100%')).toBeTruthy();
  });
});
