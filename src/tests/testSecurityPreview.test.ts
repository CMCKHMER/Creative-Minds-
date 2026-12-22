import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const shared = readFileSync(resolve(root, 'public/assets/js/cmc-shared.js'), 'utf8');
const serviceWorker = readFileSync(resolve(root, 'public/sw.js'), 'utf8');
const privateTest = readFileSync(resolve(root, 'public/biweek-planner/private-test.js'), 'utf8');

function htmlFilesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFilesUnder(path);
    return entry.isFile() && entry.name.endsWith('.html') ? [path] : [];
  });
}

const biweekHtml = htmlFilesUnder(resolve(root, 'public/biweek-planner'));
const privateHtml = biweekHtml.filter((file) => file.includes(`${join('tests', 'private')}`));

describe('Test Security notice in teacher preview', () => {
  it('detects teacher preview without arming proctoring', () => {
    expect(shared).toContain('function teacherPreviewDetected()');
    expect(shared).toContain('/Teacher preview/i');
    expect(shared).toContain('window.CMC_VERIFIED_TEACHER === true && !window.CMC_INVITE_OK');
    expect(shared).toContain('showNotice(null, { preview: true })');
    expect(shared).toContain('showPreviewNotice: function () { showNotice(null, { preview: true }); }');
    expect(shared).toContain('Teacher preview — this is the exact notice students see');
    expect(shared).toContain("id = 'cmc-sec-preview-chip'");
    // The preview branch runs before the student release/arm branches, so
    // closing a preview can never enter fullscreen or start strikes.
    const previewBranch = shared.indexOf('if (noticePreview) {');
    const releaseBranch = shared.indexOf('} else if (pendingRelease) {');
    expect(previewBranch).toBeGreaterThan(-1);
    expect(releaseBranch).toBeGreaterThan(previewBranch);
  });

  it('has a banner anchor on every private test page', () => {
    expect(privateTest).toContain('Teacher preview — authorized assignment content');
    expect(privateHtml.length).toBeGreaterThan(0);
    for (const file of privateHtml) {
      const html = readFileSync(file, 'utf8');
      const hasInlineBanner = html.includes('Teacher preview');
      const usesShellEngine = html.includes('private-test.js');
      expect(hasInlineBanner || usesShellEngine, file).toBe(true);
    }
  });

  it('ships the updated shared script instead of a stale cache copy', () => {
    expect(serviceWorker).toContain("const CACHE_VERSION = 'cmc-v155'");
    const withShared = biweekHtml.filter((file) =>
      readFileSync(file, 'utf8').includes('cmc-shared.js'),
    );
    expect(withShared.length).toBeGreaterThan(0);
    for (const file of withShared) {
      const html = readFileSync(file, 'utf8');
      expect(html, file).not.toContain('cmc-shared.js?v=2');
      expect(html, file).toContain('cmc-shared.js?v=3');
    }
  });
});
