import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const heroSource = readFileSync('src/components/Hero.tsx', 'utf8');
const appSource = readFileSync('src/App.tsx', 'utf8');

describe('home-page remodeling cleanup', () => {
  it('does not render the Quick Launch cards or carousel', () => {
    expect(heroSource).not.toContain('cmc-quickstrip');
    expect(heroSource).not.toContain('Quick launch');
    expect(heroSource).not.toContain('interface HeroShortcut');
  });

  it('does not mount the pointer-following neuron/star field', () => {
    expect(appSource).not.toContain("import { NeuronField }");
    expect(appSource).not.toContain('<NeuronField />');
  });
});
