import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const spherePage = readFileSync('public/hologram-navigation.html', 'utf8');

describe('sphere zoom controls', () => {
  it('offers explicit, accessible zoom in and zoom out buttons', () => {
    expect(spherePage).toContain('aria-label="Sphere zoom controls"');
    expect(spherePage).toContain('id="zoomInBtn"');
    expect(spherePage).toContain('aria-label="Zoom in"');
    expect(spherePage).toContain('id="zoomOutBtn"');
    expect(spherePage).toContain('aria-label="Zoom out"');
    expect(spherePage).toContain("$('zoomInBtn').addEventListener('click'");
    expect(spherePage).toContain("$('zoomOutBtn').addEventListener('click'");
  });

  it('does not let mouse-wheel movement zoom the sphere accidentally', () => {
    const wheelHandler = spherePage.match(/canvas\.addEventListener\('wheel',[\s\S]*?\{ passive: false \}\);/);
    expect(wheelHandler?.[0]).toContain('e.preventDefault()');
    expect(wheelHandler?.[0]).not.toContain('distTarget');
    expect(wheelHandler?.[0]).toContain("classList.contains('embedded')");
    expect(wheelHandler?.[0]).toContain("type: 'cmc-holo-wheel'");
    expect(wheelHandler?.[0]).toContain('deltaY: e.deltaY');
  });
});
