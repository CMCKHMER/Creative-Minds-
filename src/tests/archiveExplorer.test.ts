// @vitest-environment jsdom
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { describe, expect, it, vi } from 'vitest';

const { JSDOM } = createRequire(import.meta.url)('jsdom') as {
  JSDOM: new (html: string, options: { url: string; runScripts: 'outside-only' }) => {
    window: Window & typeof globalThis & { eval: (source: string) => unknown; fetch: typeof fetch; close: () => void };
  };
};
const root = resolve(process.cwd());
const archiveHtml = readFileSync(resolve(root, 'public/subjects/cambodia-history.html'), 'utf8');
const catalog = JSON.parse(readFileSync(resolve(root, 'public/data/archive-catalog.json'), 'utf8')) as {
  schemaVersion: number;
  items: Array<{ id: string; title: string; href: string; relatedContent?: string[]; category: string; contentType: string; format?: string; historicalPeriod?: string; location?: string; audience?: string[]; interactive?: boolean; accessLevel: string; accessMechanisms: string[]; discoveryState: string; reviewState: string }>;
};
const explorerRuntime = readFileSync(resolve(root, 'public/subjects/archive-explorer.js'), 'utf8');

describe('Archive Knowledge Explorer catalog', () => {
  it('has unique catalog records, valid relationship IDs, and resolvable local destinations', () => {
    expect(catalog.schemaVersion).toBe(2);
    const ids = catalog.items.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    const known = new Set(ids);
    for (const item of catalog.items) {
      expect(item.title.trim()).not.toBe('');
      expect(item.category.trim()).not.toBe('');
      expect(item.contentType.trim()).not.toBe('');
      expect(item.href).toMatch(/^\.\.?\//);
      for (const related of item.relatedContent ?? []) expect(known.has(related), `${item.id} -> ${related}`).toBe(true);
      const route = new URL(item.href, 'https://example.test/subjects/cambodia-history.html');
      expect(route.origin).toBe('https://example.test');
      const localPath = route.pathname === '/' ? resolve(root, 'index.html') : resolve(root, 'public', 'subjects', route.pathname.split('/').at(-1)!);
      expect(existsSync(localPath), `${item.id}: ${item.href} -> ${localPath}`).toBe(true);
    }
  });

  it('keeps private teacher keys, admin pages, and private test copies out of student-facing catalog', () => {
    const catalogText = JSON.stringify(catalog);
    expect(catalogText).not.toContain('teacher-command-center.html');
    expect(catalogText).not.toContain('/private/');
    expect(catalogText).not.toContain('answer-seals');
    expect(catalogText).not.toContain('teacher-key');
  });

  it('fails closed for review-required or unknown-access items in public discovery', async () => {
    const dom = new JSDOM(archiveHtml, { url: 'https://example.test/subjects/cambodia-history.html', runScripts: 'outside-only' });
    dom.window.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => catalog });
    dom.window.eval(explorerRuntime);
    const count = dom.window.document.getElementById('archive-result-count')!;
    await vi.waitFor(() => expect(count.textContent).toContain('23 items'));
    const rendered = [...dom.window.document.querySelectorAll('.archive-result-card h4')].map((heading) => heading.textContent);
    for (const id of ['origins-deep-time', 'before-angkor', 'sambor-prei-kuk', 'oudong-lab', 'solar-system', 'reading-room']) {
      expect(rendered).not.toContain(catalog.items.find((item) => item.id === id)?.title);
    }
    dom.window.close();
  });

  it('preserves the archive era rail, theme control and original featured exhibits alongside the explorer', () => {
    expect(archiveHtml).toContain('id="themeToggleBtn"');
    expect(archiveHtml).toContain('id="eraNodeList"');
    expect(archiveHtml).toContain('href="./khmer-time-archive.html#origins"');
    expect(archiveHtml).toContain('href="./angkor-wat-3d.html"');
    expect(archiveHtml).toContain('href="./phnom-penh-3d.html"');
    expect(archiveHtml).toContain('href="./memory-archive-1975-1979.html"');
    expect(archiveHtml).toContain('id="knowledge-explorer"');
    expect(archiveHtml).toContain('id="archive-search"');
  });

  it('supports metadata search, category shortcuts, multi-filtering, and pagination', async () => {
    const dom = new JSDOM(archiveHtml, { url: 'https://example.test/subjects/cambodia-history.html', runScripts: 'outside-only' });
    dom.window.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => catalog });
    dom.window.eval(explorerRuntime);
    const doc = dom.window.document;
    const count = doc.getElementById('archive-result-count')!;
    await vi.waitFor(() => expect(count.textContent).toContain('of'));
    expect(doc.querySelectorAll('.archive-result-card').length).toBeLessThanOrEqual(9);
    expect(doc.getElementById('archive-pagination')?.hasAttribute('hidden')).toBe(false);
    const publiclyDiscoverable = catalog.items.filter((item) => item.discoveryState === 'public');
    (doc.querySelector('#archive-pagination button:last-child') as HTMLButtonElement).click();
    expect(doc.querySelector('#archive-pagination span')?.textContent).toBe(`Page 2 of ${Math.ceil(publiclyDiscoverable.length / 9)}`);

    const search = doc.getElementById('archive-search') as HTMLInputElement;
    search.value = 'Tonle Sap';
    search.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    expect(count.textContent).toContain('of 2 items');
    expect(doc.querySelector('.archive-result-card h4')?.textContent).toContain('Origins Data Lab');

    search.value = '';
    search.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    doc.querySelector<HTMLAnchorElement>('[data-archive-shortcut="interactive"]')!.click();
    const experience = doc.getElementById('archive-filter-interactive') as HTMLSelectElement;
    expect(experience.value).toBe('yes');
    expect([...doc.querySelectorAll('.archive-result-card')].every((card) => card.querySelector('.archive-result-meta')?.textContent?.includes('Interactive'))).toBe(true);

    doc.querySelector<HTMLAnchorElement>('[data-archive-shortcut="Cambodian History"]')!.click();
    const category = doc.getElementById('archive-filter-category') as HTMLSelectElement;
    expect(experience.value).toBe('');
    expect(category.value).toBe('Cambodian History');
    expect([...doc.querySelectorAll('.archive-result-meta span:first-child')].every((el) => el.textContent === 'Cambodian History')).toBe(true);

    category.value = '';
    category.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    const type = doc.getElementById('archive-filter-type') as HTMLSelectElement;
    type.value = 'Landmark';
    type.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    experience.value = 'yes';
    experience.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    expect([...doc.querySelectorAll('.archive-result-card .archive-result-meta')].every((meta) => meta.textContent?.includes('Landmark') && meta.textContent.includes('3D Experience'))).toBe(true);

    type.value = 'Map';
    (doc.getElementById('archive-filter-place') as HTMLSelectElement).value = 'Phnom Penh';
    for (const id of ['archive-filter-type', 'archive-filter-place']) doc.getElementById(id)!.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    expect([...doc.querySelectorAll('.archive-result-card h4')].map((el) => el.textContent)).toEqual(['Phnom Penh 3D City Explorer']);

    (doc.getElementById('archive-explorer-form') as HTMLFormElement).reset();
    await new Promise((resolvePromise) => dom.window.setTimeout(resolvePromise, 0));
    expect((doc.getElementById('archive-filter-type') as HTMLSelectElement).value).toBe('');
    expect(count.textContent).toContain('of');
    dom.window.close();
  });

  it('contains tablet and narrow-phone layout rules for filters and result cards', () => {
    const css = readFileSync(resolve(root, 'public/subjects/archive-explorer.css'), 'utf8');
    expect(css).toContain('@media (max-width: 900px)');
    expect(css).toContain('@media (max-width: 560px)');
    expect(css).toContain('grid-template-columns: minmax(0, 1fr)');
    expect(css).toContain('prefers-reduced-motion: reduce');
  });
});
