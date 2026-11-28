import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { scorePage, searchPages } from '../lib/searchPages';
import { findPage, SITE_PAGES } from '../lib/sitePages';

const read = (p: string) => readFileSync(resolve(process.cwd(), p), 'utf8');

describe('search ranking', () => {
  it('an exact title match beats everything', () => {
    const hits = searchPages('pricing');
    expect(hits[0].page.id).toBe('pricing');
  });

  it('matches a word inside a title', () => {
    const hits = searchPages('lounge');
    expect(hits[0].page.id).toBe('brain-lounge');
  });

  it('finds a page by a blurb word when the title does not contain it', () => {
    const hits = searchPages('dice');
    expect(hits.map((h) => h.page.id)).toContain('teacher-tools');
  });

  it('ranks a title match above a blurb match', () => {
    const titleScore = scorePage(findPage('games')!, 'games');
    const blurbScore = scorePage(findPage('features')!, 'games');
    expect(titleScore).toBeGreaterThan(blurbScore);
  });

  it('requires every word of a multi-word query', () => {
    const hits = searchPages('toefl mock');
    const ids = hits.map((h) => h.page.id);
    expect(ids).toContain('toefl-ibt-mock');
    // "pricing" mentions neither word pair
    expect(ids).not.toContain('pricing');
  });

  it('returns nothing for an empty query (the palette shows recents instead)', () => {
    expect(searchPages('')).toEqual([]);
    expect(searchPages('   ')).toEqual([]);
  });

  it('returns nothing rather than guessing for a miss', () => {
    expect(searchPages('zzzzqqq')).toEqual([]);
  });

  it('respects the limit', () => {
    expect(searchPages('test', SITE_PAGES, 3).length).toBeLessThanOrEqual(3);
  });

  it('reports the highlight range in the title when there is one', () => {
    const hit = searchPages('mock').find((h) => h.page.id === 'toefl-ibt-mock');
    expect(hit?.titleRange).toBeDefined();
    const [start, end] = hit!.titleRange!;
    expect(hit!.page.title.slice(start, end).toLowerCase()).toBe('mock');
  });

  it('handles regex metacharacters in a query without throwing', () => {
    expect(() => searchPages('c++')).not.toThrow();
    expect(() => searchPages('(test)')).not.toThrow();
    expect(() => searchPages('a.b*c')).not.toThrow();
  });
});

describe('the interaction layer honours the motion contract', () => {
  const motion = read('src/motion.css');

  it('ships a light-theme variant for every new surface', () => {
    for (const sel of ['.cmc-glow::after', '.cmc-palette', '.cmc-grow-card', '.cmc-rail']) {
      const escaped = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      expect(motion).toMatch(new RegExp(`html\\.light[^{]*${escaped}`));
    }
  });

  it('turns the decoration off under prefers-reduced-motion', () => {
    const block = motion.slice(motion.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(block).toContain('.cmc-glow::before');
    expect(block).toContain('.cmc-palette');
    expect(block).toContain('.cmc-grow-card__panel');
    expect(block).toContain('.cmc-rail__bar-fill');
  });

  it('does not animate layout properties', () => {
    // The contract allows transform/opacity only; these must never appear in
    // a new transition or keyframe.
    const newSection = motion.slice(
      motion.indexOf('POINTER GLOW'),
      motion.indexOf('REDUCED MOTION'),
    );
    expect(newSection).not.toMatch(/transition:\s*(width|height|top|left|margin)/);
    expect(newSection).not.toMatch(/@keyframes[^{]*\{[^}]*(width|height):/);
  });

  it('gates the pointer glow on a hover-capable pointer in the hook', () => {
    const hook = read('src/hooks/usePointerGlow.ts');
    expect(hook).toContain('(hover: hover) and (pointer: fine)');
    expect(hook).toContain('prefers-reduced-motion: reduce');
    expect(hook).toContain('requestAnimationFrame');
  });

  it('keeps the palette accessible: dialog, listbox, activedescendant', () => {
    const palette = read('src/components/CommandPalette.tsx');
    expect(palette).toContain('role="dialog"');
    expect(palette).toContain('aria-modal="true"');
    expect(palette).toContain('role="listbox"');
    expect(palette).toContain('aria-activedescendant');
    expect(palette).toContain('aria-selected');
    expect(palette).toContain("event.key === 'Escape'");
  });

  it('mounts the progress provider above the page body', () => {
    const app = read('src/App.tsx');
    expect(app).toMatch(/<ProgressProvider>[\s\S]*<AppBody \/>[\s\S]*<\/ProgressProvider>/);
  });
});
