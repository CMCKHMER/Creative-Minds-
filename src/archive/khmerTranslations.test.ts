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
      expect(existsSync(resolve(process.cwd(), 'public/subjects', routePath)), `${page.recordId}: ${page.route}`).toBe(true);
    }
  });

  it('keeps draft translations explicit and prevents enabling an incomplete collection toggle', () => {
    expect(translations.translationPolicy.status).toBe('draft');
    expect(translations.translationPolicy.proofreadingRequired).toBe(true);
    expect(translations.translationPolicy.externalRuntimeTranslation).toBe(false);
    expect(translations.translationPolicy.completeCoverageRequiredBeforeEnablingLanguageControl).toBe(true);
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
        if (node.parentElement?.closest('script, style, svg, template, [aria-hidden="true"]')) continue;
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
