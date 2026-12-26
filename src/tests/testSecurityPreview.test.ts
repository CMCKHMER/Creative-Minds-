import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { integrityFlagSummary } from '../lib/testDb';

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
    expect(serviceWorker).toContain("const CACHE_VERSION = 'cmc-v168'");
    const withShared = biweekHtml.filter((file) =>
      readFileSync(file, 'utf8').includes('cmc-shared.js'),
    );
    expect(withShared.length).toBeGreaterThan(0);
    for (const file of withShared) {
      const html = readFileSync(file, 'utf8');
      expect(html, file).not.toContain('cmc-shared.js?v=3');
      expect(html, file).toContain('cmc-shared.js?v=4');
    }
  });

  it('detects more screenshot shortcuts (keyup PrintScreen, Cmd+Shift+6, beforeprint)', () => {
    expect(shared).toContain("window.addEventListener('keyup', function (e) {");
    expect(shared).toContain("window.addEventListener('beforeprint', function () {");
    expect(shared).toContain("k === '5' || k === '6'");
    expect(shared).toContain("strike('screenshot')");
  });

  it('merges Test Security counters into the submission, strict-shell aware', () => {
    expect(shared).toContain('function withSecurityIntegrity(input, init, url, method) {');
    expect(shared).toContain('integrity.securityStrikes = mergeInt');
    expect(shared).toContain("url.indexOf('/documents/test_submissions')");
    expect(shared).toContain("url.indexOf('/documents/invite_attempts')");
    // Week-5 shell tests run under a rules hasOnly([fsExits, blurs]) contract:
    // extra integrity keys there would make Firestore reject the submission.
    expect(shared).toContain("if (strictShell && key !== 'fsExits' && key !== 'blurs') return;");
    expect(shared).toContain('var strictShell = !!window.CMC_PRIVATE_SHELL;');
    expect(shared).toContain('Math.max(existing, value || 0)');
  });

  it('summarizes integrity flags for teachers (strikes preferred, legacy sums preserved)', () => {
    expect(integrityFlagSummary({ screenshots: 2, securityStrikes: 3, blurs: 1 }))
      .toEqual({ total: 3, label: '2 screenshot attempts · 1 window switch' });
    expect(integrityFlagSummary({ blurs: 1, fsExits: 2 }))
      .toEqual({ total: 3, label: '1 window switch · 2 fullscreen exits' });
    expect(integrityFlagSummary({ copies: 1, contextMenus: 1 }))
      .toEqual({ total: 2, label: '1 copy/paste attempt · 1 right-click attempt' });
    expect(integrityFlagSummary({})).toEqual({ total: 0, label: 'No violations recorded' });
    expect(integrityFlagSummary(undefined)).toEqual({ total: 0, label: 'No violations recorded' });
    expect(integrityFlagSummary({ screenshots: 'lots', blurs: -1 }))
      .toEqual({ total: 0, label: 'No violations recorded' });
  });

  it('surfaces the flag summary in both teacher panels', () => {
    const biweekPanel = readFileSync(resolve(root, 'src/components/BiWeeklyTestsPanel.tsx'), 'utf8');
    const privatePanel = readFileSync(resolve(root, 'src/components/PrivateAssignmentPanel.tsx'), 'utf8');
    expect(biweekPanel).toContain('integrityFlagSummary(d.integrity)');
    expect(biweekPanel).toContain('title={flags.label}');
    expect(privatePanel).toContain('integrityFlagSummary(submission.integrity)');
    expect(privatePanel).toContain('<th className="px-3 py-2 text-center">Flags</th>');
    expect(privatePanel).toContain("'Integrity flags'");
  });
});
