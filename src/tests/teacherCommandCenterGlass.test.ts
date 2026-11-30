import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../holographic-theme.css'), 'utf8');
const component = readFileSync(resolve(__dirname, '../components/TeacherCommandCenter.tsx'), 'utf8');

describe('Teacher Command Center smoke-glass depth', () => {
  it('gives command panels and links a translucent, rounded glass face', () => {
    expect(css).toContain('.tcc-rail--actions { transform: perspective(1300px) rotateY(1.7deg)');
    expect(css).toContain('.tcc-rail--daily { transform: perspective(1300px) rotateY(-1.7deg)');
    expect(css).toContain('.tcc-module::before');
    expect(css).toContain('backdrop-filter: blur(18px) saturate(145%);');
    expect(css).toContain('backdrop-filter: blur(16px) saturate(155%);');
    expect(css).toContain('html:not(.light) .tcc-rail');
    expect(css).toContain('rgba(2,7,17,.78)');
    expect(css).toContain('html.light .tcc-rail');
    expect(css).toContain('rgba(255,255,255,.72), rgba(232,242,249,.5)');
    expect(css).toContain('html.light .tcc-action:hover');
    expect(css).toContain('transform: perspective(900px) rotateX(var(--tcc-tilt-x, 0deg)) rotateY(var(--tcc-tilt-y, 0deg));');
  });

  it('adds mouse-driven 3D swivel to orbit modules and command feed cards', () => {
    expect(component).toContain('function setCardTilt(');
    expect(component).toContain('className="tcc-module"');
    expect(component).toContain('className="tcc-daily-item"');
    expect(component.match(/onPointerMove=\{\(event\) => setCardTilt\(event\)\}/g)).toHaveLength(3);
    expect(component.match(/onPointerLeave=\{\(event\) => setCardTilt\(event, true\)\}/g)).toHaveLength(3);
  });
});
