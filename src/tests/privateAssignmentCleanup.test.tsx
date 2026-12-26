// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PrivateAssignmentPanel } from '../components/PrivateAssignmentPanel';
import {
  deleteAssignment,
  getRestAuthUid,
  getTestKey,
  listAssignments,
  listScores,
  listSubmissions,
  type AssignmentDoc,
} from '../lib/testDb';

vi.mock('../lib/testDb', () => {
  class MockRestError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  }
  return {
    createAssignment: vi.fn(),
    deleteAssignment: vi.fn(),
    deletePrivateTestKey: vi.fn(),
    getAnswerSealCode: vi.fn(),
    getPrivateTestKey: vi.fn(),
    getRestAuthUid: vi.fn(),
    getTestKey: vi.fn(),
    listAssignments: vi.fn(),
    listScores: vi.fn(),
    listSubmissions: vi.fn(),
    putPrivateTestKey: vi.fn(),
    putTestKey: vi.fn(),
    putScore: vi.fn(),
    RestError: MockRestError,
  };
});

const assignments: AssignmentDoc[] = [
  {
    id: 'legacy-orientation-1',
    testId: 'biweek-diagnostic',
    title: 'Orientation Diagnostic (Week 2 · All Sections)',
    classId: 'class-1',
    className: 'Class 1',
    teacherUid: 'teacher-1',
    opensAt: new Date().toISOString(),
    closesAt: new Date(Date.now() + 60_000).toISOString(),
    durationMinutes: 20,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'legacy-reading-1',
    testId: 'biweek-week4-reading',
    title: 'Week 4 · Reading: Genes, Health & Longevity',
    classId: 'class-1',
    className: 'Class 1',
    teacherUid: 'teacher-1',
    opensAt: new Date().toISOString(),
    closesAt: new Date(Date.now() + 60_000).toISOString(),
    durationMinutes: 20,
    createdAt: new Date().toISOString(),
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getRestAuthUid).mockResolvedValue('teacher-1');
  vi.mocked(listAssignments).mockResolvedValue(assignments);
  vi.mocked(listSubmissions).mockResolvedValue([]);
  vi.mocked(listScores).mockResolvedValue([]);
  vi.mocked(getTestKey).mockResolvedValue(null);
  vi.mocked(deleteAssignment).mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('private assignment cleanup', () => {
  it('requires confirmation and deletes every listed owned assignment record', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<PrivateAssignmentPanel teacherUid="teacher-1" />);
    await screen.findAllByText('Orientation Diagnostic (Week 2 · All Sections)');

    fireEvent.click(screen.getByRole('button', { name: 'Delete all' }));

    await waitFor(() => expect(deleteAssignment).toHaveBeenCalledTimes(2));
    expect(deleteAssignment).toHaveBeenCalledWith('legacy-orientation-1');
    expect(deleteAssignment).toHaveBeenCalledWith('legacy-reading-1');
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('result documents are not deleted'));
    await waitFor(() => expect(screen.queryAllByText('Orientation Diagnostic (Week 2 · All Sections)')).toHaveLength(0));
    expect(screen.getByText(/Deleted 2 assignment records/)).toBeTruthy();
  });

  it('refuses to delete an assignment owned by another teacher', async () => {
    vi.mocked(listAssignments).mockResolvedValue([{ ...assignments[0], teacherUid: 'other-teacher' }]);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<PrivateAssignmentPanel teacherUid="teacher-1" />);
    await screen.findAllByText('Orientation Diagnostic (Week 2 · All Sections)');

    fireEvent.click(screen.getByRole('button', { name: 'Delete Orientation Diagnostic (Week 2 · All Sections) assignment' }));

    expect(confirm).not.toHaveBeenCalled();
    expect(deleteAssignment).not.toHaveBeenCalled();
    expect(await screen.findByText(/Only assignments owned by the signed-in verified teacher/)).toBeTruthy();
  });

  it('keeps every assignment when the confirmation is cancelled', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { container } = render(<PrivateAssignmentPanel teacherUid="teacher-1" />);
    await screen.findAllByText('Orientation Diagnostic (Week 2 · All Sections)');

    fireEvent.click(screen.getByRole('button', { name: 'Delete all' }));

    expect(deleteAssignment).not.toHaveBeenCalled();
    expect(container.querySelectorAll('[data-assignment-id]')).toHaveLength(2);
    expect(screen.getAllByText('Orientation Diagnostic (Week 2 · All Sections)').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Week 4 · Reading: Genes, Health & Longevity').length).toBeGreaterThan(0);
  });
});
