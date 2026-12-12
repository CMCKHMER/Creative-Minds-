import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(path, 'utf8');

describe('performance-sensitive startup loading', () => {
  it('defers non-module home scripts while preserving their dependency order before the app module', () => {
    const html = read('index.html');
    const interaction = '<script defer src="./assets/js/cmc-universe-interactions.js"></script>';
    const dialogue = '<script defer src="./assets/js/cmc-core-dialogue.js"></script>';
    const galaxy = '<script defer src="./assets/js/cmc-galaxy-worlds.js" data-cmc-catalog-only></script>';
    const app = '<script type="module" src="/src/main.tsx"></script>';
    const positions = [interaction, dialogue, galaxy, app].map((tag) => html.indexOf(tag));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it('requests only the font families used by the shared home design plus the lazy Brick Forge game', () => {
    const html = read('index.html');
    const googleFonts = html.match(/https:\/\/fonts\.googleapis\.com\/css2\?[^"\s]+/)?.[0] ?? '';
    expect(googleFonts).toContain('Plus+Jakarta+Sans');
    expect(googleFonts).toContain('Syne');
    expect(googleFonts).toContain('Chakra+Petch');
    expect(googleFonts).not.toContain('JetBrains+Mono');
    expect(googleFonts).not.toContain('Orbitron');
    expect(googleFonts).not.toContain('Space+Grotesk');
    expect(googleFonts).not.toContain('family=Inter');
    expect(googleFonts.match(/family=/g)).toHaveLength(3);
  });

  it('keeps the command palette and teacher-tools route out of the eager app module', () => {
    const app = read('src/App.tsx');
    expect(app).toMatch(/lazy\(\(\) => retryImport\(\(\) => import\('\.\/components\/CommandPalette'\)\)/);
    expect(app).toMatch(/lazy\(\(\) => retryImport\(\(\) => import\('\.\/components\/TeacherTools'\)\)/);
    expect(app).not.toMatch(/import\s+\{\s*CommandPalette\s*\}\s+from\s+['"]\.\/components\/CommandPalette['"]/);
    expect(app).not.toMatch(/import\s+\{\s*TeacherToolsPage\s*\}\s+from\s+['"]\.\/components\/TeacherTools['"]/);
  });

  it('keeps the full recommendation graph and workbook activities out of initial memory startup', () => {
    const app = read('src/App.tsx');
    const memory = read('src/lib/coreMemory.ts');
    const memoryCatalog = read('src/lib/coreMemoryCatalog.ts');
    expect(app).toContain("import('./lib/coreUniverseCatalog')");
    expect(app).toContain("import('./lib/coreDecision')");
    expect(memory).toContain("await import('./coreUniverseCatalog')");
    expect(memory).not.toMatch(/from ['"]\.\/coreUniverseCatalog['"]/);
    expect(memoryCatalog).not.toMatch(/readerWorkbooks|universeGraph/);
    expect(read('src/lib/coreUniverseCatalog.ts')).toContain("from './universeGraph'");
    const directory = read('src/components/SectionDirectory.tsx');
    expect(directory).toContain("import('../lib/coreDecisionVoice')");
    expect(directory).not.toMatch(/from ['"]\.\.\/lib\/coreDecisionVoice['"]/);
    const vite = read('vite.config.ts');
    for (const featureOnlyPackage of ['pdfjs-dist', 'canvas-confetti', 're2js', 'idb']) {
      expect(vite).toContain(featureOnlyPackage);
    }
  });
});
