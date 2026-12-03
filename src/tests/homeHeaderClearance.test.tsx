// @vitest-environment jsdom
import { useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useHomeHeaderClearance } from '../hooks/useHomeHeaderClearance';
import { readFileSync } from 'node:fs';

function Harness() {
  const ref = useRef<HTMLElement>(null);
  const [banner, setBanner] = useState(true);
  useHomeHeaderClearance(ref, banner);
  return <><button onClick={() => setBanner(false)}>Dismiss</button>{banner && <div className="cmc-topbar" />}<header ref={ref}>Navigation</header></>;
}
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('home header clearance', () => {
  it('tracks the real header bottom on resize, scroll and banner dismissal, then cleans up', () => {
    let bottom = 140;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({ bottom, top: 0, left: 0, right: 0, width: 0, height: 0, x: 0, y: 0, toJSON: () => ({}) }));
    const app = document.createElement('div'); app.className = 'cmc-app'; document.body.append(app);
    const { unmount } = render(<Harness />, { container: app });
    expect(app.style.getPropertyValue('--cmc-home-header-bottom')).toBe('140px');
    bottom = 96; fireEvent.scroll(window);
    expect(app.style.getPropertyValue('--cmc-home-header-bottom')).toBe('96px');
    bottom = 120; fireEvent.resize(window);
    expect(app.style.getPropertyValue('--cmc-home-header-bottom')).toBe('120px');
    bottom = 80; fireEvent.click(screen.getByText('Dismiss'));
    expect(app.style.getPropertyValue('--cmc-home-header-bottom')).toBe('80px');
    unmount(); expect(app.style.getPropertyValue('--cmc-home-header-bottom')).toBe(''); app.remove();
  });
  it('positions identity, news and rails from the measured header rather than fixed screen coordinates', () => {
    const css = readFileSync('src/components/home-news-layout.css', 'utf8');
    expect(css).toContain('top: calc(var(--cmc-home-header-bottom, 128px) + 12px)');
    expect(css).toContain('calc(var(--cmc-home-header-bottom, 128px) + 112px)');
    expect(css).toContain('calc(var(--cmc-home-header-bottom, 128px) + 90px)');
    const navbar = readFileSync('src/components/Navbar.tsx', 'utf8');
    expect(navbar).toContain('useHomeHeaderClearance(headerRef, bannerVisible)');
  });
});
