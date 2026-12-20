// @vitest-environment jsdom
// Student Mode shell — rendering tests for the distraction-free interface.
//
// The shell is mounted inside the real StudentModeProvider + ProgressProvider
// with the real auth (localStorage-backed). Sessions are simulated with the
// same localStorage keys the Firebase REST session uses, exactly like the
// static worksheet pages read them.

import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { ProgressProvider } from '../hooks/useProgress';
import { StudentModeProvider } from '../student-mode/StudentModeContext';
import { StudentModeShell } from '../student-mode/StudentModeShell';
import { STUDENT_MODE_PREF_KEY, writeModePreference } from '../student-mode/studentMode';

const SESSION_KEYS = [
  'cmc-student-token', 'cmc-student-uid', 'cmc-student-email', 'cmc-student-name',
  'cmc-student-verified', 'cmc-student-role', 'cmc-account-type', 'cmc-student-token-expires',
];

function seedSession(kind: 'student' | 'teacher' | null) {
  SESSION_KEYS.forEach((key) => localStorage.removeItem(key));
  localStorage.removeItem(STUDENT_MODE_PREF_KEY);
  localStorage.removeItem('cmc-student-mode-teacher-config');
  if (!kind) return;
  const values: Record<string, string> = kind === 'teacher'
    ? {
      'cmc-student-token': 'test-token',
      'cmc-student-uid': 'uid-teacher',
      'cmc-student-email': 'teacher@aii.edu.kh',
      'cmc-student-name': 'Teacher One',
      'cmc-student-verified': '1',
      'cmc-account-type': 'teacher',
    }
    : {
      'cmc-student-token': 'test-token',
      'cmc-student-uid': 'uid-student',
      'cmc-student-email': 'student@gmail.com',
      'cmc-student-name': 'Sok Dara',
      'cmc-student-verified': '1',
      'cmc-account-type': 'student',
    };
  for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
}

function mountShell(
  route: string,
  options: { renderRoute?: Mock; openPage?: Mock } = {},
) {
  const renderRoute = options.renderRoute ?? vi.fn(() => <div>activity-stub</div>);
  const openPage = options.openPage ?? vi.fn();
  const utils = render(
    <ProgressProvider>
      <StudentModeProvider>
        <StudentModeShell route={route} renderRoute={renderRoute} openPage={openPage} />
      </StudentModeProvider>
    </ProgressProvider>,
  );
  return { ...utils, renderRoute, openPage };
}

beforeEach(() => {
  seedSession(null);
});

afterEach(() => {
  cleanup();
  seedSession(null);
});

describe('student dashboard', () => {
  it('renders the six learning cards with nothing else to do', () => {
    writeModePreference('student');
    const { container } = mountShell('home');
    for (const title of [
      'My Lessons', 'My Assignments', 'Learning Activities', 'Science Laboratory', 'Reading Materials', 'My Progress',
    ]) {
      expect(container.querySelector(`[aria-label="${title}"]`), title).toBeTruthy();
    }
    // Guests see the welcome hero, not a personal greeting.
    expect(container.textContent).toContain('Welcome to Student Mode');
    // No teacher controls for guests.
    expect(container.textContent).not.toContain('Student Mode settings');
  });

  it('auto-selects Student Mode for a verified student account', () => {
    seedSession('student');
    const { container } = mountShell('home');
    expect(container.textContent).toContain('Welcome back, Sok');
    expect(container.textContent).not.toContain('Student Mode settings');
    expect(container.querySelector('[aria-label="My Lessons"]')).toBeTruthy();
  });

  it('respects an explicit Standard Mode choice over the auto default', () => {
    seedSession('student');
    writeModePreference('standard');
    const { container } = mountShell('home');
    // The provider hands the site back to the standard shell (render nothing).
    expect(container.textContent).toBe('');
  });

  it('never offers teacher, admin or marketing destinations', () => {
    writeModePreference('student');
    const { container, openPage } = mountShell('home');
    fireEvent.click(container.querySelector('[aria-label="My Assignments"]')!.querySelectorAll('button')[0]!);
    expect(openPage).toHaveBeenCalledWith('toefl-junior-assessments');
    const allButtons = Array.from(container.querySelectorAll('button')).map((b) => b.textContent ?? '');
    expect(allButtons.some((t) => t.includes('Teacher tools'))).toBe(false);
    expect(allButtons.some((t) => t.includes('Users & teachers'))).toBe(false);
    expect(allButtons.some((t) => t.includes('Pricing'))).toBe(false);
  });

  it('shows honest assignment statuses and prioritises what needs attention', () => {
    writeModePreference('student');
    localStorage.setItem('cmc-progress-v1', JSON.stringify({
      xp: 30,
      days: ['2026-01-01'],
      streak: 1,
      seen: ['toefl-ibt-mock', 'kid-grades'],
      lastSeen: { 'toefl-ibt-mock': Date.now() - 3_600_000, 'kid-grades': Date.now() - 7_200_000 },
      achievements: [],
      completed: ['toefl-mini-test'],
      horizonCrossings: [],
      lastDay: '2026-01-01',
    }));
    const { container } = mountShell('home');
    const rows = Array.from(
      container.querySelector('[aria-label="My Assignments"]')!.querySelectorAll('button'),
    ).map((b) => b.textContent ?? '');
    expect(rows).toHaveLength(3);
    // In progress first, not started next, completed last — and only real
    // statuses from the progress store, never invented ones.
    expect(rows[0]!).toContain('TOEFL iBT full mock test');
    expect(rows[0]!).toContain('In progress');
    expect(rows[1]!).toContain('TOEFL Junior assessments');
    expect(rows[1]!).toContain('Not started');
    expect(rows[2]!).toContain('TOEFL mini mock');
    expect(rows[2]!).toContain('Completed');
    // The featured Continue Learning card uses the real history.
    expect(container.textContent).toContain('Resume Learning');
    expect(container.textContent).toContain('Last opened');
  });
});

