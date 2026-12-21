// @vitest-environment jsdom
// Simple Mode shell — rendering tests for the distraction-free interface.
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
  'cmc-teacher-verified', 'cmc-teacher-access-cache',
];

type SessionKind = 'student' | 'user' | 'teacher' | 'admin' | 'pending' | null;

function seedSession(kind: SessionKind) {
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
    : kind === 'admin'
      ? {
        'cmc-student-token': 'test-token',
        'cmc-student-uid': '5iLvnjzmV8QY7WFZhyTq6PIgcI63',
        'cmc-student-email': 'owner@gmail.com',
        'cmc-student-name': 'Site Owner',
        'cmc-student-verified': '1',
        'cmc-account-type': 'teacher',
      }
      : kind === 'user'
        ? {
          'cmc-student-token': 'test-token',
          'cmc-student-uid': 'uid-user',
          'cmc-student-email': 'user@gmail.com',
          'cmc-student-name': 'General User',
          'cmc-student-verified': '1',
          'cmc-account-type': 'user',
        }
        : kind === 'pending'
          ? {
            'cmc-student-token': 'test-token',
            'cmc-student-uid': 'uid-pending',
            'cmc-student-email': 'pending@gmail.com',
            'cmc-student-name': 'Pending Teacher',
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
  options: { renderRoute?: Mock; openPage?: Mock; onOpenAtlas?: Mock } = {},
) {
  const renderRoute = options.renderRoute ?? vi.fn(() => <div>activity-stub</div>);
  const openPage = options.openPage ?? vi.fn();
  const onOpenAtlas = options.onOpenAtlas;
  const utils = render(
    <ProgressProvider>
      <StudentModeProvider>
        <StudentModeShell route={route} renderRoute={renderRoute} openPage={openPage} onOpenAtlas={onOpenAtlas} />
      </StudentModeProvider>
    </ProgressProvider>,
  );
  return { ...utils, renderRoute, openPage, onOpenAtlas };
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
    expect(container.textContent).toContain('Welcome to Simple Mode');
    // No teacher controls for guests.
    expect(container.textContent).not.toContain('Simple Mode settings');
  });

  it('auto-selects Simple Mode for a verified student account', () => {
    seedSession('student');
    const { container } = mountShell('home');
    expect(container.textContent).toContain('Welcome back, Sok');
    expect(container.textContent).not.toContain('Simple Mode settings');
    expect(container.querySelector('[aria-label="My Lessons"]')).toBeTruthy();
  });

  it('respects an explicit Standard Mode choice over the auto default', () => {
    seedSession('student');
    writeModePreference('standard');
    const { container } = mountShell('home');
    // The provider hands the site back to the standard shell (render nothing).
    expect(container.textContent).toBe('');
  });

  it('offers regular pages while hiding teacher and admin destinations from students', () => {
    writeModePreference('student');
    const { container, openPage } = mountShell('home');
    fireEvent.click(container.querySelector('[aria-label="My Assignments"]')!.querySelectorAll('button')[0]!);
    expect(openPage).toHaveBeenCalledWith('toefl-junior-assessments');
    fireEvent.click(Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.trim() === 'All site pages')!);
    expect(container.querySelector('[data-simple-mode-destination="pricing"]')).toBeTruthy();
    expect(container.querySelector('[data-simple-mode-destination="announcements"]')).toBeTruthy();
    expect(container.querySelector('[data-simple-mode-destination="teacher-tools"]')).toBeNull();
    expect(container.querySelector('[data-simple-mode-destination="users-admin"]')).toBeNull();
    expect(container.querySelector('[data-simple-mode-destination="toefl-itp-planner"]')).toBeTruthy();
    expect(container.querySelector('[data-simple-mode-destination="lms-workspace"]')).toBeTruthy();
  });

  it('opens the existing Star Atlas overlay from Simple Mode', () => {
    writeModePreference('student');
    const onOpenAtlas = vi.fn();
    const { container } = mountShell('home', { onOpenAtlas });
    const atlasButton = Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.trim() === 'Star Atlas')!;
    fireEvent.click(atlasButton);
    expect(onOpenAtlas).toHaveBeenCalledOnce();
  });

  it('shows general-user status and the same regular-site privileges', () => {
    seedSession('user');
    const { container } = mountShell('home');
    expect(container.textContent).toContain('General user access');
    expect(container.textContent).toContain('same privileges as student accounts');
    fireEvent.click(Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.trim() === 'All site pages')!);
    expect(container.querySelector('[data-simple-mode-destination="pricing"]')).toBeTruthy();
    expect(container.querySelector('[data-simple-mode-destination="teacher-tools"]')).toBeNull();
  });

  it('includes non-admin teacher areas for verified teachers but not admin areas', () => {
    seedSession('teacher');
    writeModePreference('student');
    const { container } = mountShell('home');
    fireEvent.click(Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.trim() === 'All site pages')!);
    expect(container.querySelector('[data-simple-mode-destination="teacher-tools"]')).toBeTruthy();
    expect(container.querySelector('[data-simple-mode-destination="lms-workspace"]')).toBeTruthy();
    expect(container.querySelector('[data-simple-mode-destination="toefl-itp-planner"]')).toBeTruthy();
    expect(container.querySelector('[data-simple-mode-destination="users-admin"]')).toBeNull();
  });

  it('includes the admin directory only for an admin', () => {
    seedSession('admin');
    writeModePreference('student');
    const { container } = mountShell('home');
    fireEvent.click(Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.trim() === 'All site pages')!);
    expect(container.querySelector('[data-simple-mode-destination="users-admin"]')).toBeTruthy();
  });

  it('keeps revoked teachers on student access without teacher settings or workspaces', () => {
    seedSession('teacher');
    localStorage.setItem('cmc-teacher-access-cache', JSON.stringify({
      approvedUids: [], revokedUids: ['uid-teacher'], allowedEmailDomains: ['aii.edu.kh'],
    }));
    writeModePreference('student');
    const { container } = mountShell('home');
    expect(container.textContent).toContain('Teacher access revoked');
    expect(container.querySelector('[aria-label="Simple Mode settings"]')).toBeNull();
    fireEvent.click(Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.trim() === 'All site pages')!);
    expect(container.querySelector('[data-simple-mode-destination="pricing"]')).toBeTruthy();
    expect(container.querySelector('[data-simple-mode-destination="teacher-tools"]')).toBeNull();
    expect(container.querySelector('[data-simple-mode-destination="biweek-planner"]')).toBeNull();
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

  it('shows an admin locked state without rendering the admin page for a guest', () => {
    writeModePreference('student');
    const { container, renderRoute } = mountShell('users-admin');
    expect(container.textContent).toContain('Admin access required');
    expect(renderRoute).not.toHaveBeenCalled();
  });

  it('locks complete teacher workspaces but keeps public teacher previews renderable', () => {
    writeModePreference('student');
    const student = mountShell('teacher-tools');
    expect(student.container.textContent).toContain('Verified teacher access required');
    expect(student.renderRoute).not.toHaveBeenCalled();
    cleanup();
    const planner = mountShell('toefl-itp-planner');
    expect(planner.renderRoute).toHaveBeenCalledWith('toefl-itp-planner');
    expect(planner.container.textContent).toContain('activity-stub');
    cleanup();
    seedSession('teacher');
    writeModePreference('student');
    const teacher = mountShell('teacher-tools');
    expect(teacher.renderRoute).toHaveBeenCalledWith('teacher-tools');
    expect(teacher.container.textContent).toContain('activity-stub');
  });

  it('renders regular marketing and informational pages in Simple Mode', () => {
    writeModePreference('student');
    const { container, renderRoute } = mountShell('pricing');
    expect(renderRoute).toHaveBeenCalledWith('pricing');
    expect(container.textContent).toContain('activity-stub');
  });

  it('renders the admin page for an admin', () => {
    seedSession('admin');
    writeModePreference('student');
    const { renderRoute } = mountShell('users-admin');
    expect(renderRoute).toHaveBeenCalledWith('users-admin');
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
    expect(container.textContent).not.toContain('Simple Mode settings');
    const settingsBtn = container.querySelector('[aria-label="Simple Mode settings"]');
    expect(settingsBtn, 'settings entry for verified teachers').toBeTruthy();
    fireEvent.click(settingsBtn!);
    expect(container.textContent).toContain('Simple Mode settings');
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
    expect(guest.container.textContent).not.toContain('Simple Mode settings');
    cleanup();
    seedSession('student');
    const student = mountShell('home');
    expect(student.container.textContent).not.toContain('Simple Mode settings');
  });
});
