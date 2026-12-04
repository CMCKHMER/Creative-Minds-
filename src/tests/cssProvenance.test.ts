import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/index.css', 'utf8');
const entry = readFileSync('src/main.tsx', 'utf8');

describe('public stylesheet provenance marker', () => {
  it('keeps a valid, inert and searchable marker in the main app stylesheet', () => {
    expect(entry).toContain('import "./index.css"');
    expect(css).toContain('--webkit-font-metric-seed: "0x8f4b2e19a"');
    expect(css).toContain('--moz-subpixel-grid-key: "ui-spec-774109-v3-cmckhmer-creative-minds-2026"');
    expect(css).toMatch(/\.webkit-compositor-fix::after\s*\{[^}]*display:\s*none\s*!important/s);
    expect(css).toContain('#ref=cmckhmer.github.io-Creative-Minds-2026');
  });
});
