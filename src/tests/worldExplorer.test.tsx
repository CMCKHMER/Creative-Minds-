// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import WorldExplorer from '../components/WorldExplorer';

const explorerCss = readFileSync(resolve('src/components/WorldExplorer.css'), 'utf8');

afterEach(cleanup);

describe('CMC NEXUS World Explorer', () => {
  it('opens as a keyboard-accessible dialog and filters verified destination names', () => {
    render(<WorldExplorer />);
    const launcher = screen.getByRole('button', { name: 'Open World Explorer' });
    expect(launcher.className).toContain('cmc-world-explorer-launch');
    expect(launcher.querySelector('.cmc-world-explorer-launch__hole')).toBeTruthy();
    fireEvent.click(launcher);
    const dialog = screen.getByRole('dialog', { name: 'Explore educational worlds' });
    expect(dialog).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('searchbox', { name: 'Search worlds and destinations' }));

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Khmer Time Archive' } });
    expect(screen.getByRole('button', { name: /Khmer Heritage/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Science & Discovery/ })).toBeNull();
  });

  it('opens an existing destination and restores focus when dismissed with Escape', () => {
    render(<WorldExplorer />);
    const launch = screen.getByRole('button', { name: 'Open World Explorer' });
    fireEvent.click(launch);
    fireEvent.click(screen.getByRole('button', { name: /Khmer Heritage/ }));
    expect(screen.getByRole('heading', { name: 'Khmer Heritage' })).toBeTruthy();
    const dialog = screen.getByRole('dialog');
    expect(dialog.querySelector('a[href$="subjects/cambodia-history.html"]')).toBeTruthy();
    expect(dialog.querySelector('a[href$="subjects/khmer-time-archive.html"]')).toBeTruthy();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(launch);
  });

  it('narrows a selected world to the matching registered destination', () => {
    render(<WorldExplorer />);
    fireEvent.click(screen.getByRole('button', { name: 'Open World Explorer' }));
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Angkor Wat 3D' } });
    fireEvent.click(screen.getByRole('button', { name: /Khmer Heritage/ }));
    const dialog = screen.getByRole('dialog');
    expect(dialog.querySelectorAll('a[href]')).toHaveLength(1);
    expect(dialog.querySelector('a[href$="subjects/angkor-wat-3d.html"]')).toBeTruthy();
  });

  it('shows a helpful empty state for unmatched searches', () => {
    render(<WorldExplorer />);
    fireEvent.click(screen.getByRole('button', { name: 'Open World Explorer' }));
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'unlisted topic' } });
    expect(screen.getByRole('status').textContent).toContain('No worlds or destinations match');
  });

  it('replaces dark world-card gradients with readable solid pale surfaces in light mode', () => {
    expect(explorerCss).toContain('html.light .cmc-world-explorer__world,');
    expect(explorerCss).toContain('background: linear-gradient(110deg, #FFFFFF, #F3F7FC)');
    expect(explorerCss).toContain('html.light .cmc-world-explorer__world:hover');
    expect(explorerCss).toContain('color: #52657D');
    expect(explorerCss).toContain('outline-color: #1769C2');
  });
});
