// Light theme — accent coverage.
//
// The light theme remaps Tailwind's pale accent text to dark ink so it reads
// on paper (`html.light .text-cyan-300 { color: … }`). Those rules are global,
// so they also reach into `[data-keep-dark]` artwork zones — the dark cards on
// the Features band, the CTA, the hologram stage — where the remapped colour
// is dark-on-dark and the label disappears (owner report, 28 Nov 2026: the
// "Teacher resources · Member access" chip on the CTA band).
//
// The fix is a guard list: `html.light [data-keep-dark] .text-cyan-300 { … }`
// restores the dark-zone accent. There is no inheritance fallback — a class
// that is remapped globally and NOT guarded simply keeps the dark ink — so the
// two lists have to stay in step. This test reads both stylesheets and fails
// when a remapped accent has no guard.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(__dirname, '../..');
const read = (f: string) => readFileSync(resolve(ROOT, f), 'utf8');

const indexCss = read('src/index.css');
const glassCss = read('src/glass.css');

/** Every `.text-<family>-<step>` the light theme remaps at the top level. */
function remapped(css: string): Set<string> {
  const out = new Set<string>();
  for (const m of css.matchAll(/html\.light\s+\.text-([a-z]+-\d+)/g)) out.add(m[1]);
  return out;
}

/** Every class restored inside a `[data-keep-dark]` zone. */
function guarded(css: string): Set<string> {
  const out = new Set<string>();
  for (const block of css.matchAll(/html\.light \[data-keep-dark\][^{]*\{[^}]*\}/g)) {
    for (const m of block[0].matchAll(/\.text-([a-z]+-\d+)/g)) out.add(m[1]);
  }
  return out;
}

/** The classes the components actually paint (so we only demand guards that matter). */
function usedInComponents(): Set<string> {
  const out = new Set<string>();
  const files = [
    'src/components/FeaturesBento.tsx',
    'src/components/CtaSection.tsx',
    'src/components/AiFutureShowcase.tsx',
    'src/components/BrainLoungePage.tsx',
    'src/components/LearningGamesPage.tsx',
    'src/components/BiWeeklyScoresCard.tsx',
    'src/components/BiWeeklyTestsPanel.tsx',
    'src/components/BookReader.tsx',
  ];
  for (const f of files) {
    let src: string;
    try { src = read(f); } catch { continue; }
    for (const m of src.matchAll(/\btext-([a-z]+-\d+)\b/g)) out.add(m[1]);
  }
  return out;
}

const both = indexCss + '\n' + glassCss;
const remappedAll = remapped(both);
const guardedAll = guarded(both);

describe('light theme — dark-zone accent guards', () => {
  it('every accent the light theme remaps is also guarded inside [data-keep-dark]', () => {
    const used = usedInComponents();
    const missing = [...remappedAll].filter((c) => used.has(c) && !guardedAll.has(c)).sort();
    expect(missing, `add html.light [data-keep-dark] .text-<class> { … } for: ${missing.join(', ')}`).toEqual([]);
  });

  it('the CTA chip’s accent is guarded (the reported bug)', () => {
    // The chip is `bg-cyan-950/80 … text-cyan-300` inside a data-keep-dark card.
    const cta = read('src/components/CtaSection.tsx');
    expect(cta).toContain('text-cyan-300');
    expect(cta).toContain('data-keep-dark');
    expect(guardedAll.has('cyan-300')).toBe(true);
  });

  it('surfaces the light theme repaints pale also re-ink their keep-dark text', () => {
    // .cmc-topbar is data-keep-dark for its dark-theme gradient, but light
    // mode repaints it cream. The generic keep-dark guard would leave its
    // copy white-on-cream, so the light theme must re-ink the bar's own text
    // classes as well.
    const fcss = read('src/future-learning.css');
    expect(fcss).toMatch(/html\.light \.cmc-topbar \{[^}]*background-image: linear-gradient/);
    expect(fcss).toMatch(/html\.light \.cmc-topbar \.text-white\b[^{]*\{[^}]*color:\s*#0d1b2a/);
  });

  it('no guard hands a dark ink colour back to a dark zone', () => {
    // A guard must restore a *light* accent. Reading the lightness of each
    // hex keeps a future edit from "fixing" a guard by pointing it at ink.
    for (const m of both.matchAll(/(html\.light \[data-keep-dark\][^{]*\.text-[a-z]+-\d+[^{]*)\{\s*color:\s*([^;]+);/g)) {
      const v = m[2].trim();
      const hex = v.match(/^#([0-9a-f]{6})$/i);
      if (!hex) continue; // var(--color-…) aliases are checked by name elsewhere
      const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16));
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      expect(lum, `guard colour ${v} in ${m[1].slice(0, 60)} is too dark for a dark zone`).toBeGreaterThan(120);
    }
  });
});
