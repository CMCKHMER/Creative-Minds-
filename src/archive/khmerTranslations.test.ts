import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import archiveCatalog from '../../public/data/archive-catalog.json';
import translations from '../../public/data/khmer-archive-translations.json';

describe('Khmer Archive translation catalog', () => {
  it('declares every linked Khmer history/archive route once', () => {
    const expectedIds = [
      'khmer-time-archive', 'origins-deep-time', 'origins-data-lab', 'before-angkor', 'angkor-wat',
      'sambor-prei-kuk', 'preah-vihear', 'oudong-lab', 'wat-phnom', 'royal-palace', 'national-museum',
      'independence-monument', 'memory-archive', 'phnom-penh-map', 'cambodia-map', 'cambodia-flag', 'khmer-history-hub',
    ];
    expect(translations.schemaVersion).toBe(1);
    expect(translations.defaultLanguage).toBe('en');
    expect(translations.availableLanguages).toEqual(['en', 'km']);
    expect(translations.pages.map((page) => page.recordId).sort()).toEqual([...expectedIds].sort());
    expect(new Set(translations.pages.map((page) => page.recordId)).size).toBe(expectedIds.length);

    for (const page of translations.pages) {
      const source = archiveCatalog.items.find((item) => item.id === page.recordId);
      expect(source, `missing archive source record: ${page.recordId}`).toBeDefined();
      expect(page.title.en).toBe(source?.title);
      expect(page.title.km.trim(), `${page.recordId} needs its Khmer title`).not.toBe('');
      const routePath = page.route.split('#', 1)[0].replace(/^\.\//, '');
      const fullPath = resolve(process.cwd(), 'public/subjects', routePath);
      expect(existsSync(fullPath), `${page.recordId}: ${page.route}`).toBe(true);
      expect(readFileSync(fullPath, 'utf8'), `${page.recordId} must load the shared language switch`).toContain('./archive-language-toggle.js');
    }
  });

  it('keeps the partial rollout and native-speaker review disclosure explicit', () => {
    expect(translations.translationPolicy.status).toBe('draft');
    expect(translations.translationPolicy.proofreadingRequired).toBe(true);
    expect(translations.translationPolicy.externalRuntimeTranslation).toBe(false);
    expect(translations.translationPolicy.completeCoverageRequiredBeforeEnablingLanguageControl).toBe(false);
    expect(translations.translationPolicy.partialCoverageAllowed).toBe(true);
    expect(translations.translationPolicy.draftDisclosureRequired).toBe(true);
    expect(translations.pages.some((page) => page.coverage !== 'not-translated')).toBe(true);
    expect(translations.pages.every((page) => page.coverage !== 'complete')).toBe(true);
    expect(translations.pages.every((page) => page.review === 'draft-requires-native-speaker-proofread')).toBe(true);
    for (const page of translations.pages) {
      for (const [key, phrase] of Object.entries(page.strings ?? {})) {
        expect(phrase.en.trim(), `${page.recordId}.${key} missing English`).not.toBe('');
        expect(phrase.km.trim(), `${page.recordId}.${key} missing Khmer`).not.toBe('');
        expect(['draft', 'existing-draft', 'source-khmer']).toContain(phrase.status);
      }
    }
    expect(translations.notice.km.trim()).not.toBe('');
  });

  it('covers every unique static body-text fragment in all 17 archive pages', () => {
    let auditedFragments = 0;
    for (const page of translations.pages) {
      const routePath = page.route.split('#', 1)[0].replace(/^\.\//, '');
      const html = readFileSync(resolve(process.cwd(), 'public/subjects', routePath), 'utf8');
      const document = new JSDOM(html).window.document;
      const catalogEnglish = new Set(Object.values(page.strings ?? {}).map(({ en }) => en.trim().replace(/\s+/g, ' ')));
      const sourceText = new Set<string>();
      const walker = document.createTreeWalker(document.body, 4);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (node.parentElement?.closest('script, style, svg, template, [aria-hidden="true"], [data-archive-language="en-only"]')) continue;
        const text = node.textContent?.trim().replace(/\s+/g, ' ');
        if (text && text.length > 2) sourceText.add(text);
      }
      for (const text of sourceText) {
        expect(catalogEnglish.has(text), `${page.recordId} missing static body text: ${text}`).toBe(true);
        auditedFragments++;
      }
    }
    expect(auditedFragments).toBeGreaterThan(1400);
  });

  it('translates known copy, leaves unknown text intact, and restores English', async () => {
    const html = '<!doctype html><html lang="en"><head><title>English page title</title></head><body><button id="lang-toggle-btn">ខ្មែរ / EN</button><p id="known">TIME PORTAL</p><p id="unknown">Uncatalogued runtime label</p></body></html>';
    const dom = new JSDOM(html, {
      url: 'https://archive.example/subjects/khmer-time-archive.html',
      runScripts: 'outside-only',
    });
    const browser = dom.window as unknown as Window & {
      fetch: typeof fetch;
      __archiveLanguageReady: Promise<{ unavailable?: boolean }>;
    };
    browser.fetch = async () => ({ ok: true, json: async () => translations } as Response);
    const legacyToggle = dom.window.document.querySelector('#lang-toggle-btn')!;
    let legacyToggleClicks = 0;
    legacyToggle.addEventListener('click', () => {
      legacyToggleClicks++;
      dom.window.document.documentElement.lang = dom.window.document.documentElement.lang === 'en' ? 'km' : 'en';
    });
    const runtime = readFileSync(resolve(process.cwd(), 'public/subjects/archive-language-toggle.js'), 'utf8');
    dom.window.eval(runtime);
    await browser.__archiveLanguageReady;

    const translated = Object.values(translations.pages.find((page) => page.recordId === 'khmer-time-archive')!.strings!)
      .find((phrase) => phrase.en === 'TIME PORTAL')!.km;
    const select = dom.window.document.querySelector<HTMLSelectElement>('#cm-archive-language-select');
    expect(select).not.toBeNull();
    expect(dom.window.document.documentElement.lang).toBe('en');
    expect(dom.window.document.querySelector('#cm-archive-language-note')?.textContent).toBe(translations.notice.en);
    const panel = dom.window.document.querySelector<HTMLElement>('#cm-archive-language');
    const launcher = dom.window.document.querySelector<HTMLButtonElement>('#cm-archive-language-launcher');
    expect(panel?.hidden).toBe(true);
    expect(launcher?.hidden).toBe(false);
    expect(launcher?.textContent).toBe('Lang');
    launcher!.click();
    expect(panel?.hidden).toBe(false);
    expect(dom.window.localStorage.getItem('cm-archive-language-panel-hidden')).toBe('false');
    select!.value = 'km';
    select!.dispatchEvent(new dom.window.Event('change'));
    expect(dom.window.document.querySelector('#known')?.textContent).toBe(translated);
    expect(dom.window.document.title).toBe(translations.pages.find((page) => page.recordId === 'khmer-time-archive')!.title.km);
    expect(legacyToggleClicks).toBe(1);
    expect(dom.window.document.querySelector('#unknown')?.textContent).toBe('Uncatalogued runtime label');
    const dynamicText = dom.window.document.createElement('p');
    dynamicText.textContent = 'TIME PORTAL';
    const dynamicButton = dom.window.document.createElement('button');
    dynamicButton.setAttribute('aria-label', 'TIME PORTAL');
    dom.window.document.body.append(dynamicText, dynamicButton);
    await new Promise((resolveTick) => setTimeout(resolveTick, 0));
    expect(dynamicText.textContent).toBe(translated);
    expect(dynamicButton.getAttribute('aria-label')).toBe(translated);
    expect(dom.window.document.documentElement.lang).toBe('km');
    expect(dom.window.localStorage.getItem('cm-archive-language')).toBe('km');
    expect(dom.window.document.querySelector('#cm-archive-language-note')?.textContent).toBe(translations.notice.km);
    dom.window.document.querySelector<HTMLButtonElement>('.cm-language-hide')!.click();
    expect(panel?.hidden).toBe(true);
    expect(launcher?.hidden).toBe(false);
    expect(dom.window.localStorage.getItem('cm-archive-language-panel-hidden')).toBe('true');
    launcher!.click();
    expect(panel?.hidden).toBe(false);
    expect(launcher?.hidden).toBe(true);
    expect(dom.window.localStorage.getItem('cm-archive-language-panel-hidden')).toBe('false');

    select!.value = 'en';
    select!.dispatchEvent(new dom.window.Event('change'));
    expect(dom.window.document.querySelector('#known')?.textContent).toBe('TIME PORTAL');
    expect(dynamicText.textContent).toBe('TIME PORTAL');
    expect(dynamicButton.getAttribute('aria-label')).toBe('TIME PORTAL');
    expect(dom.window.document.title).toBe('English page title');
    expect(dom.window.document.documentElement.lang).toBe('en');
    expect(legacyToggleClicks).toBe(2);
    dom.window.close();
  });

  it('provides complete English and Khmer draft text for each shared interface phrase', () => {
    expect(Object.keys(translations.phrases).length).toBeGreaterThanOrEqual(20);
    for (const [key, phrase] of Object.entries(translations.phrases)) {
      expect(phrase.en.trim(), `${key} missing English`).not.toBe('');
      expect(phrase.km.trim(), `${key} missing Khmer`).not.toBe('');
      expect(phrase.status).toBe('draft');
    }
  });

  it('does not introduce an external translator dependency into archive pages', () => {
    const forbidden = /translate\.google|googleapis\.com\/translate|libretranslate/i;
    for (const page of translations.pages) {
      const source = readFileSync(resolve(process.cwd(), 'public/subjects', page.route.split('#', 1)[0].replace(/^\.\//, '')), 'utf8');
      expect(source).not.toMatch(forbidden);
    }
  });
});
