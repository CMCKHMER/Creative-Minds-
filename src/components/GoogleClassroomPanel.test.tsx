// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

const hoisted = vi.hoisted(() => ({ client: null as unknown }));

vi.mock('../lib/google', () => ({
  googleClient: () => hoisted.client,
  isGoogleConfigured: () => !!(hoisted.client as { configured?: boolean } | null)?.configured,
}));

import { GoogleClassroomPanel } from './GoogleClassroomPanel';

afterEach(() => {
  cleanup();
  hoisted.client = null;
  vi.restoreAllMocks();
});

describe('GoogleClassroomPanel (unconfigured)', () => {
  it('offers the zero-setup share dialog and explains the missing setup', async () => {
    hoisted.client = null;
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    render(<GoogleClassroomPanel />);

    expect(await screen.findByRole('button', { name: /share to classroom/i })).toBeTruthy();
    expect(screen.getByText('VITE_GOOGLE_CLIENT_ID')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /connect google classroom/i })).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: /share to classroom/i }));
    expect(open).toHaveBeenCalledTimes(1);
    expect(String(open.mock.calls[0][0])).toContain('https://classroom.google.com/share?url=');
  });
});

describe('GoogleClassroomPanel (configured)', () => {
  it('connects with the account hint, posts an assignment, and pushes a grade', async () => {
    let connected = false;
    const client = {
      configured: true,
      isConnected: () => connected,
      connect: vi.fn(async () => {
        connected = true;
        return { value: 'tok', expiresAt: Date.now() + 3600_000, scopes: '' };
      }),
      disconnect: vi.fn(async () => {
        connected = false;
      }),
      shareToClassroom: vi.fn(() => 'https://classroom.google.com/share?x'),
      classroom: {
        listCourses: vi.fn(async () => [{ id: 'c1', name: 'Grade 7A', section: 'Morning' }]),
        listCourseWork: vi.fn(async () => [{ id: 'w1', title: 'Essay', maxPoints: 10 }]),
        postAssignment: vi.fn(async (opts: { courseId: string; title: string }) => ({
          id: 'w1',
          title: opts.title,
          alternateLink: 'https://classroom.google.com/c/1',
        })),
        postAnnouncement: vi.fn(async () => ({ id: 'a1' })),
        postMaterial: vi.fn(async () => ({ id: 'm1' })),
        listSubmissions: vi.fn(async () => [
          { id: 's1', userId: 'student-123456', state: 'TURNED_IN' },
        ]),
        setGrade: vi.fn(async (opts: { submissionId: string; grade: number }) => ({
          id: opts.submissionId,
          assignedGrade: opts.grade,
          draftGrade: opts.grade,
        })),
      },
      drive: {
        saveFile: vi.fn(async () => ({ id: 'f1' })),
        saveCsvAsSheet: vi.fn(async () => ({ id: 'f1', webViewLink: 'https://docs.google.com/sheet' })),
      },
    };
    hoisted.client = client;

    const user = userEvent.setup();
    render(<GoogleClassroomPanel />);

    const connectButton = await screen.findByRole('button', { name: /connect google classroom/i });
    await user.type(screen.getByLabelText(/school google account/i), 'teacher@school.edu.kh');
    await user.click(connectButton);

    await waitFor(() =>
      expect(client.connect).toHaveBeenCalledWith({ force: true, hint: 'teacher@school.edu.kh' }),
    );
    // The school email is remembered so the picker targets it next visit.
    expect(window.localStorage.getItem('cmc-google-account-hint')).toBe('teacher@school.edu.kh');
    expect(await screen.findByRole('option', { name: /grade 7a/i })).toBeTruthy();

    await user.type(screen.getByLabelText(/^title$/i), 'Brain Lounge · Word Creator');
    await user.click(screen.getByRole('button', { name: /post to classroom/i }));
    await waitFor(() =>
      expect(client.classroom.postAssignment).toHaveBeenCalledWith(
        expect.objectContaining({ courseId: 'c1', title: 'Brain Lounge · Word Creator' }),
      ),
    );
    expect(await screen.findByText(/assignment posted to classroom/i)).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /load assignments/i }));
    const workSelect = screen.getByLabelText(/^assignment$/i);
    await waitFor(() => expect(screen.getByRole('option', { name: /essay/i })).toBeTruthy());
    await user.selectOptions(workSelect, 'w1');

    await user.click(screen.getByRole('button', { name: /load submissions/i }));
    const gradeInput = await screen.findByLabelText(/grade for submission s1/i);
    await user.type(gradeInput, '8');
    await user.click(screen.getByRole('button', { name: /push grade/i }));

    await waitFor(() =>
      expect(client.classroom.setGrade).toHaveBeenCalledWith({
        courseId: 'c1',
        courseWorkId: 'w1',
        submissionId: 's1',
        grade: 8,
      }),
    );
    expect(await screen.findByText(/grade 8 pushed/i)).toBeTruthy();
  });
});
