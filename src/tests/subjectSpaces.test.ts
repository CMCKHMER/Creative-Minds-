// @vitest-environment jsdom
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(__dirname, '../..');
const deck = new DOMParser().parseFromString(readFileSync(resolve(root, 'public/teacher-command-center.html'), 'utf8'), 'text/html');

const subjects = [
  { title: 'Cambodia History', path: 'subjects/cambodia-history.html', image: 'history-horizon.webp' },
  { title: 'Math', path: 'subjects/math.html', image: 'math-horizon.webp' },
];

describe('Starship Bridge subject spaces', () => {
  it('keeps existing destinations and links each new subject to a real page', () => {
    const bridge = deck.querySelector('nav[aria-label="Bridge displays"]')!;
    const links = [...bridge.querySelectorAll('a')];
    expect(links).toHaveLength(5);
    expect(links.slice(0, 3).map(link => link.getAttribute('href'))).toEqual(['./#live-results', './?core=1', './#toefl-itp-planner']);
    for (const subject of subjects) {
      const link = links.find(item => item.querySelector('b')?.textContent === subject.title);
      expect(link?.getAttribute('href')).toBe(`./${subject.path}`);
      expect(existsSync(resolve(root, 'public', subject.path))).toBe(true);
    }
  });

  for (const subject of subjects) {
    it(`${subject.title} has a working return link and honest content placeholders`, () => {
      const path = resolve(root, 'public', subject.path);
      const html = readFileSync(path, 'utf8');
      const page = new DOMParser().parseFromString(html, 'text/html');
      expect(page.querySelector('h1')?.textContent).toBe(subject.title);
      expect(page.querySelector('a.back')?.getAttribute('href')).toBe('../teacher-command-center.html');
      expect(page.querySelector('a.hero-link')?.getAttribute('href')).toBe('#subject-content');
      expect(page.querySelector('#subject-content')).not.toBeNull();
      expect([...page.querySelectorAll('.card h3')].map(h => h.textContent)).toEqual(['Lessons', 'Resources', 'Activities']);
      expect(page.querySelector('#subject-content')?.textContent).toContain('will be added here');
      expect(html).toContain(`../assets/images/${subject.image}`);
      expect(existsSync(resolve(root, 'public/assets/images', subject.image))).toBe(true);
      expect(existsSync(resolve(root, 'public/subjects/subject.css'))).toBe(true);
    });
  }
});
