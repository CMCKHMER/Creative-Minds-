import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const BOOK_DIR = resolve(ROOT, 'public/gep/world-class-2');
const read = (file: string) => readFileSync(resolve(BOOK_DIR, file), 'utf8');

describe('World Class 2 combined GEP book', () => {
  it('is linked from the GEP resource card and has its own return path', () => {
    const hub = readFileSync(resolve(ROOT, 'src/components/GEPISecHub.tsx'), 'utf8');
    const index = read('index.html');
    expect(hub).toContain("href: './gep/world-class-2/index.html'");
    expect(hub).toContain("World Class 2 — Combined Teacher's Book");
    expect(index).toContain('href="../../#gep-isec"');
    expect(index).toContain('Combined Teacher’s Book');
  });

  it('preserves the complete Book 1 source with all six units and working local theme fallback', () => {
    const book = read('book1.html');
    for (const unit of [
      'Unit 1: Technology',
      'Unit 2: Money Talks',
      'Unit 3: Cities & Transport',
      'Unit 4: Communication',
      'Unit 5: Archaeology',
      'Unit 6: The Future',
    ]) expect(book).toContain(unit);
    expect(book).toContain('function showUnit(num, btn)');
    expect(book).toContain('window.RysHubTheme = window.RysHubTheme ||');
    expect(book).toContain('href="index.html"');
    expect(book).not.toContain('../assets/ryshub-');
  });

  it('boots Book 1 navigation and theme controls without the optional site scripts', () => {
    const dom = new JSDOM(read('book1.html'), {
      runScripts: 'dangerously',
      url: 'https://example.test/gep/world-class-2/book1.html',
      beforeParse(window) {
        window.scrollTo = () => {};
      },
    });
    const { document } = dom.window;
    const unitOneButton = document.querySelectorAll<HTMLButtonElement>('.nav-btn')[1];
    dom.window.eval('showUnit(1, document.querySelectorAll(".nav-btn")[1])');
    expect(document.getElementById('unit-1')?.classList.contains('active')).toBe(true);
    expect(document.getElementById('unit-home')?.classList.contains('active')).toBe(false);
    document.querySelector<HTMLButtonElement>('.theme-toggle')?.click();
    expect(document.body.classList.contains('dark-mode')).toBe(true);
    expect(unitOneButton).toBeTruthy();
    dom.window.close();
  });

  it('includes the supplied Book 2B scope and accurately flags the missing lesson files', () => {
    const index = read('index.html');
    const book2b = read('book2b.html');
    for (const title of [
      'Live and Learn',
      'The Cult of Celebrity',
      'To Your Health!',
      'Our Most Precious Resource',
      'Inspired Minds',
      'What’s So Funny?',
    ]) {
      expect(index).toContain(title);
      expect(book2b).toContain(title);
    }
    expect(book2b).toContain('files seperate/');
    expect(book2b).toContain('those files are absent from the upload');
    expect(index).toContain('lesson file not supplied');
  });

  it('has no broken local navigation or script references in the combined hub pages', () => {
    for (const file of ['index.html', 'book1.html', 'book2b.html']) {
      const html = read(file);
      const refs = [...html.matchAll(/(?:href|src)="([^"#]+)"/g)].map((match) => match[1]);
      for (const ref of refs) {
        if (/^(?:[a-z]+:|\/\/)/i.test(ref)) continue;
        const localPath = ref.split('#')[0].split('?')[0];
        expect(existsSync(resolve(BOOK_DIR, localPath)), `${file} references ${ref}`).toBe(true);
      }
    }
    expect(existsSync(resolve(BOOK_DIR, 'book1.html'))).toBe(true);
  });
});
