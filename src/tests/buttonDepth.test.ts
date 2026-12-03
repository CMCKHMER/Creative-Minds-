import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/button-depth.css', 'utf8');
describe('shared button depth', () => {
  it('supports dark and light themes without affecting disabled controls', () => {
    expect(css).toContain(':where(html.light)');
    expect(css).toContain(':not(:disabled)');
    expect(css).toContain(":not([aria-disabled='true'])");
    expect(css).toContain('data-button-depth');
    expect(css.match(/box-shadow:/g)).toHaveLength(2);
    expect(css).not.toMatch(/(?:^|[;{])\s*(?:transform|translate|animation|transition)\s*:/m);
  });
  it('loads the shared treatment in the application', () => {
    expect(readFileSync('src/main.tsx', 'utf8')).toContain('import "./button-depth.css"');
  });
});
