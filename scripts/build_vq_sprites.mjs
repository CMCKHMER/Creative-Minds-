#!/usr/bin/env node
/**
 * Build transparent 2.5D NPC sprite sheets for the Talk to me / Srok Speak RPG.
 *
 * The artwork originated in PR #510 ("Upgrade Voice Quest RPG sprites,
 * buildings, and character audio", commit 2201191638a99627e3c4e5222815c29ad1823616),
 * which was later reverted. That PR shipped four-frame 1024x1024 PNG atlases on
 * a solid black background and keyed the black out in the browser on every load
 * (~9 MB of PNGs plus a per-pixel flood fill at boot).
 *
 * This script reproduces the same frames with the background already removed
 * and encodes them as transparent WebP, matching the existing explorer/vanna/
 * leakhena sheets. Run with `sharp` installed (`npm install --no-save sharp`):
 *
 *   node scripts/build_vq_sprites.mjs <input-dir> <output-dir>
 *
 * Source PNGs are intentionally not committed; the exact blob hashes are
 * recorded in public/images/voice-quest-rpg/SPRITES-SOURCE.txt.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

const [inDir, outDir] = process.argv.slice(2);
if (!inDir || !outDir) {
  console.error('Usage: node scripts/build_vq_sprites.mjs <input-dir> <output-dir>');
  process.exit(1);
}
const input = resolve(inDir);
const output = resolve(outDir);
mkdirSync(output, { recursive: true });

/** Flood-fill near-black pixels reachable from the sheet's outer border. */
function keyOutBlackBackground(buf, w, h) {
  const d = Buffer.from(buf);
  const visited = new Uint8Array(w * h);
  const isNearBlack = (idx) => {
    const p = idx * 4;
    return d[p] <= 24 && d[p + 1] <= 24 && d[p + 2] <= 24 && d[p + 3] > 0;
  };
  const stack = [];
  for (let x = 0; x < w; x++) { stack.push(x); stack.push((h - 1) * w + x); }
  for (let y = 1; y < h - 1; y++) { stack.push(y * w); stack.push(y * w + (w - 1)); }
  while (stack.length) {
    const idx = stack.pop();
    if (visited[idx]) continue;
    visited[idx] = 1;
    if (!isNearBlack(idx)) continue;
    d[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) stack.push(idx - 1);
    if (x < w - 1) stack.push(idx + 1);
    if (y > 0) stack.push(idx - w);
    if (y < h - 1) stack.push(idx + w);
  }
  // Soft-defringe: any remaining dark pixel that touches the now-transparent
  // outside gets its alpha scaled down by its luminance, so anti-aliased black
  // edges do not leave a dark outline around the character on a light map.
  const outside = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) outside[i] = d[i * 4 + 3] === 0 ? 1 : 0;
  const fringe = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (outside[i] || d[i * 4 + 3] === 0) continue;
      if (outside[i - 1] || outside[i + 1] || outside[i - w] || outside[i + w]) fringe[i] = 1;
    }
  }
  for (let i = 0; i < w * h; i++) {
    if (!fringe[i]) continue;
    const p = i * 4;
    const lum = (d[p] + d[p + 1] + d[p + 2]) / 3;
    if (lum > 90) continue;
    d[p + 3] = Math.round(d[p + 3] * Math.max(0, (lum - 18) / 72));
  }
  return d;
}

const files = readdirSync(input).filter((f) => /^[a-z]+-sheet\.png$/.test(f)).sort();
if (files.length === 0) throw new Error(`No *-sheet.png files in ${input}`);

for (const file of files) {
  const { data, info } = await sharp(join(input, file))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const keyed = keyOutBlackBackground(data, info.width, info.height);
  const target = join(output, file.replace(/\.png$/, '.webp'));
  const out = await sharp(keyed, { raw: { width: info.width, height: info.height, channels: 4 } })
    .webp({ quality: 88, alphaQuality: 95, effort: 6 })
    .toBuffer();
  writeFileSync(target, out);
  console.log(`${file} ${info.width}x${info.height} -> ${target.split('/').pop()} ${(out.length / 1024).toFixed(0)} KB`);
}
