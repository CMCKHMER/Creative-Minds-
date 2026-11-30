import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const spherePage = readFileSync('public/hologram-navigation.html', 'utf8');

/** The CSS *declarations* that apply to one selector (comments stripped). */
function rulesFor(selector: string): string {
  const out: string[] = [];
  for (const match of spherePage.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectorLine = match[1].split('\n').pop()?.replace(/\/\*.*?\*\//g, '') ?? '';
    if (!selectorLine.includes(selector)) continue;
    out.push(match[2].replace(/\/\*[\s\S]*?\*\//g, ''));
  }
  return out.join('\n');
}

/**
 * The sphere is a full-viewport `<canvas>` with animated content. Any element
 * drawn on top of it that also fades, slides or scales must not use
 * `backdrop-filter`: the browser then has to snapshot that live canvas into a
 * composited layer, and on some GPUs the snapshot paints as an opaque black
 * block over the sphere. This was reported on both desktop and mobile, with the
 * block landing under the node labels.
 *
 * Static chrome (topbar, legend, panel, zoom, reset) may keep the effect — it
 * never moves, so there is no layer churn to get wrong.
 */
describe('sphere readability over the live canvas', () => {
  it('keeps backdrop-filter off every label that sits on the sphere', () => {
    for (const selector of ['.node-label .nl-name', '.sat-label']) {
      expect(rulesFor(selector), selector).not.toContain('backdrop-filter');
    }
  });

  it('keeps backdrop-filter off the elements that animate over the sphere', () => {
    // The toast fades and slides; the breadcrumb chips fade and shift.
    expect(rulesFor('.toast'), '.toast').not.toContain('backdrop-filter:blur');
    expect(rulesFor('.crumb'), '.crumb').not.toContain('backdrop-filter');
  });

  it('gives the node label an opaque enough plate to read without a filter', () => {
    // .88 alpha over the dark scene: the label stays legible without sampling it.
    expect(spherePage).toContain('background:rgba(4,12,28,.88)');
  });

  it('still lets the static chrome use glass', () => {
    expect(rulesFor('.glass')).toContain('backdrop-filter:blur(18px)');
  });

  it('removes the boot layer from the document instead of leaving it faded', () => {
    // A transparent full-screen layer over the canvas is the same hazard.
    expect(spherePage).toContain("bootEl.classList.contains('out')");
    expect(spherePage).toContain('bootEl.parentNode.removeChild(bootEl)');
    expect(spherePage).not.toContain("setTimeout(function () { bootEl.style.display = 'none'; }, 1100)");
  });
});
