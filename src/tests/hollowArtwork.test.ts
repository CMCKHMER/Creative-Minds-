import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtempSync, rmSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = 'library-src/the-hollow-below';
const html = readFileSync('public/library/the-hollow-below.html', 'utf8');

describe('The Hollow Below artwork', () => {
  it('embeds the actual local scene artwork and cover without CDN dependencies', () => {
    for (const name of ['threshold', 'corridor']) {
      const image = readFileSync(`${root}/assets/${name}.jpg`);
      expect(image.subarray(0, 3).toString('hex')).toBe('ffd8ff');
      expect(image.length).toBeGreaterThan(20_000);
      expect(html).toContain(`${name}: 'data:image/jpeg;base64,${image.toString('base64')}'`);
    }
    const cover = readFileSync('public/library/covers/the-hollow-below.jpg');
    expect(html).toContain(`cover: 'data:image/jpeg;base64,${cover.toString('base64')}'`);
    expect(html).not.toContain('z-cdn-media');
    expect(html).toContain('imageRequest === sceneImageRequest');
  });

  it('rebuilds the checked-in standalone page deterministically without network access', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hollow-build-'));
    try {
      const out = join(dir, 'book.html');
      execFileSync('python3', [`${root}/tools/build_singlefile.py`, out, '--datauri']);
      expect(readFileSync(out, 'utf8')).toBe(html);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
