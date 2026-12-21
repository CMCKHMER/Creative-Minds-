/*
 * Copyright © 2026 CMCKHMER.
 * All rights reserved.
 * No use, reproduction, redistribution, or adaptation of this project content
 * is permitted without the express written permission of the copyright owner.
 */

/*
 * Simple Mode state provider.
 *
 * Owns three interface states and the switches between them:
 *   1. Standard Website Mode  — the existing shell, untouched;
 *   2. Simple Mode           — the simplified student interface;
 *   3. Focus Mode             — one activity inside Simple Mode.
 *
 * Rules implemented here:
 *  - A verified, signed-in student account starts in Simple Mode UNLESS they
 *    (or someone on this device) explicitly chose Standard Mode before — the
 *    explicit choice always wins, so nobody is trapped in either interface.
 *  - Switching modes never touches progress, assignments or auth: those live
 *    in their own stores (localStorage `cmc-progress-v1`, Firestore) and the
 *    hash router keeps working, so the current page survives a mode change.
 *  - Teacher configuration re-reads on change events so tabs stay in sync.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useFirebaseAuth } from '../hooks/useFirebaseAuth';
import {
  emitStudentModeChange,
  defaultModeForSession,
  readModePreference,
  readTeacherConfig,
  STUDENT_MODE_EVENT,
  STUDENT_MODE_PREF_KEY,
  STUDENT_MODE_REQUEST_EVENT,
  STUDENT_TEACHER_CONFIG_KEY,
  writeModePreference,
  type StudentModeChoice,
  type StudentModeTeacherConfig,
} from './studentMode';

export interface StudentModeContextValue {
  /** True once the auth state has been read from storage (no flicker decisions before that). */
  ready: boolean;
  /** True when the simplified student interface is active. */
  active: boolean;
  /** True while Focus Mode is on (only meaningful when `active`). */
  focus: boolean;
  /** The SPA route id shown inside Focus Mode. */
  focusRoute: string | null;
  /** The route the student explicitly left Focus Mode for — auto-focus
   *  stays off for it until a different activity is opened. */
  focusExitedFor: string | null;
  /** What the visitor picked explicitly, or null while following the default. */
  choice: StudentModeChoice | null;
  session: ReturnType<typeof useFirebaseAuth>['session'];
  /** The signed-in account is a verified student (auto Simple Mode eligible). */
  isStudentAccount: boolean;
  /** Verified teacher or site admin — allowed to edit the teacher configuration. */
  isTeacher: boolean;
  /** Current teacher-managed configuration (re-read on change events). */
  teacherConfig: StudentModeTeacherConfig;
  enterStudentMode: () => void;
  exitToStandard: () => void;
  enterFocus: (routeId: string) => void;
  exitFocus: () => void;
}

const StudentModeContext = createContext<StudentModeContextValue | null>(null);

export function StudentModeProvider({ children }: { children: ReactNode }) {
  const auth = useFirebaseAuth();
  const [choice, setChoice] = useState<StudentModeChoice | null>(() => readModePreference());
  const [focus, setFocus] = useState(false);
  const [focusRoute, setFocusRoute] = useState<string | null>(null);
  const [focusExitedFor, setFocusExitedFor] = useState<string | null>(null);
  const [teacherConfig, setTeacherConfig] = useState<StudentModeTeacherConfig>(() => readTeacherConfig());

  // While no explicit choice exists, follow the account: a verified student
  // signs in → Simple Mode; the account signs out or changes → back to the
  // standard website. The existing role system decides, nothing is invented.
  const autoMode = auth.hydrated ? defaultModeForSession(auth.session) : 'standard';
  const mode: StudentModeChoice = choice ?? autoMode;
  const active = mode === 'student';

  // Re-evaluate when auth state or the stored choice changes (sign-in/out,
  // account-type confirmation, another tab editing the preference).
  useEffect(() => {
    setChoice(readModePreference());
  }, [auth.hydrated, auth.session]);

  // Cross-tab + same-app sync: another tab changed the choice or the teacher
  // configuration; this tab follows without a reload.
  useEffect(() => {
    const sync = () => {
      setChoice(readModePreference());
      setTeacherConfig(readTeacherConfig());
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === STUDENT_MODE_PREF_KEY || event.key === STUDENT_TEACHER_CONFIG_KEY) sync();
    };
    window.addEventListener(STUDENT_MODE_EVENT, sync);
    window.addEventListener('storage', onStorage);
    window.addEventListener('cmc-auth-changed', sync);
    return () => {
      window.removeEventListener(STUDENT_MODE_EVENT, sync);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('cmc-auth-changed', sync);
    };
  }, []);

  const enterStudentMode = useCallback(() => {
    writeModePreference('student');
    setChoice('student');
    // Focus is a layer inside Simple Mode; entering Simple Mode never
    // interrupts a running activity on purpose, so focus state is kept.
    emitStudentModeChange();
  }, []);

  // The navbar account menu asks to enter Simple Mode.
  useEffect(() => {
    const onRequest = () => enterStudentMode();
    window.addEventListener(STUDENT_MODE_REQUEST_EVENT, onRequest);
    return () => window.removeEventListener(STUDENT_MODE_REQUEST_EVENT, onRequest);
  }, [enterStudentMode]);

  const exitToStandard = useCallback(() => {
    writeModePreference('standard');
    setChoice('standard');
    setFocus(false);
    setFocusRoute(null);
    emitStudentModeChange();
  }, []);

  const enterFocus = useCallback((routeId: string) => {
    setFocusRoute(routeId);
    setFocus(true);
    setFocusExitedFor(null);
    emitStudentModeChange();
  }, []);

  const exitFocus = useCallback(() => {
    setFocus(false);
    setFocusRoute(null);
    // Remember where the student chose to leave Focus Mode, so the teacher
    // requirement does not snap them straight back in (a different activity
    // still opens in Focus Mode as assigned).
    setFocusExitedFor(focusRoute);
    emitStudentModeChange();
  }, [focusRoute]);

  const isStudentAccount = Boolean(
    auth.hydrated
    && auth.session
    && auth.session.emailVerified
    && auth.session.role === 'student'
    && !auth.session.isPendingTeacher
    && !auth.session.isRevokedTeacher,
  );
  // A restored session can contain stale legacy flags. Never let those flags
  // re-enable teacher settings after an explicit revocation.
  const isTeacher = Boolean(
    auth.hydrated
    && !auth.session?.isRevokedTeacher
    && (auth.isTeacher || auth.isAdmin),
  );

  const value = useMemo<StudentModeContextValue>(() => ({
    ready: auth.hydrated,
    active,
    focus,
    focusRoute,
    focusExitedFor,
    choice,
    session: auth.session,
    isStudentAccount,
    isTeacher,
    teacherConfig,
    enterStudentMode,
    exitToStandard,
    enterFocus,
    exitFocus,
  }), [auth.hydrated, auth.session, active, focus, focusRoute, focusExitedFor, choice, isStudentAccount, isTeacher, teacherConfig, enterStudentMode, exitToStandard, enterFocus, exitFocus]);

  return <StudentModeContext.Provider value={value}>{children}</StudentModeContext.Provider>;
}

/** Null outside the provider (tests, standalone previews). */
export function useStudentMode(): StudentModeContextValue | null {
  return useContext(StudentModeContext);
}
