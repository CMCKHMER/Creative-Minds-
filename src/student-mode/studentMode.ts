/*
 * Copyright © 2026 CMCKHMER.
 * All rights reserved.
 * No use, reproduction, redistribution, or adaptation of this project content
 * is permitted without the express written permission of the copyright owner.
 */

/*
 * Simple Mode — core rules, pure data and pure functions (no React, no DOM
 * writes). Keeping the logic here means the whole permission model is covered
 * by unit tests without rendering the app (see src/tests/studentMode.test.ts).
 *
 * Design contract (owner brief):
 *  - Simple Mode is an ALTERNATIVE interface over the existing site, not a
 *    rebuild: it re-renders the same lazy page components inside a simplified
 *    frame and never duplicates or bypasses their own access gates.
 *  - Simple Mode offers the regular-site destination catalog with role-aware
 *    access checks; the old dashboard card list is only a shortcut catalog.
 *  - Teachers control which dashboard tool groups are enabled and can require Focus
 *    Mode for assigned activities. Verified-teacher/admin check comes from
 *    the existing gameAccess helpers — students can never write the config.
 */

import { hasVerifiedTeacherAccess, isAwaitingTeacherVerification } from '../lib/gameAccess';
import type { RestoredSession } from '../lib/firebaseAuth';
import { SITE_PAGES, TEACHER_COMMAND_CENTER_ROUTE, findPage } from '../lib/sitePages';

/** Explicit interface choice, persisted per browser. */
export type StudentModeChoice = 'standard' | 'student';

/** localStorage key for the explicit Standard/Student choice. */
export const STUDENT_MODE_PREF_KEY = 'cmc-student-mode';
/** localStorage key for the teacher-managed Simple Mode configuration. */
export const STUDENT_TEACHER_CONFIG_KEY = 'cmc-student-mode-teacher-config';
/** Fired on `window` after any Simple Mode state change (same-tab + cross-tab sync). */
export const STUDENT_MODE_EVENT = 'cmc-student-mode-changed';
/** Fired by the navbar account menu to ask the provider to enter Simple Mode. */
export const STUDENT_MODE_REQUEST_EVENT = 'cmc-student-mode-request';

/**
 * The five tool groups a teacher can switch on/off, one per dashboard card
 * (My Progress is always available — it is the student's own record).
 */
export type StudentToolGroup = 'lessons' | 'assignments' | 'activities' | 'science' | 'reading';

export const STUDENT_TOOL_GROUPS: readonly StudentToolGroup[] = [
  'lessons', 'assignments', 'activities', 'science', 'reading',
];

const TOOL_GROUP_LABELS: Readonly<Record<StudentToolGroup, string>> = {
  lessons: 'My Lessons',
  assignments: 'My Assignments',
  activities: 'Learning Activities',
  science: 'Science Laboratory',
  reading: 'Reading Materials',
};

export function toolGroupLabel(group: StudentToolGroup): string {
  return TOOL_GROUP_LABELS[group];
}

/** One destination a dashboard card can open. `href !== null` → existing
 *  static page under public/ (opens with window.location.assign); null →
 *  an SPA hash route opened through the site's existing router. */
export interface StudentDestination {
  id: string;
  label: string;
  hint: string;
  href: string | null;
}

export interface StudentDashboardCard {
  group: StudentToolGroup;
  title: string;
  blurb: string;
  destinations: readonly StudentDestination[];
}

/**
 * The student dashboard: exactly the six cards from the owner brief. Every
 * SPA destination id must exist in SITE_PAGES (src/lib/sitePages.ts) — the
 * tests pin this — and every "./"-rooted href must exist under public/
 * (src/tests/referencedPaths.test.ts enforces that for the whole repo).
 */
