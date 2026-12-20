// @vitest-environment jsdom
// Student Mode core rules — pure logic, no rendering.
//
// Covers the permission model from the owner brief:
//   · which routes the student interface may open (allowlist);
//   · automatic Student Mode for verified student accounts only;
//   · teacher configuration write access (verified teacher / admin only);
//   · focus-required activities and disabled tool groups.

import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  canStudentOpenRoute,
  defaultModeForSession,
  defaultTeacherConfig,
  isFocusRequired,
  isStudentRoute,
  normalizeTeacherConfig,
  readModePreference,
  readTeacherConfig,
  STUDENT_CARDS,
  STUDENT_MODE_EVENT,
  STUDENT_MODE_REQUEST_EVENT,
  STUDENT_TEACHER_CONFIG_KEY,
  studentRouteGroup,
  studentSpaDestinations,
  updateTeacherConfig,
  writeModePreference,
  writeTeacherConfig,
  type StudentModeTeacherConfig,
  type StorageLike,
} from '../student-mode/studentMode';
import { SITE_PAGES } from '../lib/sitePages';
import { isAwaitingTeacherVerification } from '../lib/gameAccess';
import type { RestoredSession } from '../lib/firebaseAuth';

function makeSession(overrides: Partial<RestoredSession> = {}): RestoredSession {
  return {
    idToken: 'test-token',
    localId: 'uid-1',
    email: 'student@gmail.com',
    displayName: 'Sok Dara',
    emailVerified: true,
    isExpired: false,
    role: 'student',
    accountType: 'student',
    teacherVerified: false,
    isPendingTeacher: false,
    isRevokedTeacher: false,
    isAdmin: false,
    needsAccountTypePrompt: false,
    ...overrides,
  };
}

function makeStorage(seed: Record<string, string> = {}): StorageLike & { data: Map<string, string> } {
  const data = new Map(Object.entries(seed));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => { data.set(key, String(value)); },
    removeItem: (key) => { data.delete(key); },
  };
}

describe('student dashboard catalog', () => {
  it('shows exactly the six cards from the brief (five tools + progress)', () => {
    expect(STUDENT_CARDS.map((card) => card.group)).toEqual([
      'lessons', 'assignments', 'activities', 'science', 'reading',
    ]);
    expect(STUDENT_CARDS.map((card) => card.title)).toEqual([
      'My Lessons', 'My Assignments', 'Learning Activities', 'Science Laboratory', 'Reading Materials',
    ]);
  });

  it('maps every SPA destination to a real page in SITE_PAGES', () => {
    const known = new Set(SITE_PAGES.map((page) => page.id));
    const orphaned = studentSpaDestinations().filter((d) => !known.has(d.id));
    expect(orphaned.map((d) => d.id)).toEqual([]);
  });

  it('points every external destination at a real file under public/', () => {
    const publicDir = resolve(process.cwd(), 'public');
    const missing = STUDENT_CARDS
      .flatMap((card) => card.destinations)
      .filter((d) => d.href !== null)
      .filter((d) => !existsSync(join(publicDir, d.href as string)));
    expect(missing.map((d) => d.href)).toEqual([]);
  });

  it('allowlists permitted learning routes', () => {
    expect(isStudentRoute('kid-grades')).toBe(true);
    expect(studentRouteGroup('kid-grades')).toBe('lessons');
    expect(studentRouteGroup('games')).toBe('activities');
    expect(studentRouteGroup('library')).toBe('reading');
    expect(studentRouteGroup('toefl-junior-assessments')).toBe('assignments');
    expect(isStudentRoute('gep-isec')).toBe(true);
    expect(isStudentRoute('brain-lounge')).toBe(true);
    expect(isStudentRoute('resources')).toBe(true);
    expect(isStudentRoute('toefl-ibt-mock')).toBe(true);
    expect(isStudentRoute('toefl-mini-test')).toBe(true);
  });

  it('never allowlists teacher, admin or marketing routes', () => {
    for (const route of [
      'teacher-tools', 'lms-workspace', 'toefl-itp-planner', 'live-results',
      'users-admin', 'event-horizon', 'interactive-demo',
      'features', 'toolkit', 'whats-live', 'practice-notes', 'roi-calc',
      'pricing', 'faq', 'get-started', 'announcements', 'news', 'daily-assessment',
    ]) {
      expect(isStudentRoute(route), route).toBe(false);
    }
  });
});

describe('automatic mode selection', () => {
  it('selects Student Mode for a verified, signed-in student account', () => {
    expect(defaultModeForSession(makeSession())).toBe('student');
  });

  it('keeps the standard website for everyone else', () => {
    expect(defaultModeForSession(null)).toBe('standard');
    expect(defaultModeForSession(makeSession({ emailVerified: false }))).toBe('standard');
    expect(defaultModeForSession(makeSession({ role: 'teacher', accountType: 'teacher', teacherVerified: true }))).toBe('standard');
    expect(defaultModeForSession(makeSession({ isAdmin: true, role: 'teacher', teacherVerified: true }))).toBe('standard');
    // A teacher still awaiting verification gets the standard site (and the
    // existing PendingTeacherGate covers it there).
    const pending = makeSession({ role: 'teacher', accountType: 'teacher', isPendingTeacher: true });
    expect(isAwaitingTeacherVerification(pending)).toBe(true);
    expect(defaultModeForSession(pending)).toBe('standard');
    expect(defaultModeForSession(makeSession({ idToken: '' }))).toBe('standard');
  });
});

