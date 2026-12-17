import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendEmailVerification } from '../lib/firebaseAuth';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Firebase email verification dispatch', () => {
  it('uses the configured Firebase action handler without a deployment-specific continue URL', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    await sendEmailVerification('firebase-id-token');

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/accounts:sendOobCode?key=');
    expect(JSON.parse(String(init.body))).toEqual({
      requestType: 'VERIFY_EMAIL',
      idToken: 'firebase-id-token',
    });
  });

  it('surfaces Firebase errors instead of reporting that a verification email was sent', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: { message: 'TOO_MANY_ATTEMPTS_TRY_LATER' } }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(sendEmailVerification('firebase-id-token')).rejects.toThrow(/Too many attempts/i);
  });
});
