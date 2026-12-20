// @vitest-environment jsdom
import { StrictMode } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AuthCredential } from 'firebase/auth';

interface PendingState {
  accountType: null;
  returnUrl: string;
  createdAt: number;
}

interface ModalHarnessOptions {
  complete: () => Promise<unknown>;
  link?: ReturnType<typeof vi.fn>;
}

async function renderModalHarness({ complete, link = vi.fn() }: ModalHarnessOptions) {
  vi.resetModules();
  let pending: PendingState | null = {
    accountType: null,
    returnUrl: '#games',
    createdAt: Date.now(),
  };
  const completeMock = vi.fn(() => Promise.resolve().then(() => {
    // Match the real helper: the one-shot state remains available during the
    // StrictMode effect replay, then is cleared when the result settles.
    pending = null;
    return complete();
  }));
  const onClose = vi.fn();
  const navigate = vi.fn().mockReturnValue(true);

  vi.doMock('../lib/firebaseAuth', async (importOriginal) => {
    const actual = await importOriginal<typeof import('../lib/firebaseAuth')>();
    return {
      ...actual,
      firebaseConfigured: true,
      restoreSession: () => null,
      getPendingGoogleRedirect: () => pending,
      completeGoogleRedirect: completeMock,
      linkGoogleAccountWithPassword: link,
      startGoogleRedirect: vi.fn().mockResolvedValue(undefined),
    };
  });
  vi.doMock('../lib/authLinks', async (importOriginal) => {
    const actual = await importOriginal<typeof import('../lib/authLinks')>();
    return { ...actual, navigateToReturnUrl: navigate };
  });

  const { TeacherPassModal } = await import('../components/TeacherPassModal');
  render(
    <StrictMode>
      <TeacherPassModal
        isOpen
        onClose={onClose}
        initialMode="sign-in"
        initialAccountType="student"
        returnUrl="#games"
      />
    </StrictMode>,
  );
  return { completeMock, link, navigate, onClose };
}

function fakeSession(email = 'owner@example.com') {
  return {
    idToken: 'header.payload.signature',
    refreshToken: 'refresh-token',
    localId: 'owner-uid',
    email,
    displayName: 'CMC Member',
    emailVerified: true,
    expiresIn: 3600,
    expiresAt: Date.now() + 3_600_000,
    role: 'student' as const,
    accountType: 'student' as const,
    teacherVerified: false,
    isPendingTeacher: false,
    needsAccountTypePrompt: false,
  };
}

afterEach(() => {
  cleanup();
  vi.doUnmock('../lib/firebaseAuth');
  vi.doUnmock('../lib/authLinks');
  vi.restoreAllMocks();
});

describe('TeacherPassModal Google redirect and account linking', () => {
  it('completes a successful redirect once and returns to the validated hash', async () => {
    const harness = await renderModalHarness({
      complete: async () => ({ session: fakeSession('new-member@example.com'), returnUrl: '#games' }),
    });

    await waitFor(() => expect(harness.onClose).toHaveBeenCalled());
    expect(harness.completeMock).toHaveBeenCalledTimes(1);
    expect(harness.navigate).toHaveBeenCalledWith('#games');
  });

  it('turns an existing-account conflict into password-confirmed linking', async () => {
    const credential = { providerId: 'google.com' } as AuthCredential;
    const conflict = Object.assign(new Error('This Google email already has a password account on CMC.'), {
      code: 'auth/account-exists-with-different-credential',
      credential,
      email: 'owner@example.com',
      returnUrl: '#games',
    });
    const link = vi.fn().mockResolvedValue(fakeSession());
    const harness = await renderModalHarness({
      complete: async () => { throw conflict; },
      link,
    });

    const linkButton = await screen.findByRole('button', { name: /Verify password and link Google/i });
    expect(screen.getByText(/Link Google to your existing account/i)).toBeTruthy();
    expect((screen.getByPlaceholderText('you@example.com') as HTMLInputElement).value).toBe('owner@example.com');
    expect(harness.completeMock).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByPlaceholderText('Your existing CMC password'), {
      target: { value: 'correct-password' },
    });
    fireEvent.click(linkButton);

    await waitFor(() => expect(link).toHaveBeenCalledWith(
      'owner@example.com',
      'correct-password',
      credential,
      'student',
    ));
    await waitFor(() => expect(harness.navigate).toHaveBeenCalledWith('#games'));
    expect(harness.onClose).toHaveBeenCalled();
  });

  it('keeps the linking form available after a wrong existing-account password', async () => {
    const credential = { providerId: 'google.com' } as AuthCredential;
    const conflict = Object.assign(new Error('Account conflict'), {
      code: 'auth/account-exists-with-different-credential',
      credential,
      email: 'owner@example.com',
      returnUrl: '#games',
    });
    const link = vi.fn().mockRejectedValue(Object.assign(new Error('Wrong email or password.'), {
      code: 'INVALID_LOGIN_CREDENTIALS',
    }));
    const harness = await renderModalHarness({
      complete: async () => { throw conflict; },
      link,
    });

    const linkButton = await screen.findByRole('button', { name: /Verify password and link Google/i });
    fireEvent.change(screen.getByPlaceholderText('Your existing CMC password'), {
      target: { value: 'wrong-password' },
    });
    fireEvent.click(linkButton);

    await screen.findByText('Wrong email or password.');
    expect(link).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: /Verify password and link Google/i })).toBeTruthy();
    expect(harness.navigate).not.toHaveBeenCalled();
  });
});