describe('teacher-managed configuration', () => {
  it('defaults to everything enabled and no focus requirements', () => {
    const config = defaultTeacherConfig();
    expect(config.tools).toEqual({
      lessons: true, assignments: true, activities: true, science: true, reading: true,
    });
    expect(config.focusRequired).toEqual([]);
  });

  it('repairs stored garbage into a complete config', () => {
    expect(normalizeTeacherConfig(null)).toEqual(defaultTeacherConfig());
    expect(normalizeTeacherConfig('nonsense')).toEqual(defaultTeacherConfig());
    const repaired = normalizeTeacherConfig({ tools: { lessons: false, nonsense: true }, focusRequired: ['games', 'games', ''] });
    expect(repaired.tools.lessons).toBe(false);
    expect(repaired.tools.assignments).toBe(true);
    expect(repaired.focusRequired).toEqual(['games']);
    // A list containing a non-string falls back to the safe default.
    expect(normalizeTeacherConfig({ focusRequired: ['games', 42] }).focusRequired).toEqual([]);
  });

  it('refuses writes from guests, students and unverified teachers', () => {
    const config = defaultTeacherConfig();
    const storage = makeStorage();
    expect(writeTeacherConfig(null, config, storage).ok).toBe(false);
    expect(writeTeacherConfig(makeSession(), config, storage).ok).toBe(false);
    expect(writeTeacherConfig(
      makeSession({ role: 'teacher', accountType: 'teacher', isPendingTeacher: true }),
      config,
      storage,
    ).ok).toBe(false);
    expect(storage.data.has(STUDENT_TEACHER_CONFIG_KEY)).toBe(false);
  });

  it('persists writes from a verified teacher or an admin', () => {
    const teacher = makeSession({ role: 'teacher', accountType: 'teacher', teacherVerified: true });
    const storage = makeStorage();
    const result = writeTeacherConfig(teacher, defaultTeacherConfig(), storage);
    expect(result.ok).toBe(true);
    const stored = JSON.parse(storage.data.get(STUDENT_TEACHER_CONFIG_KEY) as string) as StudentModeTeacherConfig;
    expect(stored.updatedBy).toBe('student@gmail.com');
    expect(stored.updatedAt).toBeGreaterThan(0);

    const adminStorage = makeStorage();
    expect(writeTeacherConfig(makeSession({ isAdmin: true, role: 'teacher', teacherVerified: true }), defaultTeacherConfig(), adminStorage).ok).toBe(true);
  });

  it('merges partial updates without losing other switches', () => {
    const next = updateTeacherConfig(defaultTeacherConfig(), { tools: { lessons: false } });
    expect(next.tools.lessons).toBe(false);
    expect(next.tools.activities).toBe(true);
    const deduped = updateTeacherConfig(defaultTeacherConfig(), { focusRequired: ['games', 'games', 'library'] });
    expect(deduped.focusRequired).toEqual(['games', 'library']);
  });

  it('gates routes on the tool switches and focus list', () => {
    const config = updateTeacherConfig(defaultTeacherConfig(), { tools: { activities: false } });
    expect(canStudentOpenRoute(config, 'games')).toBe(false);
    expect(canStudentOpenRoute(config, 'kid-grades')).toBe(true);
    expect(canStudentOpenRoute(config, 'users-admin')).toBe(false);
    const focusing = updateTeacherConfig(config, { focusRequired: ['kid-grades'] });
    expect(isFocusRequired(focusing, 'kid-grades')).toBe(true);
    expect(isFocusRequired(focusing, 'games')).toBe(false);
  });

  it('round-trips through storage read', () => {
    const storage = makeStorage({
      [STUDENT_TEACHER_CONFIG_KEY]: JSON.stringify({ tools: { science: false } }),
    });
    expect(readTeacherConfig(storage).tools.science).toBe(false);
    expect(readTeacherConfig(storage).tools.reading).toBe(true);
    expect(readTeacherConfig(makeStorage({ [STUDENT_TEACHER_CONFIG_KEY]: '{broken' })).tools.science).toBe(true);
    expect(readTeacherConfig(makeStorage())).toEqual(defaultTeacherConfig());
  });
});

describe('explicit mode preference', () => {
  it('round-trips and survives garbage', () => {
    const storage = makeStorage();
    expect(readModePreference(storage)).toBe(null);
    writeModePreference('student', storage);
    expect(readModePreference(storage)).toBe('student');
    writeModePreference('standard', storage);
    expect(readModePreference(storage)).toBe('standard');
    expect(readModePreference(makeStorage({ 'cmc-student-mode': '{oops' }))).toBe(null);
  });

  it('never throws when storage is unavailable', () => {
    const failing: StorageLike = {
      getItem: () => { throw new Error('quota'); },
      setItem: () => { throw new Error('quota'); },
      removeItem: () => { throw new Error('quota'); },
    };
    expect(() => writeModePreference('student', failing)).not.toThrow();
    expect(readModePreference(failing)).toBe(null);
  });
});

describe('event names', () => {
  it('uses stable, site-prefixed event names', () => {
    expect(STUDENT_MODE_EVENT).toBe('cmc-student-mode-changed');
    expect(STUDENT_MODE_REQUEST_EVENT).toBe('cmc-student-mode-request');
  });
});