export const STUDENT_CARDS: readonly StudentDashboardCard[] = [
  {
    group: 'lessons',
    title: 'My Lessons',
    blurb: 'Grade pathways and class materials for your program.',
    destinations: [
      { id: 'kid-grades', label: 'Kid Program · Grades 5–12', hint: 'Worksheets and homework by grade', href: null },
      { id: 'gep-isec', label: 'GEP & ISEC', hint: 'World Class book and ISEC drills', href: null },
    ],
  },
  {
    group: 'assignments',
    title: 'My Assignments',
    blurb: 'Assessments and homework shared with your class.',
    destinations: [
      { id: 'toefl-junior-assessments', label: 'TOEFL Junior assessments', hint: 'Assessment packs with instant scoring', href: null },
      { id: 'toefl-ibt-mock', label: 'TOEFL iBT full mock test', hint: 'The full 4-section practice exam', href: null },
      { id: 'toefl-mini-test', label: 'TOEFL mini mock', hint: 'A short timed practice set', href: null },
    ],
  },
  {
    group: 'activities',
    title: 'Learning Activities',
    blurb: 'Games that build vocabulary, grammar and memory.',
    destinations: [
      { id: 'games', label: 'Learning games', hint: 'Eight short curriculum games', href: null },
      { id: 'brain-lounge', label: 'The Brain Lounge', hint: 'Arcade games for logic and reflexes', href: null },
    ],
  },
  {
    group: 'science',
    title: 'Science Laboratory',
    blurb: 'Experiments and interactive science exhibits.',
    destinations: [
      { id: 'science-lab', label: 'Science lab', hint: 'Experiments and 3D studios', href: './subjects/science.html' },
      { id: 'virtual-science-lab', label: 'Virtual science laboratory', hint: 'Hands-on simulated lab', href: './subjects/virtual-science-laboratory.html' },
    ],
  },
  {
    group: 'reading',
    title: 'Reading Materials',
    blurb: 'The reading room, books and printable handouts.',
    destinations: [
      { id: 'library', label: 'Reading room', hint: 'Books with interactive workbooks', href: null },
      { id: 'resources', label: 'Resource library', hint: 'Printable handouts and packs', href: null },
    ],
  },
];

/** Which card (if any) owns an SPA route. External static pages never map. */
export function studentRouteGroup(routeId: string): StudentToolGroup | null {
  for (const card of STUDENT_CARDS) {
    if (card.destinations.some((d) => d.href === null && d.id === routeId)) return card.group;
  }
  return null;
}

/**
 * True when this id is a regular-site SPA route. This is route recognition,
 * not an authorization decision: role checks live in simpleModeCatalog.ts and
 * the existing page-level gates still apply. The legacy name is retained for
 * compatibility with the original internal `student-mode` identifiers.
 */
export function isStudentRoute(routeId: string): boolean {
  return routeId === TEACHER_COMMAND_CENTER_ROUTE || Boolean(findPage(routeId));
}

/** Every regular-site SPA destination, for teacher Focus Mode choices. Static
 *  HTML destinations are intentionally not hash routes and live in the
 *  simpleModeCatalog inventory instead. */
export function studentSpaDestinations(): StudentDestination[] {
  return SITE_PAGES.map((page) => ({
    id: page.id,
    label: page.title,
    hint: page.blurb,
    href: null,
  }));
}

/**
 * The interface mode the visitor starts in when they have not made an
 * explicit choice: authenticated, verified student accounts get Simple Mode
 * automatically; teachers, admins, guests and pending-teacher accounts see
 * the standard website.
 */
export function defaultModeForSession(session: RestoredSession | null | undefined): StudentModeChoice {
  if (
    session
    && session.idToken
    && session.emailVerified
    && session.role === 'student'
    && !session.isRevokedTeacher
    && !isAwaitingTeacherVerification(session)
  ) return 'student';
  return 'standard';
}

/* ── Teacher-managed configuration ──────────────────────────────── */

export interface StudentModeTeacherConfig {
  updatedAt: number;
  updatedBy: string | null;
  /** Which tool groups students may open. */
  tools: Record<StudentToolGroup, boolean>;
  /** SPA route ids that always open in Focus Mode for students. */
  focusRequired: string[];
}

export function defaultTeacherConfig(): StudentModeTeacherConfig {
  return {
    updatedAt: 0,
    updatedBy: null,
    tools: { lessons: true, assignments: true, activities: true, science: true, reading: true },
    focusRequired: [],
  };
}

function isFocusRequiredList(raw: unknown): raw is string[] {
  return Array.isArray(raw) && raw.every((item) => typeof item === 'string');
}

