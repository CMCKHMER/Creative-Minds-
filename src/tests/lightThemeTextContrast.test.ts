import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../index.css'), 'utf8');

const paleUtilities = [
  'text-slate-50',
  'text-cyan-50', 'text-cyan-100/70', 'text-cyan-200/75', 'text-cyan-300/70',
  'text-teal-100', 'text-teal-200/80', 'text-sky-100', 'text-sky-200',
  'text-violet-200/75', 'text-indigo-100', 'text-purple-100', 'text-pink-100',
  'text-emerald-50', 'text-emerald-100/80', 'text-green-200', 'text-lime-100',
  'text-amber-50', 'text-amber-100/75', 'text-amber-200/70', 'text-amber-400',
  'text-orange-100', 'text-orange-300/70', 'text-orange-400', 'text-rose-50',
  'text-rose-100', 'text-rose-300/85', 'text-red-100', 'text-red-300/70',
  'text-red-400', 'text-stone-100', 'text-fuchsia-200/90', 'text-fuchsia-300/60',
];

const ruleFor = (token: string) => `html.light [class~="${token}"]:not([data-keep-dark]):not([data-keep-dark] *)`;

describe('light theme text contrast', () => {
  it('re-inks pale text utility tokens used on light surfaces', () => {
    const missing = paleUtilities.filter((token) => {
      const selector = ruleFor(token);
      const start = css.indexOf(selector);
      const end = css.indexOf('}', start);
      return start < 0 || end < 0 || !/color:\s*#[0-9a-f]{6}/i.test(css.slice(start, end));
    });
    expect(missing, `missing dark-ink light-theme mappings: ${missing.join(', ')}`).toEqual([]);
  });

  it('excludes the mapped utility descendants of explicitly dark artwork zones', () => {
    for (const token of paleUtilities) expect(css).toContain(ruleFor(token));
  });
});
