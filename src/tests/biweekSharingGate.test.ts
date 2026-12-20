// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

const gateSource = readFileSync('public/biweek-planner/teacher-gate.js', 'utf8');
const plannerSource = readFileSync('public/biweek-planner/index.html', 'utf8');

function fakeJwt(payload: Record<string, unknown>): string {
  const b64 = (value: Record<string, unknown>) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${b64({ alg: 'none' })}.${b64({ exp: Math.floor(Date.now() / 1000) + 3600, ...payload })}.sig`;
}

function runGate(store: Record<string, string>, invite = false) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><main>Planner</main></body></html>', {
    url: 'https://example.test/biweek-planner/index.html',
    runScripts: 'outside-only',
  });
  Object.entries(store).forEach(([key, value]) => dom.window.localStorage.setItem(key, value));
  const browserWindow = dom.window as unknown as Record<string, unknown>;
  if (invite) browserWindow.CMC_INVITE_OK = true;
  dom.window.eval(gateSource);
  const result = {
    verified: Boolean(browserWindow.CMC_VERIFIED_TEACHER),
    allowed: Boolean(browserWindow.CMC_TEACHER_GATE_OK),
    locked: dom.window.document.documentElement.classList.contains('cmc-teacher-gate-locked'),
  };
  dom.window.close();
  return result;
}

const verifiedTeacherStore: Record<string, string> = {
  'cmc-student-token': fakeJwt({ email_verified: true }),
  'cmc-student-uid': 'teacher-1',
  'cmc-student-email': 'teacher@aii.edu.kh',
  'cmc-student-role': 'teacher',
  'cmc-student-verified': '1',
  'cmc-teacher-verified': '1',
};

describe('Bi-Weekly planner verified-teacher sharing gate', () => {
  it('allows an explicitly verified teacher', () => {
    expect(runGate(verifiedTeacherStore)).toEqual({ verified: true, allowed: true, locked: false });
  });

  it.each([
    { name: 'pending teacher', flag: '0' },
    { name: 'legacy session without a verification grant', flag: null },
  ])('locks a $name instead of treating the role as verification', ({ flag }) => {
    const store = { ...verifiedTeacherStore };
    if (flag === null) delete store['cmc-teacher-verified'];
    else store['cmc-teacher-verified'] = flag;
    expect(runGate(store)).toEqual({ verified: false, allowed: false, locked: true });
  });

  it('does not trust a hard-coded owner UID without the verified grant', () => {
    const ownerUid = '5iLvnjzmV8QY7WFZhyTq6PIgcI63';
    expect(runGate({ ...verifiedTeacherStore, 'cmc-student-uid': ownerUid, 'cmc-teacher-verified': '0' })).toEqual({ verified: false, allowed: false, locked: true });
    expect(runGate({ ...verifiedTeacherStore, 'cmc-student-uid': ownerUid, 'cmc-teacher-verified': '1' })).toEqual({ verified: true, allowed: true, locked: false });
  });

  it('rejects expired tokens, missing identities, and token/session UID mismatches', () => {
    expect(runGate({ ...verifiedTeacherStore, 'cmc-student-token': fakeJwt({ email_verified: true, exp: 1 }) })).toEqual({ verified: false, allowed: false, locked: true });
    expect(runGate({ ...verifiedTeacherStore, 'cmc-student-uid': '' })).toEqual({ verified: false, allowed: false, locked: true });
    expect(runGate({ ...verifiedTeacherStore, 'cmc-student-token': fakeJwt({ email_verified: true, user_id: 'another-user' }) })).toEqual({ verified: false, allowed: false, locked: true });
  });

  it('does not give an invited student the teacher sharing gate', () => {
    const result = runGate({
      'cmc-student-token': fakeJwt({ email_verified: true }),
      'cmc-student-uid': 'student-1',
      'cmc-student-email': 'student@example.com',
      'cmc-student-role': 'student',
      'cmc-student-verified': '1',
      'cmc-teacher-verified': '0',
    }, true);
    expect(result).toEqual({ verified: false, allowed: true, locked: false });
  });

  it('rechecks an unlocked page when verification changes in another tab', () => {
    const values = new Map(Object.entries(verifiedTeacherStore));
    const listeners: Record<string, (event?: { key?: string }) => void> = {};
    let reloads = 0;
    const localStorage = { getItem: (key: string) => values.get(key) ?? null };
    const window = {
      location: { pathname: '/biweek-planner/index.html', reload: () => { reloads += 1; } },
      localStorage,
      addEventListener: (name: string, listener: (event?: { key?: string }) => void) => { listeners[name] = listener; },
    };
    const document = {
      currentScript: null,
      getElementsByTagName: () => [],
      addEventListener: () => {},
    };
    runInNewContext(gateSource, {
      window,
      document,
      localStorage,
      atob: (value: string) => Buffer.from(value, 'base64').toString('binary'),
      decodeURIComponent,
      URL,
      console,
    });
    values.set('cmc-teacher-verified', '0');
    listeners.storage?.({ key: 'cmc-teacher-verified' });
    expect(reloads).toBe(1);
  });

  it('only builds a planner student URL after verification and code registration', () => {
    const match = plannerSource.match(/function inviteUrl\(file\)\{[^}]+\}/);
    expect(match).toBeTruthy();
    const makeUrl = (verified: boolean, codeStatus: string) => runInNewContext(`(${match![0]})('diagnostic.html')`, {
      window: { CMC_VERIFIED_TEACHER: verified, location: { origin: 'https://example.test' } },
      codeStatus,
      isPrivateFile: () => false,
      getBasePath: () => '/biweek-planner/',
      getCode: () => 'TEACHER-1234',
    });
    expect(makeUrl(false, 'ok')).toBe('');
    expect(makeUrl(true, 'checking')).toBe('');
    expect(makeUrl(true, 'ok')).toBe('https://example.test/biweek-planner/tests/diagnostic.html?invite=TEACHER-1234');
  });
});
