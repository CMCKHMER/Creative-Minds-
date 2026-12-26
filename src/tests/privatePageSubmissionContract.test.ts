import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Regression guard for the legacy private-page submission payload.
 *
 * `legacySubmissionCreateDataOk` in firestore.rules requires the submitted
 * document to carry a non-empty `teacherUid` equal to the assignment's.
 * The static pages used to omit it entirely, so every student submit was
 * refused (403) and never reached the teacher's Live feed. The pages must
 * decode `teacherUid` from the assignment and stamp it on the payload.
 * The matching emulator contract lives in
 * scripts/rules-tests/legacy-submissions.test.mjs.
 */

const DECODE_MARKER = 'teacherUid:dec(f.teacherUid)';
const PAYLOAD_MARKER = 'teacherUid:{stringValue:assignment.teacherUid}';

const template = readFileSync('scripts/make_private_test.mjs', 'utf8');
const privatePages = readdirSync('public/biweek-planner/tests/private')
  .filter((name) => name.endsWith('.html'))
  .sort();

function legacyRuntimePages(): Array<{ name: string; html: string }> {
  return privatePages
    .map((name) => ({ name, html: readFileSync(`public/biweek-planner/tests/private/${name}`, 'utf8') }))
    .filter(({ html }) => html.includes('function fsFields'));
}

describe('legacy private page submission contract', () => {
  it('template decodes teacherUid and stamps it on the submission', () => {
    expect(template).toContain(DECODE_MARKER);
    expect(template).toContain(PAYLOAD_MARKER);
  });

  it('every legacy private page decodes + stamps teacherUid', () => {
    const pages = legacyRuntimePages();
    expect(pages.length).toBeGreaterThan(0);
    for (const { name, html } of pages) {
      expect(html, name).toContain(DECODE_MARKER);
      expect(html, name).toContain(PAYLOAD_MARKER);
    }
  });
});
