// @vitest-environment jsdom
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(process.cwd(), 'public');
const html = readFileSync(resolve(root, 'subjects/science.html'), 'utf8');

describe('public science collection', () => {
  it('offers reading without an account or teacher-only tests', () => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(html).not.toMatch(/CMC_GATE\.guard\s*\(/);
    expect(doc.querySelector('h1')?.textContent).toContain('Science');
    expect(doc.querySelectorAll('#explore article')).toHaveLength(10);
    expect(doc.querySelector('a[href="./photosynthesis-lab.html"]')).not.toBeNull();
    expect(existsSync(resolve(root, 'subjects/photosynthesis-lab.html'))).toBe(true);
    for (const file of ['photosynthesis-lab-g5.html', 'photosynthesis-lab-g42.html', 'photosynthesis-lab-g41.html']) {
      expect(doc.querySelector(`a[href="./${file}"]`)).not.toBeNull();
      expect(existsSync(resolve(root, 'subjects', file))).toBe(true);
    }
    expect(doc.querySelector('form')).toBeNull();
    expect(doc.querySelector('a.back')?.getAttribute('href')).toBe('../');
    expect(doc.querySelector('a.hero-link')?.getAttribute('href')).toBe('#explore');
    expect(existsSync(resolve(root, 'assets/images/science-observatory.jpg'))).toBe(true);
  });

  it('switches themes and preserves the selection', () => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const runtime = [...doc.querySelectorAll('script')].at(-1)?.textContent ?? '';
    const values = new Map<string, string>();
    const store = { setItem: (key: string, value: string) => values.set(key, value) };
    new Function('document', 'localStorage', runtime)(doc, store);
    const button = doc.querySelector<HTMLButtonElement>('#theme-toggle')!;
    button.click();
    expect(doc.documentElement.classList.contains('light')).toBe(true);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(values.get('cmc-theme')).toBe('light');
    button.click();
    expect(doc.documentElement.classList.contains('light')).toBe(false);
    expect(values.get('cmc-theme')).toBe('dark');
  });
});
