import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const read = (...parts: string[]) => readFileSync(join(root, ...parts), 'utf8');

const panel = read('src', 'components', 'PageAssistant.tsx');
const panelCss = read('src', 'components', 'page-assistant.css');
const phase1Css = read('src', 'components', 'phase1-nexus-home.css');
const tickerCss = read('src', 'components', 'universe-activity.css');
const buttonDepth = read('src', 'button-depth.css');
const systemCss = read('public', 'assets', 'css', 'cmc-system.css');

describe('Nova panel follows the site theme (dark + light)', () => {
  it('loads the Nova stylesheet and uses its themed surface classes', () => {
    expect(panel).toContain("import './page-assistant.css';");
    expect(panel).toContain('cmc-nova-panel');
    expect(panel).toContain('cmc-nova-orb');
    expect(panel).toContain('cmc-nova-msg-user');
    expect(panel).toContain('cmc-nova-msg-ai');
    expect(panel).toContain('cmc-nova-input');
  });

  it('has a real light surface under html.light, not the old fixed dark', () => {
    expect(panelCss).toContain('html.light .cmc-nova-panel');
    expect(panelCss).toContain('--nova-surface: #ffffff');
    expect(panel).not.toContain('bg-slate-950');
  });

  it('carries the Pro purple on the orb and panel buttons in both themes', () => {
    expect(panelCss).toContain('#8b5cf6');
    expect(panelCss).toContain('.cmc-nova-orb');
    expect(panelCss).toContain('.cmc-nova-send');
    expect(panelCss).toContain('.cmc-nova-chip');
    // the old cyan orb/panel gradients are gone from the component
    expect(panel).not.toContain('#67e8f9');
    expect(panel).not.toContain('from-cyan-300');
  });
});

describe('front-page hero buttons carry the same purple (colour only)', () => {
  it('phase-1 primary button is purple-on-white now', () => {
    const start = phase1Css.indexOf('.cmc-phase1-primary {');
    const rule = phase1Css.slice(start, phase1Css.indexOf('}', start));
    expect(rule).toContain('linear-gradient(105deg,#c4b5fd,#a78bfa 45%,#8b5cf6)');
    expect(rule).toContain('color: #ffffff');
    expect(rule).not.toContain('#38bdf8');
  });

  it('ticker controls are purple too', () => {
    expect(tickerCss).toContain('.cmc-universe-feed button');
    expect(tickerCss).toContain('#8b5cf6');
  });
});

describe('site-wide purple skin (all buttons, headers, cards)', () => {
  it('filled buttons take the purple gradient via the shared skin', () => {
    expect(buttonDepth).toContain('[class*="bg-gradient-to-"]');
    expect(buttonDepth).toContain('[class*="bg-cyan-"]');
    expect(buttonDepth).toContain(
      'background-image: linear-gradient(135deg, #a78bfa, #8b5cf6 55%, #7c3aed) !important;',
    );
    // the depth skin keeps exactly its two shadow rules (buttonDepth.test pins it)
    expect(buttonDepth.match(/box-shadow:/g)).toHaveLength(2);
  });

  it('ghost buttons get only a tint underlay, and gradient headings go purple', () => {
    expect(buttonDepth).toContain('background-color: rgba(139, 92, 246, 0.14);');
    expect(buttonDepth).toContain('[class*="bg-clip-text"]');
  });

  it('the design tokens themselves are violet-first now', () => {
    expect(systemCss).toContain('--iri-a: #C4B5FD;');
    expect(systemCss).toContain('--iri-b: #A78BFA;');
  });
});
