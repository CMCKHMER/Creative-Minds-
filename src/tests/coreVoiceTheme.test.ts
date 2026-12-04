// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const page = readFileSync('public/hologram-navigation.html', 'utf8');
const host = readFileSync('src/components/SectionDirectory.tsx', 'utf8');
const styles = readFileSync('public/assets/css/cmc-galaxy.css', 'utf8');

function boot(saved: string | null, blocked = false) {
  document.documentElement.classList.remove('light');
  document.head.innerHTML = '<meta name="theme-color" content="#03050e">';
  const parent = {};
  type ThemeEvent = { key?: string | null; source?: object; origin?: string; data?: { type: string; light: unknown } };
  const listeners: Record<string, (event: ThemeEvent) => void> = {};
  const fakeWindow = { parent, addEventListener: (type: string, fn: (event: ThemeEvent) => void) => { listeners[type] = fn; } };
  let preference = saved;
  const storage = { getItem: () => { if (blocked) throw new Error('storage unavailable'); return preference; } };
  const script = page.match(/<script>\s*\/\/ Use the same preference[\s\S]*?<\/script>/)?.[0].replace(/^<script>/, '').replace(/<\/script>$/, '');
  expect(script).toBeTruthy();
  new Function('document', 'window', 'localStorage', 'location', script!)(document, fakeWindow, storage, { origin: 'https://cmc.example' });
  return { parent, listeners, setPreference: (value: string | null) => { preference = value; } };
}

describe('Core voice theme', () => {
  it('restores the shared theme before styles and follows storage changes', () => {
    expect(page.indexOf('// Use the same preference')).toBeLessThan(page.indexOf('cmc-galaxy.css'));
    const state = boot('light');
    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#ffffff');
    state.setPreference('dark');
    state.listeners.storage({ key: 'cmc-theme' });
    expect(document.documentElement.classList.contains('light')).toBe(false);
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#0d1b2a');
    expect(styles).toContain('html.light #core-voice-panel');
    expect(styles).toContain('html.light .core-voice-controls');
  });

  it('accepts live changes only from the same-origin parent, even with blocked storage', () => {
    const state = boot(null, true);
    const send = (source: object, origin: string, light: unknown) => state.listeners.message({ source, origin, data: { type: 'cmc-hero-theme', light } });
    send({}, 'https://cmc.example', true);
    send(state.parent, 'https://other.example', true);
    send(state.parent, 'https://cmc.example', 'light');
    expect(document.documentElement.classList.contains('light')).toBe(false);
    send(state.parent, 'https://cmc.example', true);
    expect(document.documentElement.classList.contains('light')).toBe(true);
    send(state.parent, 'https://cmc.example', false);
    expect(document.documentElement.classList.contains('light')).toBe(false);
  });

  it('sends the hero theme when the frame loads and whenever the hero class changes', () => {
    expect(host).toContain("type: 'cmc-hero-theme', light: document.documentElement.classList.contains('light')");
    expect(host).toContain("observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })");
    expect(host).toContain('syncVoice(); syncTheme();');
    expect(host).toContain('return () => observer.disconnect()');
  });
});
