// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseAuthSearch, sessionSatisfiesAuthRequest } from '../lib/authLinks';
import { parseAuthError } from '../lib/firebaseAuth';

const { JSDOM } = createRequire(import.meta.url)('jsdom');
const root = process.cwd();
const gateSource = readFileSync(resolve(root, 'public/assets/js/cmc-auth-gate.js'), 'utf8');
const inviteSource = readFileSync(resolve(root, 'public/biweek-planner/student-invite.js'), 'utf8');
const appSource = readFileSync(resolve(root, 'src/App.tsx'), 'utf8');

function fakeJwt(payload: Record<string, unknown>): string {
  const b64 = (obj: Record<string, unknown>) =>
    Buffer.from(JSON.stringify(obj)).toString('base64url');
  return `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64(payload)}.sig`;
}

function flushMicrotasks(): Promise<void> {
  return new Promise((resolveDone) => setTimeout(resolveDone, 0));
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('cmc-auth-gate expired-session recovery on shared homework links', () => {
  it('silently refreshes an expired admin or student session and unlocks the worksheet in place', async () => {
    const dom = new JSDOM('<!doctype html><html><head></head><body><main>Unit 16 HW</main></body></html>', {
      url: 'https://cmckhmer.github.io/Creative-Minds-/rfc3/unit16hw.html#hw-a',
      runScripts: 'outside-only',
    });
    const ls = dom.window.localStorage;
    ls.setItem('cmc-student-token', fakeJwt({ email_verified: true }));
    ls.setItem('cmc-student-uid', '5iLvnjzmV8QY7WFZhyTq6PIgcI63');
    ls.setItem('cmc-student-email', 'admin@aii.edu.kh');
    ls.setItem('cmc-student-role', 'teacher');
    ls.setItem('cmc-student-verified', '1');
    ls.setItem('cmc-student-token-expires', String(Date.now() - 120_000));
    ls.setItem('cmc-student-refresh-token', 'refresh-token-1');

    const freshToken = fakeJwt({ email_verified: true });
    let capturedUrl = '';
    let capturedInit: RequestInit | undefined;
    let authChangedCount = 0;
    dom.window.addEventListener('cmc-auth-changed', () => { authChangedCount += 1; });
    dom.window.fetch = (async (url: string, init?: RequestInit) => {
      capturedUrl = url;
      capturedInit = init;
      return {
        ok: true,
        json: async () => ({
          id_token: freshToken,
          refresh_token: 'refresh-token-2',
          expires_in: '3600',
        }),
      };
    }) as unknown as typeof fetch;

    dom.window.eval(gateSource);
    const allowedNow = dom.window.CMC_GATE.guard('account', 'Sign up free to open this worksheet.');
    expect(allowedNow).toBe(false);
    const refreshingOverlay = dom.window.document.getElementById('cmc-account-gate-overlay');
    expect(refreshingOverlay?.getAttribute('data-cmc-gate-refreshing')).toBe('1');

    await flushMicrotasks();

    expect(capturedUrl).toContain('https://securetoken.googleapis.com/v1/token?key=');
    expect((capturedInit?.headers as Record<string, string>)['Content-Type']).toBe(
      'application/x-www-form-urlencoded',
    );
    expect(capturedInit?.body).toBe('grant_type=refresh_token&refresh_token=refresh-token-1');
    expect(ls.getItem('cmc-student-token')).toBe(freshToken);
    expect(ls.getItem('cmc-student-refresh-token')).toBe('refresh-token-2');
    expect(Number(ls.getItem('cmc-student-token-expires'))).toBeGreaterThan(Date.now() + 3_000_000);
    expect(authChangedCount).toBe(1);
    expect(dom.window.CMC_GATE.isSignedIn()).toBe(true);
    expect(dom.window.document.getElementById('cmc-account-gate-overlay')).toBeNull();
    expect(dom.window.document.documentElement.getAttribute('data-cmc-gate')).toBeNull();
    dom.window.close();
  });

  it('shows expired sign-in copy when token refresh fails instead of staying stuck refreshing', async () => {
    const dom = new JSDOM('<!doctype html><html><head></head><body><main>Unit 16 HW</main></body></html>', {
      url: 'https://cmckhmer.github.io/Creative-Minds-/rfc3/unit16hw.html#hw-a',
      runScripts: 'outside-only',
    });
    const ls = dom.window.localStorage;
    ls.setItem('cmc-student-token', fakeJwt({ email_verified: true }));
    ls.setItem('cmc-student-uid', 'student-uid-1');
    ls.setItem('cmc-student-verified', '1');
    ls.setItem('cmc-student-token-expires', String(Date.now() - 60_000));
    ls.setItem('cmc-student-refresh-token', 'revoked-token');
    dom.window.fetch = (async () => ({ ok: false, json: async () => ({}) })) as unknown as typeof fetch;

    dom.window.eval(gateSource);
    expect(dom.window.CMC_GATE.guard('account', 'Sign up free to open this worksheet.')).toBe(false);
    await flushMicrotasks();

    const overlay = dom.window.document.getElementById('cmc-account-gate-overlay');
    expect(overlay).not.toBeNull();
    expect(overlay?.getAttribute('data-cmc-gate-refreshing')).toBeNull();
    expect(overlay?.querySelector('h1')?.textContent).toBe('Your session expired');
    expect(overlay?.querySelector('.gate-primary')?.textContent).toBe('Sign in');
    dom.window.close();
  });

  it('keeps teacher-gated pages locked when an expired student session refreshes', async () => {
    const dom = new JSDOM('<!doctype html><html><head></head><body><main>Teacher deck</main></body></html>', {
      url: 'https://cmckhmer.github.io/Creative-Minds-/teacher-command-center.html',
      runScripts: 'outside-only',
    });
    const ls = dom.window.localStorage;
    ls.setItem('cmc-student-token', fakeJwt({ email_verified: true }));
    ls.setItem('cmc-student-uid', 'student-uid-2');
    ls.setItem('cmc-student-role', 'student');
    ls.setItem('cmc-student-verified', '1');
    ls.setItem('cmc-student-token-expires', String(Date.now() - 60_000));
    ls.setItem('cmc-student-refresh-token', 'student-rt');
    dom.window.fetch = (async () => ({
      ok: true,
      json: async () => ({ id_token: fakeJwt({ email_verified: true }), expires_in: '3600' }),
    })) as unknown as typeof fetch;

    dom.window.eval(gateSource);
    expect(dom.window.CMC_GATE.guard('teacher')).toBe(false);
    await flushMicrotasks();

    const overlay = dom.window.document.getElementById('cmc-account-gate-overlay');
    expect(overlay).not.toBeNull();
    expect(overlay?.querySelector('h1')?.textContent).toBe('Verified teacher access');
    dom.window.close();
  });

  it('unlocks on pageshow when a fresh session exists after returning from sign-in', () => {
    const dom = new JSDOM('<!doctype html><html><head></head><body><main>HW</main></body></html>', {
      url: 'https://cmckhmer.github.io/Creative-Minds-/rfc3/unit16hw.html',
      runScripts: 'outside-only',
    });
    dom.window.eval(gateSource);
    expect(dom.window.CMC_GATE.guard('account')).toBe(false);
    expect(dom.window.document.getElementById('cmc-account-gate-overlay')).not.toBeNull();

    dom.window.localStorage.setItem('cmc-student-token', fakeJwt({ email_verified: true }));
    dom.window.localStorage.setItem('cmc-student-uid', 'student-uid-3');
    dom.window.localStorage.setItem('cmc-student-verified', '1');
    dom.window.localStorage.setItem('cmc-student-token-expires', String(Date.now() + 3_600_000));
    dom.window.dispatchEvent(new dom.window.Event('pageshow'));

    expect(dom.window.document.getElementById('cmc-account-gate-overlay')).toBeNull();
    expect(dom.window.document.documentElement.getAttribute('data-cmc-gate')).toBeNull();
    dom.window.close();
  });

  it('persists cmc-student-token-expires and rotated refresh token in student-invite.js', () => {
    expect(inviteSource).toContain("setLs('cmc-student-token-expires', String(nextExp));");
    expect(inviteSource).toContain("if (d.refresh_token) setLs('cmc-student-refresh-token', d.refresh_token);");
  });
});

describe('deep-link auth anti-loop check (authLinks + App.tsx)', () => {
  it('never redirects back to a gated page while the ID token is expired (even for admin)', () => {
    expect(
      sessionSatisfiesAuthRequest(
        { emailVerified: true, isExpired: true, isAdmin: true, role: 'teacher' },
        { accountType: null },
      ),
    ).toBe(false);
    expect(
      sessionSatisfiesAuthRequest(
        { emailVerified: true, isExpired: false, isAdmin: true, role: 'teacher' },
        { accountType: null },
      ),
    ).toBe(true);
    expect(
      sessionSatisfiesAuthRequest(
        { emailVerified: true, isExpired: false, role: 'student' },
        { accountType: 'teacher' },
      ),
    ).toBe(false);
    expect(
      sessionSatisfiesAuthRequest(
        { emailVerified: true, isExpired: false, role: 'student', isPendingTeacher: true, teacherVerified: false, isAdmin: false },
        { accountType: null },
      ),
    ).toBe(false);
  });

  it('tolerates malformed percent-encoding in ?context=', () => {
    const parsed = parseAuthSearch('?auth=signin&next=%2FCreative-Minds-%2Frfc3%2Funit16hw.html%23hw-a&context=100%25%E0%A4%A');
    expect(parsed.mode).toBe('sign-in');
    expect(parsed.returnUrl).toBe('/Creative-Minds-/rfc3/unit16hw.html#hw-a');
    expect(parsed.contextPrompt).toContain('100%');
  });

  it('App.tsx refreshes expired sessions via ensureFreshSession before deciding to redirect', () => {
    expect(appSource).toContain('sessionSatisfiesAuthRequest(existing, request)');
    expect(appSource).toContain('ensureFreshSession()');
    expect(appSource).not.toContain('if (existing?.emailVerified) {');
  });

  it('maps Firebase INVALID_LOGIN_CREDENTIALS to a clear user-facing error', () => {
    expect(parseAuthError({ error: { message: 'INVALID_LOGIN_CREDENTIALS' } })).toMatch(
      /Wrong email or password/i,
    );
  });
});

describe('TeacherPassModal removes dead disabled submit states and auto-returns to homework', () => {
  it('lets existing users sign in without picking a role card first and auto-returns to next URL', async () => {
    const signInMock = vi.fn().mockResolvedValue({
      idToken: fakeJwt({ email_verified: true }),
      refreshToken: 'rt-fresh',
      localId: '5iLvnjzmV8QY7WFZhyTq6PIgcI63',
      email: 'admin@aii.edu.kh',
      displayName: 'Admin',
      emailVerified: true,
      expiresIn: 3600,
      expiresAt: Date.now() + 3_600_000,
      role: 'teacher',
      accountType: 'teacher',
      teacherVerified: true,
      isPendingTeacher: false,
      needsAccountTypePrompt: false,
    });
    const navMock = vi.fn().mockReturnValue(true);

    vi.resetModules();
    vi.doMock('../lib/firebaseAuth', async (importOriginal) => {
      const actual = await importOriginal<typeof import('../lib/firebaseAuth')>();
      return { ...actual, signInWithEmail: signInMock };
    });
    vi.doMock('../lib/authLinks', async (importOriginal) => {
      const actual = await importOriginal<typeof import('../lib/authLinks')>();
      return { ...actual, navigateToReturnUrl: navMock };
    });

    const { TeacherPassModal } = await import('../components/TeacherPassModal');
    render(
      <TeacherPassModal
        isOpen
        onClose={vi.fn()}
        initialMode="sign-in"
        initialAccountType={null}
        returnUrl="/Creative-Minds-/rfc3/unit16hw.html#hw-a"
      />,
    );

    const submit = screen.getByRole('button', { name: /^Sign in$/i });
    expect((submit as HTMLButtonElement).disabled).toBe(false);

    fireEvent.change(screen.getByPlaceholderText('you@example.com'), {
      target: { value: 'admin@aii.edu.kh' },
    });
    fireEvent.change(screen.getByPlaceholderText('Your password'), {
      target: { value: 'correct-password' },
    });
    fireEvent.click(submit);

    await waitFor(() => {
      expect(signInMock).toHaveBeenCalledWith({
        email: 'admin@aii.edu.kh',
        password: 'correct-password',
        accountType: undefined,
      });
      expect(navMock).toHaveBeenCalledWith('/Creative-Minds-/rfc3/unit16hw.html#hw-a');
    });
  });

  it('shows a validation message instead of silently blocking Create account when role is unselected', async () => {
    vi.resetModules();
    const { TeacherPassModal } = await import('../components/TeacherPassModal');
    render(
      <TeacherPassModal
        isOpen
        onClose={vi.fn()}
        initialMode="sign-up"
        initialAccountType={null}
      />,
    );

    const submit = screen.getByRole('button', { name: /Create account/i });
    expect((submit as HTMLButtonElement).disabled).toBe(false);

    fireEvent.change(screen.getByPlaceholderText('Your name'), { target: { value: 'Dara Sok' } });
    fireEvent.change(screen.getByPlaceholderText('you@example.com'), { target: { value: 'dara@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('At least 8 characters'), { target: { value: 'longpass123' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(submit);

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toMatch(/choose Student, Teacher, or General user/i);
    });
  });
});
