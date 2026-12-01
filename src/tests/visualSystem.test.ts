import { readFileSync } from 'node:fs';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(path, 'utf8');
const tokens = postcss.parse(read('public/assets/css/cmc-system.css'));
const dark = tokens.nodes.find((node) => node.type === 'rule' && node.selector === ':root');
const value = (prop: string) => dark?.type === 'rule'
  ? dark.nodes.find((node) => node.type === 'decl' && node.prop === prop)
  : undefined;
const get = (prop: string) => {
  const decl = value(prop);
  return decl?.type === 'decl' ? decl.value : '';
};

const luma = (hex: string) => hex.slice(1).match(/../g)!
  .map((part) => Number.parseInt(part, 16) / 255)
  .map((channel) => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4)
  .reduce((total, channel, i) => total + channel * [.2126, .7152, .0722][i], 0);
const contrast = (a: string, b: string) =>
  (Math.max(luma(a), luma(b)) + .05) / (Math.min(luma(a), luma(b)) + .05);

const appSheets = ['index', 'glass', 'iridescent', 'motion', 'future-learning', 'gold', 'holographic-theme',
  'components/command-center', 'components/reader-workbook'];

describe('shared CMC materials', () => {
  it('loads the same tokens in React, the sphere iframe, and standalone worksheets', () => {
    expect(read('index.html')).toContain('%BASE_URL%assets/css/cmc-system.css');
    expect(read('public/hologram-navigation.html')).toContain('./assets/css/cmc-system.css');
    expect(read('public/assets/css/cmc-iridescent.css')).toContain('@import url("./cmc-system.css")');
    expect(get('--cmc-radius')).toBe('24px');
    expect(get('--cmc-pill')).toBe('999px');
    expect(get('--cmc-circle')).toBe('50%');
    expect(['a', 'b', 'c', 'd'].map((slot) => get(`--iri-${slot}`)))
      .toEqual(['#00E5FF', '#3AA8FF', '#8C5EFF', '#12F7D6']);
    for (const file of appSheets) {
      expect(read(`src/${file}.css`), file).not.toMatch(/^\s*--iri-[abcd]:/m);
    }
  });

  it('keeps primary button ink above WCAG AA at both ends of the gradient', () => {
    for (const stop of ['--iri-a', '--iri-b']) {
      expect(contrast(get('--cmc-primary-ink'), get(stop))).toBeGreaterThanOrEqual(4.5);
      expect(contrast('#FFFFFF', get(stop))).toBeLessThan(4.5);
    }
  });

  it('confines backdrop sampling to the standalone worksheet card allowlist', () => {
    for (const file of appSheets) {
      postcss.parse(read(`src/${file}.css`)).walkDecls(/^(?:-webkit-)?backdrop-filter$/, (decl) => {
        expect(decl.value, `${file}: ${decl.toString()}`).toBe('none');
      });
    }
    const sampled: string[] = [];
    postcss.parse(read('public/assets/css/cmc-iridescent.css'))
      .walkDecls(/^(?:-webkit-)?backdrop-filter$/, (decl) => {
        if (decl.value === 'none') return;
        expect(decl.value).toBe('var(--cmc-card-blur)');
        if (decl.parent?.type === 'rule') sampled.push(decl.parent.selector);
      });
    expect(get('--cmc-card-blur')).toBe('blur(18px)');
    expect([...new Set(sampled)]).toEqual([
      'body :is(.container, .passage-card, .hw-card, .quiz-card, .question-card, .section-card)',
    ]);
  });
});
