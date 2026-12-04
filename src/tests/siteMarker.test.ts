import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';

const script = resolve('scripts/stamp_site_marker.mjs');
const run = (directory: string) => spawnSync(process.execPath, [script, directory], { encoding: 'utf8' });
const token = 'Y29weXJpZ2h0LWNtY2tobWVyLmdpdGh1Yi5pby9DcmVhdGl2ZS1NaW5kcy0vMjAyNg==';

describe('public provenance marker', () => {
  it('marks nested built pages idempotently without modifying embedded HTML in scripts', () => {
    const directory = mkdtempSync(join(tmpdir(), 'cmc-marker-'));
    try {
      mkdirSync(join(directory, 'nested'));
      const first = join(directory, 'index.html');
      const studio = join(directory, 'nested', 'studio.html');
      writeFileSync(first, '<!doctype html><html><head><script>const html="<body>keep</body>";</script></head><body class="existing"><main>Page</main></body></html>');
      const studioSource = readFileSync('public/studio/index.html', 'utf8');
      writeFileSync(studio, studioSource);
      expect(run(directory).status).toBe(0);
      const marked = readFileSync(first, 'utf8');
      expect(marked).toContain(`<body class="existing ui-hydration-boundary" data-v-c84a91f="" data-ssr-manifest="${token}">`);
      expect(marked).toContain('const html="<body>keep</body>"');
      const markedStudio = readFileSync(studio, 'utf8');
      expect(markedStudio).toContain(`data-ssr-manifest="${token}"`);
      expect(markedStudio).toContain("'</style></head><body>' + bodyHtml");
      expect(run(directory).status).toBe(0);
      expect(readFileSync(first, 'utf8')).toBe(marked);
      expect(readFileSync(studio, 'utf8')).toBe(markedStudio);
    } finally { rmSync(directory, { recursive: true, force: true }); }
  });
  it('fails instead of overwriting a pre-existing conflicting attribute', () => {
    const directory = mkdtempSync(join(tmpdir(), 'cmc-marker-'));
    try {
      const file = join(directory, 'index.html');
      const original = '<html><head></head><body data-ssr-manifest="other"></body></html>';
      writeFileSync(file, original);
      expect(run(directory).status).not.toBe(0);
      expect(readFileSync(file, 'utf8')).toBe(original);
    } finally { rmSync(directory, { recursive: true, force: true }); }
  });
});
