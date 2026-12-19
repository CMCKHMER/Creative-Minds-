/*
 * Copyright © 2026 CMCKHMER.
 * All rights reserved.
 * No use, reproduction, redistribution, or adaptation of this project content
 * is permitted without the express written permission of the copyright owner.
 */

/*
 * Student Mode shell — the simplified, distraction-free interface.
 *
 * It renders the site's EXISTING lazy page components inside a plain frame:
 * no 3D navigation sphere, no ticker, no particles, no floating panels — the
 * decorative layer is simply not mounted while Student Mode is on, which is
 * also the biggest performance win on classroom devices. All access gates of
 * the embedded components keep working (role checks, member gating, teacher
 * keys), because the very same components render here as everywhere else.
 *
 * Three views:
 *   Dashboard  — the six learning cards + My Progress;
 *   Page view  — one permitted SPA page with a "Dashboard" button;
 *   Focus view — one activity only, with Back / Exit Focus Mode.
 *
 * Teachers (verified teacher or admin) additionally get a configuration
 * panel to switch tool groups on/off and require Focus Mode for assigned
 * activities. Writes go through writeTeacherConfig, which refuses everyone
 * else.
 */

import { lazy, Suspense, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  ClipboardList,
  Compass,
  Flame,
  FlaskConical,
  Focus as FocusIcon,
  Gamepad2,
  Library,
  Lock,
  Rocket,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import { ThemeToggle } from '../components/ThemeToggle';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { AUTH_PROMPT_EVENT } from '../lib/authPrompt';
import { useProgress } from '../hooks/useProgress';
import { useStudentMode } from './StudentModeContext';
import {
  emitStudentModeChange,
  isFocusRequired,
  isStudentRoute,
  STUDENT_CARDS,
  studentSpaDestinations,
  toolGroupLabel,
  updateTeacherConfig,
  writeTeacherConfig,
  type StudentDestination,
  type StudentModeTeacherConfig,
  type StudentToolGroup,
} from './studentMode';
import { findPage } from '../lib/sitePages';
import './student-mode.css';

/* The teacher sign-in modal: the student dashboard embeds the same gated
 * components as the standard site, so the same auth prompt must be reachable
 * here (locked cards inside kid-grades, mini mock, … call requestAuth()). */
const TeacherPassModal = lazy(() => import('../components/TeacherPassModal').then((m) => ({ default: m.TeacherPassModal })));

export interface StudentModeShellProps {
  /** Current SPA route id ('home' or a SITE_PAGES id). */
  route: string;
  /** Renders an existing page body — provided by App.tsx (same lazy chunks). */
  renderRoute: (id: string) => ReactNode;
  /** The site's existing hash navigation. */
  openPage: (id: string) => void;
}

const CARD_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  lessons: BookOpen,
  assignments: ClipboardList,
  activities: Gamepad2,
  science: FlaskConical,
  reading: Library,
  progress: TrendingUp,
};

const ACHIEVEMENT_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  sparkles: Sparkles,
  compass: Compass,
  flame: Flame,
  rocket: Rocket,
  trophy: Trophy,
  book: BookOpen,
};

function firstNameOf(displayName: string | undefined, email: string | undefined): string {
  const name = displayName && !displayName.includes('@') ? displayName : email?.split('@')[0] ?? '';
  return name.split(' ')[0];
}

