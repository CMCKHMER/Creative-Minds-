import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const futureLearningCss = readFileSync('src/future-learning.css', 'utf8');

describe('light-mode quick-launch cards', () => {
  it('uses high-contrast indigo text on a frosted marble-glass surface', () => {
    expect(futureLearningCss).toContain('--iri-face: linear-gradient(155deg, rgba(255, 255, 255, 0.94)');
    expect(futureLearningCss).toContain('html.light .cmc-quick .text-white { color: #1e1b4b; }');
    expect(futureLearningCss).toContain('html.light .cmc-quick .text-slate-400,');
    expect(futureLearningCss).toContain('repeating-linear-gradient(128deg');
  });

  it('gives every card an indigo hover and keyboard-focus glow', () => {
    expect(futureLearningCss).toContain('--iri-edge: linear-gradient(135deg, rgba(99, 102, 241, 0.92)');
    expect(futureLearningCss).toContain('html.light .cmc-quick:hover,\nhtml.light .cmc-quick:focus-visible');
    expect(futureLearningCss).toContain('0 18px 42px -22px rgba(79, 70, 229, 0.42)');
  });

  it('keeps the neighboring carousel cards readable in light mode', () => {
    expect(futureLearningCss).toContain("html.light .cmc-quick-rack-card[data-position='previous'],\nhtml.light .cmc-quick-rack-card[data-position='next'] {\n  opacity: 0.9;");
    expect(futureLearningCss).toContain('opacity: 0.1;\n  filter: blur(1px) saturate(0.72);');
  });
});
