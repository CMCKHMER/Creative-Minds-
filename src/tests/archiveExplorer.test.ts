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
  items: Array<{ id: string; title: string; href: string; relatedContent?: string[]; category: string; contentType: string; accessLevel: string; accessMechanisms: string[]; discoveryState: string; reviewState: string }>;
};
const explorerRuntime = readFileSync(resolve(root, 'public/subjects/archive-explorer.js'), 'utf8');
const runtimeFixture = `
  <form id="archive-explorer-form">
    <input id="archive-search">
    <select id="archive-filter-category"><option value=""></option></select>
    <select id="archive-filter-type"><option value=""></option></select>
    <select id="archive-filter-period"><option value=""></option></select>
    <select id="archive-filter-place"><option value=""></option></select>
    <select id="archive-filter-audience"><option value=""></option></select>
    <select id="archive-filter-interactive"><option value=""></option></select>
  </form>
  <p id="archive-result-count" tabindex="-1"></p>
  <div id="archive-results"></div>
  <nav id="archive-pagination" hidden></nav>
`;

describe('Archive discovery safety', () => {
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

  it('keeps private teacher keys, admin pages, and private test copies out of the catalog', () => {
    const catalogText = JSON.stringify(catalog);
    expect(catalogText).not.toContain('teacher-command-center.html');
    expect(catalogText).not.toContain('/private/');
    expect(catalogText).not.toContain('answer-seals');
    expect(catalogText).not.toContain('teacher-key');
  });

  it('fails closed for review-required or unknown-access records in public discovery', async () => {
    const dom = new JSDOM(runtimeFixture, { url: 'https://example.test/subjects/cambodia-history.html', runScripts: 'outside-only' });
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

  it('keeps the reverted Archive UI detached from the production hub page', () => {
    expect(archiveHtml).not.toContain('archive-explorer.js');
    expect(archiveHtml).not.toContain('archive-explorer.css');
    expect(archiveHtml).not.toContain('id="knowledge-explorer"');
  });
});