export function StudentModeShell({ route, renderRoute, openPage }: StudentModeShellProps) {
  const sm = useStudentMode();
  const progress = useProgress();
  const [progressOpen, setProgressOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const active = Boolean(sm?.active);
  const focus = Boolean(sm?.focus);
  const focusRoute = sm?.focusRoute ?? null;
  const teacherConfig = sm?.teacherConfig;

  // Teacher-assigned Focus Mode: deep links to a focus-required activity
  // open straight into Focus Mode — unless the student just deliberately
  // left Focus Mode for this same activity (no exit trap).
  useEffect(() => {
    if (!sm || !active || focus || !teacherConfig) return;
    if (sm.focusExitedFor === route) return;
    if (route !== 'home' && isStudentRoute(route) && isFocusRequired(teacherConfig, route)) sm.enterFocus(route);
  }, [sm, active, focus, route, teacherConfig]);

  // Escape always leaves Focus Mode (an essential, always-available control).
  useEffect(() => {
    if (!sm || !focus) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') sm.exitFocus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sm, focus]);

  // Locked content inside the embedded pages asks for sign-in through the
  // site-wide auth prompt event; show the same modal here.
  useEffect(() => {
    if (!active) return;
    const handler = () => setAuthOpen(true);
    window.addEventListener(AUTH_PROMPT_EVENT, handler as EventListener);
    return () => window.removeEventListener(AUTH_PROMPT_EVENT, handler as EventListener);
  }, [active]);

  // The provider decides auto/exit behaviour; the shell only renders.
  if (!sm || !active) return null;

  const { exitFocus, exitToStandard, session, isTeacher } = sm;
  const activeConfig = sm.teacherConfig;

  const isAuthed = Boolean(session);
  const greeting = firstNameOf(session?.displayName, session?.email);

  // A hash pointing outside the student allowlist (teacher pages, marketing
  // pages, …) shows the dashboard with a notice instead of the page.
  const routeBlocked = route !== 'home' && !isStudentRoute(route);
  const openRouteId = route !== 'home' && !routeBlocked && isStudentRoute(route) ? route : null;

  const openDestination = (destination: StudentDestination) => {
    if (destination.href) {
      // Existing static page (science lab…): the browser takes over, Student
      // Mode resumes when the visitor comes back to the app.
      window.location.assign(destination.href);
      return;
    }
    if (isFocusRequired(activeConfig, destination.id)) {
      sm.enterFocus(destination.id);
      openPage(destination.id);
      return;
    }
    setProgressOpen(false);
    openPage(destination.id);
  };

  /* ── Focus Mode: only the current learning activity ─────────────── */
  if (focus && focusRoute) {
    const title = findPage(focusRoute)?.title ?? 'Learning activity';
    return (
      <div className="cmc-student-root cmc-student-focus-root" data-student-focus="true">
        <div className="cmc-student-focusbar" role="region" aria-label="Focus mode controls">
          <button type="button" className="cmc-student-btn" onClick={() => { exitFocus(); openPage('home'); }}>
            <ArrowLeft aria-hidden="true" />
            Back
          </button>
          <span className="cmc-student-focusbar-title">{title}</span>
          <span className="cmc-student-focusbar-tag">Focus</span>
          <button type="button" className="cmc-student-btn cmc-student-btn--primary" onClick={exitFocus}>
            <FocusIcon aria-hidden="true" />
            Exit Focus Mode
          </button>
        </div>
        <main className="cmc-student-main" aria-label={title}>
          <ErrorBoundary variant="silent" label="student-focus-embed">
            <Suspense fallback={<div className="cmc-student-embed-loading">Loading your activity…</div>}>
              {renderRoute(focusRoute)}
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    );
  }

  /* ── Student Mode dashboard / page view ─────────────────────────────── */
  return (
    <div className="cmc-student-root" data-student-mode="true">
      {/* Simple, traditional top navigation */}
      <header className="cmc-student-topbar">
        <button
          type="button"
          className="cmc-student-brand"
          onClick={() => { setProgressOpen(false); openPage('home'); }}
          aria-label="Student dashboard"
        >
          <BookOpen aria-hidden="true" />
          CMC Student
        </button>
        <span className="cmc-student-topbar-spacer" />
        {openRouteId && (
          <button
            type="button"
            className="cmc-student-btn"
            onClick={() => { setProgressOpen(false); openPage('home'); }}
            data-testid="student-dashboard-btn"
          >
            <ArrowLeft aria-hidden="true" />
            Dashboard
          </button>
        )}
        {openRouteId && (
          <button
            type="button"
            className="cmc-student-btn"
            onClick={() => sm.enterFocus(openRouteId)}
            title="Hide everything except this activity"
            data-testid="student-focus-enter"
          >
            <FocusIcon aria-hidden="true" />
            Focus
          </button>
        )}
        <ThemeToggle />
        <button type="button" className="cmc-student-btn" onClick={exitToStandard} title="Back to the full website">
          Standard Mode
        </button>
      </header>

      <main className="cmc-student-main">
        {routeBlocked && (
          <div className="cmc-student-notice" role="status">
            <Lock aria-hidden="true" />
            <span>
              That section is not part of Student Mode. Choose one of the cards below —
              everything in the full website is still there in Standard Mode.
            </span>
          </div>
        )}

        {openRouteId ? (
          /* One permitted learning page, embedded from the existing app */
          <>
            <h1 className="cmc-student-page-title">{findPage(openRouteId)?.title ?? 'Learning activity'}</h1>
            <p className="cmc-student-page-sub">Use the Dashboard button above to switch activities.</p>
            <div className="cmc-student-embed">
              <ErrorBoundary variant="silent" label="student-page-embed">
                <Suspense fallback={<div className="cmc-student-embed-loading">Loading…</div>}>
                  {renderRoute(openRouteId)}
                </Suspense>
              </ErrorBoundary>
            </div>
          </>
        ) : (
          /* ── Dashboard ── */
          <>
            <section className="cmc-student-hero" aria-label="Welcome">
              <h1>{isAuthed ? `Welcome back${greeting ? `, ${greeting}` : ''}` : 'Welcome to Student Mode'}</h1>
              <p>A quiet place to learn: lessons, assignments, activities, reading and your progress.</p>
              {progress && (
                <div className="cmc-student-hero-strip">
                  <span className="cmc-student-chip"><Flame aria-hidden="true" />{progress.streak}-day streak</span>
                  <span className="cmc-student-chip"><TrendingUp aria-hidden="true" />Level {progress.level.level} · {progress.level.title}</span>
                  <span className="cmc-student-chip"><Sparkles aria-hidden="true" />{progress.state.xp} XP</span>
                </div>
              )}
            </section>

            <div className="cmc-student-grid">
              {STUDENT_CARDS.map((card) => {
                const Icon = CARD_ICONS[card.group];
                const enabled = activeConfig.tools[card.group];
                return (
                  <section key={card.group} className={`cmc-student-card${enabled ? '' : ' cmc-student-card-disabled'}`} aria-label={card.title}>
                    <span className="cmc-student-card-icon"><Icon aria-hidden="true" /></span>
                    <h2>{card.title}</h2>
                    <p className="cmc-student-card-blurb">{card.blurb}</p>
                    <div className="cmc-student-card-list">
                      {!enabled && (
                        <p className="cmc-student-card-blurb">
                          <Lock aria-hidden="true" style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} />
                          Your teacher has turned this off for now.
                        </p>
                      )}
                      {enabled && card.destinations.map((destination) => (
                        <button
                          key={destination.id}
                          type="button"
                          className="cmc-student-card-btn"
                          onClick={() => openDestination(destination)}
                        >
                          <span>
                            {destination.label}
                            <small>{destination.hint}</small>
                          </span>
                          {destination.href
                            ? <ArrowUpRight aria-hidden="true" />
                            : <FocusIcon aria-hidden="true" />}
                        </button>
                      ))}
                    </div>
                  </section>
                );
              })}

              {/* My Progress — the student's own record, always available */}
              <section className="cmc-student-card" aria-label="My Progress">
                <span className="cmc-student-card-icon"><TrendingUp aria-hidden="true" /></span>
                <h2>My Progress</h2>
                <p className="cmc-student-card-blurb">Streak, XP, level and achievements from your learning.</p>
                <div className="cmc-student-card-list">
                  <button type="button" className="cmc-student-card-btn" onClick={() => setProgressOpen((v) => !v)}>
                    <span>{progressOpen ? 'Hide my progress' : 'Show my progress'}</span>
                    <TrendingUp aria-hidden="true" />
                  </button>
                </div>
              </section>
            </div>

            {progressOpen && progress && (
              <section aria-label="My progress details" style={{ marginTop: '1.5rem' }}>
                <div className="cmc-student-progress-grid">
                  <div className="cmc-student-stat"><b>{progress.streak}</b><span>day streak</span></div>
                  <div className="cmc-student-stat"><b>{progress.level.level}</b><span>level · {progress.level.title}</span></div>
                  <div className="cmc-student-stat"><b>{progress.state.xp}</b><span>XP earned</span></div>
                  <div className="cmc-student-stat"><b>{progress.state.completed.length}</b><span>activities completed</span></div>
                </div>
                {progress.earned.length > 0 && (
                  <>
                    <h2 className="cmc-student-page-title" style={{ fontSize: '1.05rem' }}>Achievements</h2>
                    <ul className="cmc-student-achv-list">
                      {progress.earned.map((achievement) => {
                        const Icon = ACHIEVEMENT_ICONS[achievement.icon] ?? Sparkles;
                        return (
                          <li key={achievement.id}>
                            <Icon aria-hidden="true" />
                            <span className="cmc-student-achv-name">{achievement.title}</span>
                            <span className="cmc-student-achv-desc">{achievement.hint}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
                {progress.recents.length > 0 && (
                  <>
                    <h2 className="cmc-student-page-title" style={{ fontSize: '1.05rem', marginTop: '1.25rem' }}>Continue where you left off</h2>
                    <div className="cmc-student-card-list" style={{ maxWidth: '28rem' }}>
                      {progress.recents.map((recent) => (
                        <button
                          key={recent.id}
                          type="button"
                          className="cmc-student-card-btn"
                          onClick={() => { setProgressOpen(false); openPage(recent.id); }}
                        >
                          <span>{recent.page?.title ?? recent.id}</span>
                          <ArrowUpRight aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </section>
            )}

            {/* ── Teacher controls (verified teachers + admins only) ── */}
            {isTeacher && <StudentModeTeacherPanel />}

            {!isAuthed && (
              <p className="cmc-student-page-sub" style={{ marginTop: '1.75rem' }}>
                Sign in from the full website to keep your streak, scores and assignments together.
              </p>
            )}
          </>
        )}
      </main>

      {/* Same account dialog the standard site uses — locked content inside
          the embedded pages can still open it. */}
      {authOpen && (
        <Suspense fallback={null}>
          <TeacherPassModal
            isOpen={authOpen}
            onClose={() => setAuthOpen(false)}
            initialMode="sign-in"
            initialAccountType={null}
            contextPrompt={null}
            returnUrl={null}
          />
        </Suspense>
      )}
    </div>
  );
}

/* ── Teacher configuration panel ──────────────────────────────────────── */

function StudentModeTeacherPanel() {
  const sm = useStudentMode();
  const [draft, setDraft] = useState<StudentModeTeacherConfig | null>(null);
  const [saved, setSaved] = useState(false);

  if (!sm) return null;
  const { teacherConfig, session } = sm;

  // Keep the draft in step with the stored config (other tabs, other edits).
  const current = draft ?? teacherConfig;

  const save = () => {
    const result = writeTeacherConfig(session, current);
    if (result.ok) {
      setDraft(null);
      setSaved(true);
      // The provider (and any other tab) re-reads the stored config on this event.
      emitStudentModeChange();
      window.setTimeout(() => setSaved(false), 2400);
    }
  };

  const destinations = studentSpaDestinations();

  return (
    <section className="cmc-student-teacher" aria-label="Student Mode teacher settings">
      <h2><ShieldCheck aria-hidden="true" />Student Mode settings</h2>
      <p>
        Choose what students see in Student Mode on this device. Access to the full pages
        still follows each student&rsquo;s account — this never unlocks teacher-only areas.
      </p>
      {(Object.keys(teacherConfig.tools) as StudentToolGroup[]).map((group) => (
        <div key={group} className="cmc-student-teacher-row">
          <span>
            {toolGroupLabel(group)}
            <small>Dashboard card students can open</small>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={current.tools[group]}
            aria-label={`${toolGroupLabel(group)} available to students`}
            className="cmc-student-switch"
            onClick={() => { setSaved(false); setDraft(updateTeacherConfig(current, { tools: { [group]: !current.tools[group] } })); }}
          />
        </div>
      ))}
      <div className="cmc-student-teacher-row" style={{ borderTop: 0 }}>
        <span>
          Focus Mode for assigned activities
          <small>Open these straight in Focus Mode — nothing else on screen</small>
        </span>
      </div>
      <div className="cmc-student-focus-chips">
        {destinations.map((destination) => {
          const required = current.focusRequired.includes(destination.id);
          return (
            <button
              key={destination.id}
              type="button"
              className="cmc-student-focus-chip"
              aria-pressed={required}
              onClick={() => {
                setSaved(false);
                setDraft(updateTeacherConfig(current, {
                  focusRequired: required
                    ? current.focusRequired.filter((id) => id !== destination.id)
                    : [...current.focusRequired, destination.id],
                }));
              }}
            >
              <FocusIcon aria-hidden="true" style={{ width: '0.8rem', height: '0.8rem' }} />
              {destination.label}
            </button>
          );
        })}
      </div>
      <div className="cmc-student-teacher-links">
        <button type="button" className="cmc-student-btn cmc-student-btn--primary" onClick={save}>
          Save settings
        </button>
        <button
          type="button"
          className="cmc-student-btn"
          onClick={() => sm.exitToStandard()}
          title="Monitor results with the standard site's teacher dashboards"
        >
          <Users aria-hidden="true" />
          Monitor in Standard Mode
        </button>
      </div>
      {saved && <p className="cmc-student-teacher-saved" role="status">Saved. Students see the new selection right away.</p>}
    </section>
  );
}
