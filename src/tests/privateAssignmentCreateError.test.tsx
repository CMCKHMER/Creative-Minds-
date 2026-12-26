// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PrivateAssignmentPanel } from '../components/PrivateAssignmentPanel';
import {
  createAssignment,
  getRestAuthUid,
  getTestKey,
  listAssignments,
  listScores,
  listSubmissions,
  RestError,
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
    integrityFlagSummary: vi.fn(() => ''),
    listAssignments: vi.fn(),
    listScores: vi.fn(),
    listSubmissions: vi.fn(),
    putPrivateTestKey: vi.fn(),
    putTestKey: vi.fn(),
    putScore: vi.fn(),
    RestError: MockRestError,
  };
});

const mockedCreate = vi.mocked(createAssignment);

async function renderPanelAndPickLegacyClass() {
  const view = render(
    <PrivateAssignmentPanel
      teacherUid="teacher-1"
      classes={[{ id: 'class-1', name: 'Class 1', teacherUid: 'teacher-1' }]}
    />,
  );
  const [drillSelect, classSelect] = screen.getAllByRole('combobox');
  fireEvent.change(drillSelect, { target: { value: '9b-w2-grammar' } });
  // Class options only appear once the async uid effect resolves (the
  // ownedClasses filter needs restUid) — wait for the option, then pick it.
  await waitFor(() => {
    const values = Array.from(classSelect.querySelectorAll('option')).map((o) => o.value);
    expect(values).toContain('class-1');
  });
  fireEvent.change(classSelect, { target: { value: 'class-1' } });
  const button = screen.getByRole('button', { name: /create private assignment/i });
  await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
  return { ...view, button };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getRestAuthUid).mockResolvedValue('teacher-1');
  vi.mocked(listAssignments).mockResolvedValue([]);
  vi.mocked(listSubmissions).mockResolvedValue([]);
  vi.mocked(listScores).mockResolvedValue([]);
  vi.mocked(getTestKey).mockResolvedValue(null);
});

afterEach(() => {
  cleanup();
});

describe('PrivateAssignmentPanel create errors', () => {
  it('explains a 403 as the class-ownership check instead of the raw Firestore text', async () => {
    mockedCreate.mockRejectedValue(new RestError(403, 'Missing or insufficient permissions.'));
    const { button } = await renderPanelAndPickLegacyClass();

    fireEvent.click(button);

    const message = await screen.findByText(/Firestore refused this assignment for class/);
    expect(message.textContent).toContain('Class 1');
    expect(message.textContent).toContain('class-ownership check');
    expect(message.textContent).toContain('firebase deploy --only firestore:rules');
    expect(message.textContent).toContain('(Firestore said: Missing or insufficient permissions.)');
  });

  it('passes non-403 errors through unchanged', async () => {
    mockedCreate.mockRejectedValue(new RestError(500, 'boom'));
    const { button } = await renderPanelAndPickLegacyClass();

    fireEvent.click(button);

    expect(await screen.findByText(/^boom$/)).toBeTruthy();
    expect(screen.queryByText(/Firestore refused/)).toBeNull();
  });
});
