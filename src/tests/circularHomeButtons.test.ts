import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('circular pictured controls', () => {
  it('keeps the Studio card link while making its call to action circular', () => {
    const studio = readFileSync('src/components/TeacherTools.tsx', 'utf8');
    const css = readFileSync('src/holographic-theme.css', 'utf8');
    expect(studio).toContain('href="./studio/"');
    expect(studio).toContain('cmc-studio-open');
    expect(css).toMatch(/\.cmc-app \.cmc-studio-open\s*\{[^}]*width: 96px; height: 96px;[^}]*border-radius: 50%/s);
    expect(css).toContain('border-radius: 50% !important');
    expect(css).toContain(".cmc-app[data-route='home'] :is(.cmc-intelligence-node, .cmc-intelligence-module)");
    expect(css).toContain('prefers-reduced-motion: reduce');
  });
});
