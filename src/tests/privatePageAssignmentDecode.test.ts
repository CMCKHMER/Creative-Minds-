import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Regression guard for the private-test student runtime decode bug.
 *
 * The generated private pages fetched the assignment with
 * `fsFields(res.body.fields)`, but `fsFields` expected the whole document
 * body (`res.body`, which carries `.fields`). The double-unwrap returned {}
 * for every field, so `assignment.testId` decoded empty and every student
 * hit the "Wrong test … (none)" gate even with a correct link + enrolment.
 *
 * Regeneration needs the owner-only seal key, so the generated pages are
 * patched in place and the template (`scripts/make_private_test.mjs`) is
 * fixed to match — this test keeps the two in sync.
 */

const BROKEN_CALL = 'fsFields(res.body.fields)';
const OLD_DEF = 'function fsFields(v){ return v&&v.fields?v.fields:{} }';
const HARDENED_DEF_MARKER = 'if(v.fields) return v.fields; return v;';

const template = readFileSync('scripts/make_private_test.mjs', 'utf8');
const privatePages = readdirSync('public/biweek-planner/tests/private')
  .filter((name) => name.endsWith('.html'))
  .sort();

describe('private page assignment decode (fsFields regression)', () => {
  it('template calls fsFields with the document body, not its fields map', () => {
    expect(template).not.toContain(BROKEN_CALL);
    expect(template).toContain('fsFields(res.body)');
  });

  it('template fsFields accepts a body or a bare fields map', () => {
    expect(template).not.toContain(OLD_DEF);
    expect(template).toContain(HARDENED_DEF_MARKER);
  });

  it('no generated private page contains the broken double-unwrap call', () => {
    expect(privatePages.length).toBeGreaterThan(0);
    const offenders = privatePages.filter((name) =>
      readFileSync(`public/biweek-planner/tests/private/${name}`, 'utf8').includes(BROKEN_CALL),
    );
    expect(offenders).toEqual([]);
  });

  it('every generated page that defines fsFields uses the hardened definition', () => {
    for (const name of privatePages) {
      const html = readFileSync(`public/biweek-planner/tests/private/${name}`, 'utf8');
      if (html.includes('function fsFields')) {
        expect(html, name).not.toContain(OLD_DEF);
        expect(html, name).toContain(HARDENED_DEF_MARKER);
      }
    }
  });
});
