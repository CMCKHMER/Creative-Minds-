import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(process.cwd());
const planner = readFileSync(join(root, 'public/biweek-planner/index.html'), 'utf8');
const testGlass = readFileSync(join(root, 'public/assets/css/cmc-utilities.css'), 'utf8');
const assignment = readFileSync(join(root, 'src/utils/assignmentDocument.ts'), 'utf8');

const htmlFiles = (directory: string): string[] => readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
  const path = join(directory, entry.name);
  return entry.isDirectory() ? htmlFiles(path) : entry.name.endsWith('.html') ? [path] : [];
});

describe('biweekly planner readability theme', () => {
  it('uses a readable, restrained glass tint on the dark and light planner themes', () => {
    expect(planner).toContain('--g-pane: rgba(8, 16, 29, .84)');
    expect(planner).toContain('--g-pane: rgba(229, 236, 243, .88)');
    expect(planner).toContain('background-color: rgba(18, 30, 47, .78)');
    expect(planner).toContain('blur(10px) saturate(112%)');
    expect(planner).toContain('@media (prefers-reduced-transparency: reduce)');
  });

  it('loads the shared readable glass layer on all test and private-assignment pages', () => {
    const pages = htmlFiles(join(root, 'public/biweek-planner/tests'));
    // One authoring template + one teacher-preview practice page + 60 private
    // twins (every planner drill is now a private assignment page).
    expect(pages.length).toBe(62);
    for (const page of pages) {
      const source = readFileSync(page, 'utf8');
      expect(source, page).toContain('cmc-utilities.css');
    }
    expect(testGlass).toContain('body:has(#test-form) #test-form');
    expect(testGlass).toContain('body:has(#test-form) .question-card');
    expect(testGlass).toContain('html[data-theme="light"] body:has(#test-form) #test-form');
  });

  it('adds screen glass to exported student/teacher assignments but preserves clean print sheets', () => {
    expect(assignment).toContain('.sheet { width: min(100%, 800px)');
    expect(assignment).toContain('background: rgba(250, 253, 255, .82)');
    expect(assignment).toContain('.assignment-section, .key-section { margin-top: 18px;');
    expect(assignment).toContain('@media print');
    expect(assignment).toContain('background: transparent; box-shadow: none; -webkit-backdrop-filter: none; backdrop-filter: none;');
  });
});
