import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const sphere = readFileSync('public/hologram-navigation.html', 'utf8');

const CARDS = ['news', 'tests', 'programs', 'classroom', 'about', 'khmer'] as const;

/**
 * Every sphere destination ("smart") card carries AI-generated preview
 * art via the section's previewImage field (rendered cover-fit in
 * .destination-card-preview, replacing the line icon). Pin the wiring
 * and the artwork files so a card can't silently lose its image.
 */
describe('sphere smart card preview images', () => {
  it('the card template reads previewImage through safePreviewPath', () => {
    expect(sphere).toContain('safePreviewPath(s.previewImage)');
  });

  it('each of the six sections wires its sphere-cards artwork', () => {
    for (const id of CARDS) {
      expect(sphere, id).toContain(`previewImage: './assets/images/sphere-cards/${id}.jpg'`);
    }
  });

  it('every wired artwork file exists and is a real image payload', () => {
    for (const id of CARDS) {
      const path = `public/assets/images/sphere-cards/${id}.jpg`;
      expect(existsSync(path), path).toBe(true);
      expect(statSync(path).size, path).toBeGreaterThan(10_000);
    }
  });
});
