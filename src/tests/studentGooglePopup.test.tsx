// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  prepare: vi.fn(),
  google: vi.fn(),
}));

vi.mock('../lib/firebaseAuth', () => ({
  prepareGoogleSignIn: mocks.prepare,
}));

vi.mock('../lib/studentAuth', () => ({
  studentSignUp: vi.fn(),
  studentSignIn: vi.fn(),
  studentGoogleSignIn: mocks.google,
}));

import { StudentAuthModal } from '../components/StudentAuthModal';

beforeEach(() => {
  mocks.prepare.mockReset().mockResolvedValue(undefined);
  mocks.google.mockReset();
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('StudentAuthModal Google popup', () => {
  it('waits for the shared Firebase initializer before starting popup sign-in', async () => {
    let resolvePrepare!: () => void;
    const preparePromise = new Promise<void>((resolve) => { resolvePrepare = resolve; });
    mocks.prepare.mockReturnValue(preparePromise);
    mocks.google.mockResolvedValue({ ok: true });
    const onClose = vi.fn();

    render(
      <StudentAuthModal
        isOpen
        onClose={onClose}
        initialMode="sign-in"
        initialAccountType="student"
      />,
    );

    const loadingButton = screen.getByRole('button', { name: 'Loading Google…' });
    expect((loadingButton as HTMLButtonElement).disabled).toBe(true);
    resolvePrepare();
    const googleButton = await screen.findByRole('button', { name: 'Continue with Google' });
    await waitFor(() => expect((googleButton as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(googleButton);

    await waitFor(() => expect(mocks.google).toHaveBeenCalledWith('student'));
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  });
});