describe('page view and blocked routes', () => {
  it('embeds a permitted learning page through the existing components', () => {
    writeModePreference('student');
    const { container, renderRoute } = mountShell('kid-grades');
    expect(renderRoute).toHaveBeenCalledWith('kid-grades');
    expect(container.textContent).toContain('activity-stub');
    expect(container.textContent).toContain('Use the Dashboard button above');
  });

  it('shows a notice instead of the page for non-student routes', () => {
    writeModePreference('student');
    const { container, renderRoute } = mountShell('users-admin');
    expect(container.textContent).toContain('not part of Student Mode');
    expect(renderRoute).not.toHaveBeenCalled();
  });

  it('routes back to the dashboard from an open page', () => {
    writeModePreference('student');
    const { container, openPage } = mountShell('games');
    fireEvent.click(container.querySelector('[data-testid="student-dashboard-btn"]')!);
    expect(openPage).toHaveBeenCalledWith('home');
  });
});

describe('focus mode', () => {
  it('shows only the current activity with Back and Exit Focus Mode', () => {
    writeModePreference('student');
    const { container, renderRoute, openPage } = mountShell('games');
    fireEvent.click(container.querySelector('[data-testid="student-focus-enter"]')!);
    expect(container.textContent).toContain('Exit Focus Mode');
    expect(container.getAttribute('data-student-focus') ?? container.querySelector('[data-student-focus]')).toBeTruthy();
    expect(container.textContent).not.toContain('My Lessons'); // dashboard hidden
    expect(renderRoute).toHaveBeenCalledWith('games');
    const back = Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Back')!;
    fireEvent.click(back);
    expect(openPage).toHaveBeenCalledWith('home');
    // Exiting focus returns to the student page view, activity intact.
    expect(container.textContent).not.toContain('Exit Focus Mode');
    expect(container.textContent).toContain('activity-stub');
  });

  it('closes Focus Mode with the Escape key', () => {
    writeModePreference('student');
    const { container } = mountShell('kid-grades');
    fireEvent.click(container.querySelector('[data-testid="student-focus-enter"]')!);
    expect(container.textContent).toContain('Exit Focus Mode');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(container.textContent).not.toContain('Exit Focus Mode');
    expect(container.textContent).toContain('activity-stub');
  });

  it('opens teacher-required activities straight in Focus Mode', () => {
    seedSession('teacher');
    writeModePreference('student');
    localStorage.setItem('cmc-student-mode-teacher-config', JSON.stringify({ tools: {}, focusRequired: ['games'] }));
    const { container, renderRoute } = mountShell('games');
    // The deep link never renders the distracted view first.
    expect(container.textContent).toContain('Exit Focus Mode');
    expect(renderRoute).toHaveBeenCalledWith('games');
  });

  it('lets the student leave Focus Mode on a required activity (no exit trap)', () => {
    seedSession('teacher');
    writeModePreference('student');
    localStorage.setItem('cmc-student-mode-teacher-config', JSON.stringify({ tools: {}, focusRequired: ['games'] }));
    const { container } = mountShell('games');
    expect(container.textContent).toContain('Exit Focus Mode');
    // Exiting must stick: the auto-focus rule must not snap straight back.
    fireEvent.click(Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.includes('Exit Focus Mode'))!);
    expect(container.textContent).not.toContain('Exit Focus Mode');
    expect(container.textContent).toContain('activity-stub');
  });
});

describe('teacher configuration panel', () => {
  it('appears for a verified teacher and saves tool switches', () => {
    seedSession('teacher');
    writeModePreference('student');
    const { container } = mountShell('home');
    // The settings panel is relocated to the Settings view: not on the dashboard.
    expect(container.textContent).not.toContain('Student Mode settings');
    const settingsBtn = container.querySelector('[aria-label="Student Mode settings"]');
    expect(settingsBtn, 'settings entry for verified teachers').toBeTruthy();
    fireEvent.click(settingsBtn!);
    expect(container.textContent).toContain('Student Mode settings');
    const switches = Array.from(container.querySelectorAll('[role="switch"]'));
    expect(switches.length).toBe(5);
    expect(switches.every((s) => s.getAttribute('aria-checked') === 'true')).toBe(true);

    // Turn "My Lessons" off and save.
    fireEvent.click(switches[0]!);
    expect(switches[0]!.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.includes('Save settings'))!);
    const stored = JSON.parse(localStorage.getItem('cmc-student-mode-teacher-config') as string);
    expect(stored.tools.lessons).toBe(false);
    expect(stored.tools.activities).toBe(true);
    expect(stored.updatedBy).toBe('teacher@aii.edu.kh');
    expect(container.textContent).toContain('Saved.');
  });

  it('stays hidden for students and guests', () => {
    writeModePreference('student');
    const guest = mountShell('home');
    expect(guest.container.textContent).not.toContain('Student Mode settings');
    cleanup();
    seedSession('student');
    const student = mountShell('home');
    expect(student.container.textContent).not.toContain('Student Mode settings');
  });
});