/** Repair any stored/garbage value into a complete config (never throws). */
export function normalizeTeacherConfig(raw: unknown): StudentModeTeacherConfig {
  const base = defaultTeacherConfig();
  if (!raw || typeof raw !== 'object') return base;
  const source = raw as Partial<StudentModeTeacherConfig>;
  const tools = { ...base.tools };
  if (source.tools && typeof source.tools === 'object') {
    for (const group of STUDENT_TOOL_GROUPS) {
      const value = (source.tools as Record<string, unknown>)[group];
      if (typeof value === 'boolean') tools[group] = value;
    }
  }
  const focusRequired = isFocusRequiredList(source.focusRequired)
    ? Array.from(new Set(source.focusRequired.filter((id) => typeof id === 'string' && id.length > 0 && id.length <= 80)))
    : base.focusRequired;
  return {
    updatedAt: typeof source.updatedAt === 'number' && Number.isFinite(source.updatedAt) ? source.updatedAt : 0,
    updatedBy: typeof source.updatedBy === 'string' ? source.updatedBy : null,
    tools,
    focusRequired,
  };
}

/** Merge a partial update over a config (pure; used before persisting). */
export function updateTeacherConfig(
  current: StudentModeTeacherConfig,
  patch: {
    tools?: Partial<Record<StudentToolGroup, boolean>>;
    focusRequired?: string[];
  },
): StudentModeTeacherConfig {
  const tools = patch.tools ? { ...current.tools, ...patch.tools } : current.tools;
  const focusRequired = patch.focusRequired
    ? Array.from(new Set(patch.focusRequired.filter((id) => typeof id === 'string' && id.length > 0 && id.length <= 80)))
    : current.focusRequired;
  return { ...current, tools, focusRequired };
}

/** Storage is optional (jsdom tests pass a stub; production uses localStorage). */
export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function readTeacherConfig(storage?: StorageLike): StudentModeTeacherConfig {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
  if (!store) return defaultTeacherConfig();
  try {
    const raw = store.getItem(STUDENT_TEACHER_CONFIG_KEY);
    return raw ? normalizeTeacherConfig(JSON.parse(raw)) : defaultTeacherConfig();
  } catch {
    return defaultTeacherConfig();
  }
}

/**
 * Persist the teacher configuration. ONLY a verified teacher or a site admin
 * may write it — a student account or a guest is refused. Server-side teacher
 * content stays gated by the existing Firestore rules; this setting only
 * trims what the simplified interface offers.
 */
export function writeTeacherConfig(
  session: RestoredSession | null | undefined,
  config: StudentModeTeacherConfig,
  storage?: StorageLike,
): { ok: boolean; reason?: 'forbidden' } {
  const verifiedTeacher = hasVerifiedTeacherAccess(session) && !session?.isRevokedTeacher;
  if (!verifiedTeacher && !session?.isAdmin) return { ok: false, reason: 'forbidden' };
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
  if (!store) return { ok: false, reason: 'forbidden' };
  try {
    const next: StudentModeTeacherConfig = {
      ...config,
      updatedAt: Date.now(),
      updatedBy: session?.email ?? null,
    };
    store.setItem(STUDENT_TEACHER_CONFIG_KEY, JSON.stringify(next));
    return { ok: true };
  } catch {
    return { ok: false, reason: 'forbidden' };
  }
}

/** True when the student must open `routeId` inside Focus Mode. */
export function isFocusRequired(config: StudentModeTeacherConfig, routeId: string): boolean {
  return config.focusRequired.includes(routeId);
}

/** True when a student may open this route given the teacher configuration. */
export function canStudentOpenRoute(config: StudentModeTeacherConfig, routeId: string): boolean {
  const group = studentRouteGroup(routeId);
  return group !== null && config.tools[group];
}

/* ── Explicit mode preference ───────────────────────────────── */

export interface StoredModePreference {
  mode: StudentModeChoice;
  at: number;
}

export function readModePreference(storage?: StorageLike): StudentModeChoice | null {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
  if (!store) return null;
  try {
    const raw = store.getItem(STUDENT_MODE_PREF_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredModePreference>;
    return parsed.mode === 'student' || parsed.mode === 'standard' ? parsed.mode : null;
  } catch {
    return null;
  }
}

export function writeModePreference(mode: StudentModeChoice, storage?: StorageLike): void {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
  if (!store) return;
  try {
    store.setItem(STUDENT_MODE_PREF_KEY, JSON.stringify({ mode, at: Date.now() } satisfies StoredModePreference));
  } catch {
    /* private mode — the choice lasts for the session only */
  }
}

/** Announce a Simple Mode change so the provider and other tabs re-sync. */
export function emitStudentModeChange(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(STUDENT_MODE_EVENT));
}

/** Ask the provider to enter Simple Mode (used by the navbar account menu). */
export function requestStudentMode(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(STUDENT_MODE_REQUEST_EVENT));
}
