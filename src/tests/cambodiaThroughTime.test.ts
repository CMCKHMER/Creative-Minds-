// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { CORE_RECOMMENDATION_SCORE, findAnyCorePage, searchCore } from '../lib/coreSearch';
import { KHMER_SUBJECT_PAGES } from '../lib/sitePages';
import { VOICE_PAGES } from '../lib/voiceCore/registries';

const archivePath = resolve(process.cwd(), 'public/subjects/khmer-time-archive.html');
const html = readFileSync(archivePath, 'utf8');
const page = new DOMParser().parseFromString(html, 'text/html');

describe('Cambodia Through Time integration', () => {
  it('adds the nine learning threads as routes into the existing five chambers', () => {
    const cards = [...page.querySelectorAll('[aria-label="Nine Cambodia history learning threads"] article')];
    expect(cards).toHaveLength(9);
    expect(cards.map((card) => card.querySelector('h3')?.textContent?.trim())).toEqual([
      'Early Cambodian Civilizations', 'Funan', 'Chenla & Early Khmer Polities', 'Angkor',
      'Post-Angkor Cambodia', 'French Colonial Period', 'Independence & Political Change',
      'Conflict & Khmer Rouge', 'Recovery & Contemporary Cambodia',
    ]);

    const script = [...page.querySelectorAll('script:not([src])')].find((candidate) => candidate.textContent?.includes('LEARNING_ERA_ROUTES'));
    expect(script).toBeTruthy();
    expect(() => new vm.Script(script!.textContent ?? '', { filename: 'khmer-time-archive-inline.js' })).not.toThrow();
    for (const stage of [
      'origins-deep', 'early-funan', 'early-chenla', 'angkor-early', 'middle-river',
      'modern-independence', 'modern-shift', 'modern-contemporary',
    ]) expect(page.getElementById(stage)).not.toBeNull();
    expect(html).toContain('Historical content has not yet been independently verified');
    expect(html).toContain('Maps and 3D scenes are illustrative reconstructions');
    expect(html).toContain('href="./memory-archive-1975-1979.html"');
  });

  it('keeps the archive, map, and memorial resources registered for Core and voice navigation', () => {
    expect(KHMER_SUBJECT_PAGES['khmer-time-archive'].href).toContain('subjects/khmer-time-archive.html');
    expect(KHMER_SUBJECT_PAGES['cambodia-map-3d'].href).toContain('subjects/cambodia-map-3d.html');
    expect(KHMER_SUBJECT_PAGES['memory-archive'].href).toContain('subjects/memory-archive-1975-1979.html');
    expect(findAnyCorePage('khmer-time-archive')?.blurb).toContain('nine focused learning threads');
    expect(searchCore('Khmer Rouge records')[0]).toMatchObject({ page: { id: 'memory-archive' }, score: CORE_RECOMMENDATION_SCORE });
    expect(searchCore('French colonial Cambodia')[0]).toMatchObject({ page: { id: 'khmer-time-archive' }, score: CORE_RECOMMENDATION_SCORE });
    expect(searchCore('Post-Angkor history')[0]).toMatchObject({ page: { id: 'khmer-time-archive' }, score: CORE_RECOMMENDATION_SCORE });
    expect(searchCore('Funan')[0]).toMatchObject({ page: { id: 'khmer-time-archive' }, score: CORE_RECOMMENDATION_SCORE });
    expect(searchCore('Chenla')[0]).toMatchObject({ page: { id: 'khmer-time-archive' }, score: CORE_RECOMMENDATION_SCORE });
    expect(searchCore('Early Cambodian Civilizations')[0]).toMatchObject({ page: { id: 'khmer-time-archive' }, score: CORE_RECOMMENDATION_SCORE });
    expect(searchCore('Independence and political change')[0]).toMatchObject({ page: { id: 'khmer-time-archive' }, score: CORE_RECOMMENDATION_SCORE });
    expect(VOICE_PAGES.find(({ id }) => id === 'memory-archive')?.aliases).toContain('Khmer Rouge');
  });
});
