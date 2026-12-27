/*
 * Copyright © 2026 CMCKHMER.
 * All rights reserved.
 * No use, reproduction, redistribution, or adaptation of this project content
 * is permitted without the express written permission of the copyright owner.
 */

/*
 * Simple Mode shell — the simplified, distraction-free interface.
 *
 * It renders the site's EXISTING lazy page components inside a calm frame:
 * no 3D navigation sphere, no ticker, no particles, no floating panels — the
 * decorative layer is simply not mounted while Simple Mode is on, which is
 * also the biggest performance win on classroom devices. All access gates of
 * the embedded components keep working (role checks, member gating, teacher
 * keys), because the very same components render here as everywhere else.
 *
 * Three views:
 *   Dashboard  — welcome header, Continue learning, Upcoming assignments,
 *                learning resource grid and the My Progress overview;
 *   Page view  — one permitted SPA page with a "Dashboard" button;
 *   Focus view — one activity only, with Back / Exit Focus Mode.
 *
 * Navigation is a slim, collapsible sidebar (a drawer on small screens). The
 * dashboard keeps its quick shortcuts, while “All site pages” opens the full
 * role-filtered regular-site directory. In Focus Mode the whole sidebar is gone.
 *
 * Teachers (verified teacher or admin) additionally get a configuration
 * panel to switch tool groups on/off and require Focus Mode for assigned
 * activities. Writes go through writeTeacherConfig, which refuses everyone
 * else.
 */

import { Suspense, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  ClipboardList,
  Compass,
  Flame,
  FlaskConical,
  Focus as FocusIcon,
  Gamepad2,
  Home,
  Library,
  Lock,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Rocket,
  Settings,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { ThemeToggle } from '../components/ThemeToggle';
import { LanguageToggle } from '../components/LanguageToggle';
import { LANG_EXCLUDED_PAGES, useSiteLangState, type SiteLang } from '../lib/siteLanguage';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { SpinLogo } from '../components/SpinLogo';
import { requestAuth } from '../lib/authPrompt';
import { useProgress } from '../hooks/useProgress';
import type { RestoredSession } from '../lib/firebaseAuth';
import { useStudentMode } from './StudentModeContext';
import {
  emitStudentModeChange,
  isFocusRequired,
  STUDENT_CARDS,
  studentRouteGroup,
  studentSpaDestinations,
  toolGroupLabel,
  updateTeacherConfig,
  writeTeacherConfig,
  type StudentDashboardCard,
  type StudentDestination,
  type StudentModeTeacherConfig,
  type StudentToolGroup,
} from './studentMode';
import { findPage, PAGE_GROUPS } from '../lib/sitePages';
import { PAGE_ICONS } from '../components/pageIcons';
import {
  canOpenSimpleModeDestination,
  canOpenSimpleModeRoute,
  getSimpleModeDestination,
  isSimpleModeSpaRoute,
  simpleModeAccountStatus,
  simpleModeCapabilities,
  simpleModeDestinationsForSession,
  type SimpleModeAccessOverrides,
  type SimpleModeAccountStatus,
  type SimpleModeDestination,
} from './simpleModeCatalog';
import './student-mode.css';

export interface StudentModeShellProps {
  /** Current SPA route id ('home' or a SITE_PAGES id). */
  route: string;
  /** Renders an existing page body — provided by App.tsx (same lazy chunks). */
  renderRoute: (id: string) => ReactNode;
  /** The site's existing hash navigation. */
  openPage: (id: string) => void;
  /** Active educator from the secondary member-auth flow. Firebase teacher
   *  status is still derived from the existing session in the catalog. */
  memberTeacher?: boolean;
  /** Open the site's existing Star Atlas overlay without leaving Simple Mode. */
  onOpenAtlas?: () => void;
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

/** Sidebar labels — the seven entry points of the learning menu. Each one
 *  opens exactly what the matching dashboard card offers; nothing new is
 *  reachable from here. */
const NAV_LABELS: Record<StudentToolGroup, string> = {
  lessons: 'My Lessons',
  assignments: 'Assignments',
  activities: 'Learning Activities',
  science: 'Science Laboratory',
  reading: 'Reading Library',
};

const CARD_BY_GROUP = Object.fromEntries(
  STUDENT_CARDS.map((card) => [card.group, card]),
) as Record<StudentToolGroup, StudentDashboardCard>;

function firstNameOf(displayName: string | undefined, email: string | undefined): string {
  const name = displayName && !displayName.includes('@') ? displayName : email?.split('@')[0] ?? '';
  return name.split(' ')[0];
}

/** Avatar initials from the real account name (guests get a neutral glyph). */
function initialsOf(displayName: string | undefined, email: string | undefined): string {
  const name = displayName && !displayName.includes('@') ? displayName : email?.split('@')[0] ?? '';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : '';
  return (first + last).toUpperCase() || 'S';
}

/** Today's date for the welcome header (real clock, locale of the site). */
function todayLabel(lang: SiteLang): string {
  try {
    return new Intl.DateTimeFormat(lang === 'km' ? 'km-KH' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
  } catch {
    return '';
  }
}

/** Honour the OS "reduce motion" setting for programmatic scrolling too. */
function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Honest activity status, derived ONLY from the real progress store:
 *  completed activities, pages already opened, everything else not started.
 *  Nothing is inferred or fabricated. */
type ActivityStatus = 'completed' | 'in-progress' | 'not-started';

const STATUS_LABEL: Record<ActivityStatus, string> = {
  'completed': 'Completed',
  'in-progress': 'In progress',
  'not-started': 'Not started',
};

/** Attention order: what the student can act on now comes first. */
const STATUS_ORDER: Record<ActivityStatus, number> = {
  'in-progress': 0,
  'not-started': 1,
  'completed': 2,
};

function statusOf(id: string, seen: ReadonlySet<string>, completed: ReadonlySet<string>): ActivityStatus {
  if (completed.has(id)) return 'completed';
  if (seen.has(id)) return 'in-progress';
  return 'not-started';
}

/** Relative "last activity" wording from the real lastSeen timestamp. */
function relativeTime(at: number): string {
  const minutes = Math.round((Date.now() - at) / 60000);
  if (!Number.isFinite(minutes)) return '';
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  return 'a while ago';
}

export function StudentModeShell({ route, renderRoute, openPage, memberTeacher = false, onOpenAtlas }: StudentModeShellProps) {
  const sm = useStudentMode();
  const progress = useProgress();
  const [siteLang] = useSiteLangState();
  const [rail, setRail] = useState(false); // desktop: collapse the sidebar to icons
  const [drawer, setDrawer] = useState(false); // small screens: navigation drawer
  const [settingsOpen, setSettingsOpen] = useState(false); // teachers only: settings view
  const [directoryOpen, setDirectoryOpen] = useState(false); // full regular-site directory
  const [showAllAchievements, setShowAllAchievements] = useState(false);

  const active = Boolean(sm?.active);
  const focus = Boolean(sm?.focus);
  const focusRoute = sm?.focusRoute ?? null;
  const teacherConfig = sm?.teacherConfig;

  // Teacher-assigned Focus Mode: deep links to a focus-required activity
  // open straight into Focus Mode — unless the student just deliberately
  // left Focus Mode for this same activity (no exit trap). Role checks are
  // applied here as well as when the page is rendered.
  useEffect(() => {
    if (!sm || !active || focus || !teacherConfig) return;
    if (sm.focusExitedFor === route) return;
    const allowed = route !== 'home'
      && isSimpleModeSpaRoute(route)
      && canOpenSimpleModeRoute(route, sm.session, { memberTeacher });
    if (allowed && isFocusRequired(teacherConfig, route)) sm.enterFocus(route);
  }, [sm, active, focus, route, teacherConfig, memberTeacher]);

  // A focus route can outlive an account/role change in another tab. Never
  // render that stale route with the previous privileges.
  useEffect(() => {
    if (!sm || !active || !focus || !focusRoute) return;
    if (!canOpenSimpleModeRoute(focusRoute, sm.session, { memberTeacher })) sm.exitFocus();
  }, [sm, active, focus, focusRoute, memberTeacher]);

  // Escape always leaves Focus Mode (an essential, always-available control),
  // and closes the navigation drawer.
  useEffect(() => {
    if (!sm) return;
    if (!focus && !drawer) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (focus) sm.exitFocus();
        else setDrawer(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sm, focus, drawer]);

  // The provider decides auto/exit behaviour; the shell only renders.
  if (!sm || !active) return null;

  const { exitFocus, exitToStandard, session, isTeacher } = sm;
  const activeConfig = sm.teacherConfig;
  const accessOverrides: SimpleModeAccessOverrides = { memberTeacher };
  const capabilities = simpleModeCapabilities(session, accessOverrides);
  const accountStatus = simpleModeAccountStatus(session, accessOverrides);
  const availableDestinations = simpleModeDestinationsForSession(session, accessOverrides);

  const isAuthed = Boolean(session);
  const greeting = firstNameOf(session?.displayName, session?.email);

  // Every regular SPA route is recognized. Only teacher/admin destinations
  // are blocked for the wrong role; public/member pages still use their own
  // existing authentication gates.
  const routeBlocked = route !== 'home' && (
    capabilities.platformLocked
    || !isSimpleModeSpaRoute(route)
    || !canOpenSimpleModeRoute(route, session, accessOverrides)
  );
  const openRouteId = route !== 'home' && !routeBlocked ? route : null;

  const closeDrawer = () => setDrawer(false);
  const openDashboard = () => {
    closeDrawer();
    setDirectoryOpen(false);
    setSettingsOpen(false);
    openPage('home');
  };
  const openDirectory = () => {
    closeDrawer();
    setSettingsOpen(false);
    setDirectoryOpen(true);
    if (route !== 'home') openPage('home');
  };

  const openDestination = (destination: StudentDestination) => {
    closeDrawer();
    setDirectoryOpen(false);
    const catalogDestination = getSimpleModeDestination(destination.id);
    if (!catalogDestination || !canOpenSimpleModeDestination(catalogDestination, session, accessOverrides)) return;
    if (destination.href) {
      // Existing static page (science lab…): the browser takes over, Simple
      // Mode resumes when the visitor comes back to the app.
      window.location.assign(destination.href);
      return;
    }
    if (!canOpenSimpleModeRoute(destination.id, session, accessOverrides)) return;
    if (isFocusRequired(activeConfig, destination.id)) {
      sm.enterFocus(destination.id);
      openPage(destination.id);
      return;
    }
    openPage(destination.id);
  };

  const openSiteDestination = (destination: SimpleModeDestination) => {
    closeDrawer();
    setDirectoryOpen(false);
    if (!canOpenSimpleModeDestination(destination, session, accessOverrides)) return;
    if (destination.kind === 'static') {
      if (destination.href) window.location.assign(destination.href);
      return;
    }
    if (isFocusRequired(activeConfig, destination.id)) {
      sm.enterFocus(destination.id);
    }
    openPage(destination.id);
  };

  // "My Progress" in the learning menu: land on the dashboard, then bring the
  // progress overview into view.
  const goToProgress = () => {
    closeDrawer();
    setDirectoryOpen(false);
    setSettingsOpen(false);
    const wasHome = route === 'home';
    if (!wasHome) openPage('home');
    const delay = wasHome ? 0 : 120;
    window.setTimeout(() => {
      document.getElementById('student-progress')?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start',
      });
    }, delay);
  };

  // Continue learning uses real navigation history, filtered by the current
  // role rather than by the old student-only destination list.
  const recents = (progress?.recents ?? []).filter((recent) =>
    isSimpleModeSpaRoute(recent.id) && canOpenSimpleModeRoute(recent.id, session, accessOverrides));

  // Real "explored" hint for a resource card: how many of its SPA areas the
  // student has already opened (from the existing progress store).
  const seen = new Set(progress?.state.seen ?? []);
  const completedSet = new Set(progress?.state.completed ?? []);
  const exploredOf = (card: StudentDashboardCard): { visited: number; total: number } | null => {
    const spa = card.destinations.filter((d) => d.href === null);
    if (!progress || spa.length === 0) return null;
    const visited = spa.filter((d) => seen.has(d.id)).length;
    return visited > 0 ? { visited, total: spa.length } : null;
  };

  /* ── Focus Mode: only the current learning activity ─────────────── */
  if (focus && focusRoute && canOpenSimpleModeRoute(focusRoute, session, accessOverrides)) {
    const title = getSimpleModeDestination(focusRoute)?.title ?? findPage(focusRoute)?.title ?? 'Learning activity';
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

  /* ── Simple Mode dashboard / page view ─────────────────────────────── */
  const assignmentsCard = CARD_BY_GROUP.assignments;
  const assignmentsEnabled = activeConfig.tools.assignments;

  return (
    <div className="cmc-student-root" data-student-mode="true" data-rail={rail ? 'on' : 'off'}>
      {/* ── Slim learning menu (collapsible rail; drawer on small screens) ── */}
      <aside
        className={`cmc-student-sidebar${drawer ? ' cmc-student-sidebar--open' : ''}`}
        aria-label="Student navigation"
      >
        <div className="cmc-student-sidebar-head">
          <span className="cmc-student-sidebar-title">
            <BookOpen aria-hidden="true" />
            <span className="cmc-student-navlabel">Learning menu</span>
          </span>
          <button
            type="button"
            className="cmc-student-iconbtn cmc-student-sidebar-close"
            aria-label="Close navigation"
            onClick={closeDrawer}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        <nav className="cmc-student-nav" aria-label="Learning areas">
          <button
            type="button"
            className={`cmc-student-navitem${route === 'home' ? ' cmc-student-navitem--active' : ''}`}
            aria-current={route === 'home' ? 'page' : undefined}
            title="Home"
            onClick={openDashboard}
          >
            <Home aria-hidden="true" />
            <span className="cmc-student-navlabel">Home</span>
          </button>
          <button
            type="button"
            className={`cmc-student-navitem${directoryOpen ? ' cmc-student-navitem--active' : ''}`}
            aria-current={directoryOpen ? 'page' : undefined}
            title="All site pages"
            onClick={openDirectory}
          >
            <Compass aria-hidden="true" />
            <span className="cmc-student-navlabel">All site pages</span>
          </button>
          {STUDENT_CARDS.map((card) => {
            const Icon = CARD_ICONS[card.group];
            const enabled = activeConfig.tools[card.group];
            const primary = card.destinations[0];
            const navActive = enabled && primary.href === null && openRouteId === primary.id;
            return (
              <button
                key={card.group}
                type="button"
                className={`cmc-student-navitem${navActive ? ' cmc-student-navitem--active' : ''}${enabled ? '' : ' cmc-student-navitem--off'}`}
                aria-current={navActive ? 'page' : undefined}
                aria-disabled={enabled ? undefined : 'true'}
                title={enabled ? NAV_LABELS[card.group] : `${NAV_LABELS[card.group]} — your teacher has turned this off for now`}
                onClick={() => { if (enabled) openDestination(primary); }}
              >
                <Icon aria-hidden="true" />
                <span className="cmc-student-navlabel">{NAV_LABELS[card.group]}</span>
                {!enabled && <Lock aria-hidden="true" className="cmc-student-navlock" />}
              </button>
            );
          })}
          <button
            type="button"
            className="cmc-student-navitem"
            title="My Progress"
            onClick={goToProgress}
          >
            <TrendingUp aria-hidden="true" />
            <span className="cmc-student-navlabel">My Progress</span>
          </button>
          {isTeacher && (
            <button
              type="button"
              className={`cmc-student-navitem${settingsOpen ? ' cmc-student-navitem--active' : ''}`}
              aria-current={settingsOpen ? 'page' : undefined}
              title="Simple Mode settings — teachers only"
              onClick={() => { closeDrawer(); setDirectoryOpen(false); setSettingsOpen(true); if (openRouteId) openPage('home'); }}
            >
              <Settings aria-hidden="true" />
              <span className="cmc-student-navlabel">Settings</span>
            </button>
          )}
        </nav>
        <p className="cmc-student-sidebar-foot">Simple Mode — a quiet place to learn.</p>
      </aside>
      {drawer && (
        <button
          type="button"
          className="cmc-student-scrim"
          aria-label="Close navigation"
          onClick={closeDrawer}
        />
      )}

      <div className="cmc-student-frame">
        {/* Slim top bar: menu toggles, identity, theme, mode switch */}
        <header className="cmc-student-topbar">
          <button
            type="button"
            className="cmc-student-iconbtn cmc-student-topbar-menu"
            aria-label="Open navigation"
            aria-expanded={drawer}
            onClick={() => setDrawer(true)}
          >
            <Menu aria-hidden="true" />
          </button>
          <button
            type="button"
            className="cmc-student-iconbtn cmc-student-topbar-railbtn"
            aria-label={rail ? 'Expand navigation' : 'Collapse navigation'}
            aria-expanded={!rail}
            onClick={() => setRail((v) => !v)}
          >
            {rail ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="cmc-student-brand"
            onClick={openDashboard}
            aria-label="Simple Mode dashboard"
          >
            <span className="cmc-student-brand-logo"><SpinLogo size={30} /></span>
            CMC Simple
          </button>
          <span className="cmc-student-topbar-spacer" />
          {openRouteId && (
            <button
              type="button"
              className="cmc-student-btn"
              onClick={openDashboard}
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
          {isTeacher && (
            <button
              type="button"
              className="cmc-student-iconbtn cmc-student-topbar-settings"
              aria-label="Simple Mode settings"
              title="Simple Mode settings — teachers only"
              aria-expanded={settingsOpen}
              onClick={() => { setDrawer(false); setDirectoryOpen(false); setSettingsOpen(true); if (openRouteId) openPage('home'); }}
            >
              <Settings aria-hidden="true" />
            </button>
          )}
          {onOpenAtlas && (
            <button type="button" className="cmc-student-btn" onClick={onOpenAtlas} title="Browse the regular-site Star Atlas">
              <Compass aria-hidden="true" />
              Star Atlas
            </button>
          )}
          <span className="cmc-student-topbar-lang">
            <LanguageToggle hidden={openRouteId !== null && LANG_EXCLUDED_PAGES.has(openRouteId)} />
          </span>
          <ThemeToggle />
          <button type="button" className="cmc-student-btn" onClick={exitToStandard} title="Back to the full website">
            Standard Mode
          </button>
        </header>

        <main className={openRouteId ? 'cmc-student-main' : 'cmc-student-main cmc-student-main--dash'}>
          {routeBlocked ? (
            <SimpleModeLocked route={route} session={session} overrides={accessOverrides} />
          ) : directoryOpen && route === 'home' ? (
            <SimpleModeDirectory
              destinations={availableDestinations}
              onOpen={openSiteDestination}
              onDashboard={openDashboard}
            />
          ) : settingsOpen && isTeacher && !openRouteId ? (
            /* ── Settings view (teachers only) — relocated from the dashboard ── */
            <section className="cmc-student-settings" aria-label="Simple Mode settings">
              <div className="cmc-student-settings-head">
                <button type="button" className="cmc-student-btn" onClick={openDashboard}>
                  <ArrowLeft aria-hidden="true" />
                  Dashboard
                </button>
                <div>
                  <p className="cmc-student-eyebrow">Teachers only · verified staff</p>
                  <h1 className="cmc-student-page-title">Settings</h1>
                  <p className="cmc-student-page-sub">
                    Control the dashboard shortcuts and Focus Mode assignments on this device.
                    The full-site directory and every underlying page still follow each account&rsquo;s role.
                  </p>
                </div>
              </div>
              <StudentModeTeacherPanel />
            </section>
          ) : openRouteId ? (
            /* One permitted learning page, embedded from the existing app */
            <>
              <h1 className="cmc-student-page-title">{getSimpleModeDestination(openRouteId)?.title ?? findPage(openRouteId)?.title ?? 'Learning activity'}</h1>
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
            <div className="cmc-student-dash">
              {/* Compact personalised welcome */}
              <section className="cmc-student-welcome cmc-student-area-welcome" aria-label="Welcome">
                <div className="cmc-student-welcome-identity">
                  {isAuthed && (
                    <span className="cmc-student-welcome-avatar" aria-hidden="true">{initialsOf(session?.displayName, session?.email)}</span>
                  )}
                  <div className="cmc-student-welcome-text">
                    <h1>{isAuthed ? `Welcome back${greeting ? `, ${greeting}` : ''}` : 'Welcome to Simple Mode'}</h1>
                    <p>Everything you need for today&rsquo;s learning — nothing you don&rsquo;t.</p>
                    {todayLabel(siteLang) && <span className="cmc-student-welcome-date">{todayLabel(siteLang)}</span>}
                  </div>
                </div>
                {progress && (
                  <div className="cmc-student-welcome-strip">
                    <span className="cmc-student-chip cmc-student-chip--streak"><Flame aria-hidden="true" />{progress.streak}-day streak</span>
                    <span className="cmc-student-chip cmc-student-chip--level"><TrendingUp aria-hidden="true" />Level {progress.level.level} · {progress.level.title}</span>
                    <span className="cmc-student-chip"><Sparkles aria-hidden="true" />{progress.state.xp} XP</span>
                  </div>
                )}
              </section>

              <SimpleModeAccessCard status={accountStatus} onBrowse={openDirectory} />

              {/* Continue Learning — the primary card of the dashboard. Real
                  history only: the most recent page becomes the featured card,
                  the rest stay as compact rows; with no history yet, an honest
                  "Start Learning" state takes its place. */}
              <section className="cmc-student-section cmc-student-area-continue" aria-label="Continue learning">
                <header className="cmc-student-section-head">
                  <p className="cmc-student-eyebrow">Jump back in</p>
                  <h2>Continue learning</h2>
                </header>
                <div className="cmc-student-continue">
                  {recents.length > 0 ? (
                    <>
                      {(() => {
                        const featured = recents[0];
                        const group = studentRouteGroup(featured.id) ?? 'lessons';
                        const status = statusOf(featured.id, seen, completedSet);
                        const when = relativeTime(featured.at);
                        return (
                          <article
                            key={featured.id}
                            className={`cmc-student-featured cmc-student-featured--${group}`}
                            aria-label={`Continue learning: ${featured.page?.title ?? featured.id}`}
                          >
                            <span className="cmc-student-featured-icon"><Play aria-hidden="true" /></span>
                            <div className="cmc-student-featured-body">
                              <span className="cmc-student-featured-subject">{toolGroupLabel(group)}</span>
                              <h3>{featured.page?.title ?? featured.id}</h3>
                              <p className="cmc-student-featured-meta">
                                {status === 'completed'
                                  ? 'Completed — revisit anytime'
                                  : 'In progress — pick up where you left off'}
                                {when && ` · Last opened ${when}`}
                              </p>
                            </div>
                            <button
                              type="button"
                              className="cmc-student-btn cmc-student-btn--primary cmc-student-featured-action"
                              onClick={() => { closeDrawer(); openPage(featured.id); }}
                            >
                              <Play aria-hidden="true" />
                              {status === 'completed' ? 'Learn again' : 'Resume Learning'}
                            </button>
                          </article>
                        );
                      })()}
                      {recents.slice(1).map((recent) => {
                        const recentStatus = statusOf(recent.id, seen, completedSet);
                        const when = relativeTime(recent.at);
                        return (
                          <button
                            key={recent.id}
                            type="button"
                            className={`cmc-student-continue-card cmc-student-continue-card--${studentRouteGroup(recent.id) ?? 'lessons'}`}
                            onClick={() => { closeDrawer(); openPage(recent.id); }}
                          >
                            <span className="cmc-student-continue-icon"><Play aria-hidden="true" /></span>
                            <span className="cmc-student-continue-body">
                              <b>{recent.page?.title ?? recent.id}</b>
                              <small>
                                {recentStatus === 'completed' ? 'Completed' : 'Recently opened'}
                                {when && ` · ${when}`}
                              </small>
                            </span>
                            <span className="cmc-student-continue-pill">Resume</span>
                          </button>
                        );
                      })}
                    </>
                  ) : (
                    <>
                      {(() => {
                        const starter = CARD_BY_GROUP.lessons.destinations[0];
                        if (!starter) return null;
                        return (
                          <article
                            className="cmc-student-featured cmc-student-featured--lessons cmc-student-featured--start"
                            aria-label="Start learning"
                          >
                            <span className="cmc-student-featured-icon"><Rocket aria-hidden="true" /></span>
                            <div className="cmc-student-featured-body">
                              <span className="cmc-student-featured-subject">{CARD_BY_GROUP.lessons.title}</span>
                              <h3>Start your learning journey</h3>
                              <p className="cmc-student-featured-meta">{starter.hint} — your progress saves automatically.</p>
                            </div>
                            <button
                              type="button"
                              className="cmc-student-btn cmc-student-btn--primary cmc-student-featured-action"
                              onClick={() => openDestination(starter)}
                            >
                              <Play aria-hidden="true" />
                              Start Learning
                            </button>
                          </article>
                        );
                      })()}
                      {CARD_BY_GROUP.lessons.destinations.slice(1, 2).map((destination) => (
                        <button
                          key={destination.id}
                          type="button"
                          className="cmc-student-continue-card cmc-student-continue-card--lessons"
                          onClick={() => openDestination(destination)}
                        >
                          <span className="cmc-student-continue-icon"><Play aria-hidden="true" /></span>
                          <span className="cmc-student-continue-body">
                            <b>{destination.label}</b>
                            <small>{destination.hint}</small>
                          </span>
                          <span className="cmc-student-continue-pill">Start</span>
                        </button>
                      ))}
                    </>
                  )}
                </div>
              </section>

              {/* My assignments — the real assignment destinations with honest
                  status badges derived from the progress store (completed /
                  opened / not started). No due dates are shown because the
                  existing system carries none for these destinations. */}
              <section className="cmc-student-section cmc-student-area-assign" aria-label="My Assignments">
                <header className="cmc-student-section-head">
                  <p className="cmc-student-eyebrow">Upcoming</p>
                  <h2>My assignments</h2>
                </header>
                <div className="cmc-student-assign">
                  {assignmentsEnabled ? (
                    assignmentsCard.destinations
                      .map((destination) => ({ destination, status: statusOf(destination.id, seen, completedSet) }))
                      .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status])
                      .map(({ destination, status }) => (
                        <button
                          key={destination.id}
                          type="button"
                          className="cmc-student-assign-row"
                          onClick={() => openDestination(destination)}
                        >
                          <span className="cmc-student-assign-icon"><ClipboardList aria-hidden="true" /></span>
                          <span className="cmc-student-assign-body">
                            <b>{destination.label}</b>
                            <small>{destination.hint}</small>
                          </span>
                          <span className={`cmc-student-status cmc-student-status--${status}`}>{STATUS_LABEL[status]}</span>
                          <span className="cmc-student-assign-action">
                            {status === 'completed' ? 'Review' : status === 'in-progress' ? 'Resume' : 'Open'}
                            <ChevronRight aria-hidden="true" />
                          </span>
                        </button>
                      ))
                  ) : (
                    <p className="cmc-student-offnote">
                      <Lock aria-hidden="true" />
                      Your teacher has turned assignments off for now.
                    </p>
                  )}
                </div>
              </section>

              {/* Streamlined learning resource grid */}
              <section className="cmc-student-section cmc-student-area-resources" aria-label="Learning resources">
                <header className="cmc-student-section-head">
                  <p className="cmc-student-eyebrow">Everything in one place</p>
                  <h2>Learning resources</h2>
                </header>
                <div className="cmc-student-resources">
                  {STUDENT_CARDS.filter((card) => card.group !== 'assignments').map((card) => {
                    const Icon = CARD_ICONS[card.group];
                    const enabled = activeConfig.tools[card.group];
                    const explored = exploredOf(card);
                    return (
                      <article
                        key={card.group}
                        className={`cmc-student-card cmc-student-card--${card.group}${enabled ? '' : ' cmc-student-card-disabled'}`}
                        aria-label={card.title}
                      >
                        <div className="cmc-student-card-head">
                          <span className="cmc-student-card-icon"><Icon aria-hidden="true" /></span>
                          <div className="cmc-student-card-heading">
                            <h3>{card.title}</h3>
                            <p className="cmc-student-card-blurb">{card.blurb}</p>
                          </div>
                        </div>
                        <div className="cmc-student-card-list">
                          {!enabled && (
                            <p className="cmc-student-offnote">
                              <Lock aria-hidden="true" />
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
                        {enabled && explored && (
                          <p className="cmc-student-card-progress">
                            <TrendingUp aria-hidden="true" />
                            {explored.visited} of {explored.total} areas explored
                            <span className="cmc-student-card-bar" aria-hidden="true"><i style={{ width: `${Math.round((explored.visited / explored.total) * 100)}%` }} /></span>
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>

              {/* Compact progress overview — the student's own real record */}
              <section id="student-progress" className="cmc-student-section cmc-student-area-progress" aria-label="My Progress">
                <header className="cmc-student-section-head">
                  <p className="cmc-student-eyebrow">Your learning record</p>
                  <h2>My progress</h2>
                </header>
                {progress ? (
                  <div className="cmc-student-progress-card">
                    <div className="cmc-student-progress-top">
                      <span className="cmc-student-level-badge">
                        <Trophy aria-hidden="true" />
                        Level {progress.level.level}
                      </span>
                      <div className="cmc-student-progress-meta">
                        <b>{progress.level.title}</b>
                        <span>
                          {progress.state.xp} XP
                          {Number.isFinite(progress.level.ceiling)
                            ? ` · next level at ${progress.level.ceiling} XP`
                            : ' · top level reached'}
                        </span>
                      </div>
                    </div>
                    <div
                      className="cmc-student-xpbar"
                      role="progressbar"
                      aria-label={`Level ${progress.level.level} progress`}
                      aria-valuemin={progress.level.floor}
                      aria-valuemax={Number.isFinite(progress.level.ceiling) ? progress.level.ceiling : progress.level.floor + 1}
                      aria-valuenow={progress.state.xp}
                      aria-valuetext={Number.isFinite(progress.level.ceiling)
                        ? `${progress.state.xp} of ${progress.level.ceiling} XP for the next level`
                        : `${progress.state.xp} XP — highest level reached`}
                    >
                      <span style={{ width: `${Math.round(progress.level.progress * 100)}%` }} />
                    </div>
                    <div className="cmc-student-progress-stats">
                      <div className="cmc-student-stat"><b>{progress.streak}</b><span>day streak</span></div>
                      <div className="cmc-student-stat"><b>{progress.state.completed.length}</b><span>activities completed</span></div>
                      <div className="cmc-student-stat"><b>{progress.state.seen.length}</b><span>areas explored</span></div>
                      <div className="cmc-student-stat"><b>{progress.state.xp}</b><span>XP earned</span></div>
                    </div>
                    <div className="cmc-student-achv">
                      <h3><Sparkles aria-hidden="true" />Achievements</h3>
                      {progress.earned.length > 0 ? (
                        <>
                          {/* The three most recent badges lead; the rest are one
                              click away — everything stays real data. */}
                          <ul className="cmc-student-achv-list">
                            {(showAllAchievements ? progress.earned : progress.earned.slice(-3)).map((achievement) => {
                              const Icon = ACHIEVEMENT_ICONS[achievement.icon] ?? Sparkles;
                              return (
                                <li key={achievement.id} className="cmc-student-achv-badge">
                                  <Icon aria-hidden="true" />
                                  <span className="cmc-student-achv-name">{achievement.title}</span>
                                  <span className="cmc-student-achv-desc">{achievement.hint}</span>
                                </li>
                              );
                            })}
                          </ul>
                          {progress.earned.length > 3 && (
                            <button
                              type="button"
                              className="cmc-student-achv-toggle"
                              aria-expanded={showAllAchievements}
                              onClick={() => setShowAllAchievements((v) => !v)}
                            >
                              {showAllAchievements
                                ? 'Show recent achievements only'
                                : `View all achievements (${progress.earned.length})`}
                            </button>
                          )}
                        </>
                      ) : (
                        <p className="cmc-student-offnote">
                          No achievements yet — finish an activity to earn your first badge.
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="cmc-student-offnote">Progress appears here once you start learning.</p>
                )}
              </section>

              {!isAuthed && (
                <p className="cmc-student-signin-hint">
                  <button
                    type="button"
                    className="cmc-student-btn"
                    onClick={() => requestAuth({ mode: 'sign-up', contextPrompt: 'Sign in to keep your streak, scores and assignments together.' })}
                  >
                    Sign in to save your learning
                  </button>
                </p>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

const ACCESS_LABELS: Record<SimpleModeDestination['access'], string> = {
  public: 'Public',
  member: 'Members',
  teacher: 'Teachers',
  admin: 'Admin',
};

/** The complete regular-site directory, grouped exactly like SITE_PAGES. */
function SimpleModeDirectory({
  destinations,
  onOpen,
  onDashboard,
}: {
  destinations: readonly SimpleModeDestination[];
  onOpen: (destination: SimpleModeDestination) => void;
  onDashboard: () => void;
}) {
  return (
    <div className="cmc-student-dash cmc-student-directory-view">
      <section className="cmc-student-section cmc-student-directory-intro" aria-label="All site pages">
        <div className="cmc-student-section-head">
          <div>
            <p className="cmc-student-eyebrow">Regular site · your privileges</p>
            <h1 className="cmc-student-page-title">All site pages</h1>
            <p className="cmc-student-page-sub">
              The same destinations as Standard Mode, filtered by your account. Public and member pages keep their existing sign-in and download rules.
            </p>
          </div>
          <button type="button" className="cmc-student-btn" onClick={onDashboard}>
            <ArrowLeft aria-hidden="true" />
            Dashboard
          </button>
        </div>
      </section>
      {PAGE_GROUPS.map((group) => {
        const groupDestinations = destinations.filter((destination) => destination.group === group.id);
        if (groupDestinations.length === 0) return null;
        return (
          <section key={group.id} className="cmc-student-section cmc-student-directory-group" aria-label={`${group.title} destinations`}>
            <header className="cmc-student-section-head">
              <p className="cmc-student-eyebrow">{group.hint}</p>
              <h2>{group.title}</h2>
            </header>
            <div className="cmc-student-directory-grid">
              {groupDestinations.map((destination) => {
                const Icon = PAGE_ICONS[destination.icon] ?? BookOpen;
                return (
                  <button
                    key={destination.id}
                    type="button"
                    className="cmc-student-directory-item"
                    data-simple-mode-destination={destination.id}
                    aria-label={`Open ${destination.title}`}
                    onClick={() => onOpen(destination)}
                  >
                    <span className="cmc-student-directory-item-icon"><Icon aria-hidden="true" /></span>
                    <span className="cmc-student-directory-item-body">
                      <span className="cmc-student-directory-item-title">
                        {destination.title}
                        {(destination.badge || destination.access !== 'public') && (
                          <span className={`cmc-student-access-badge cmc-student-access-badge--${destination.access}`}>
                            {destination.badge ?? ACCESS_LABELS[destination.access]}
                          </span>
                        )}
                      </span>
                      <small>{destination.blurb}</small>
                    </span>
                    {destination.kind === 'static'
                      ? <ArrowUpRight aria-hidden="true" />
                      : <ChevronRight aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
      {destinations.length === 0 && (
        <p className="cmc-student-offnote">No destinations are available for this account status.</p>
      )}
    </div>
  );
}

/** Make the account's actual privileges visible, especially for general users. */
function SimpleModeAccessCard({ status, onBrowse }: { status: SimpleModeAccountStatus; onBrowse: () => void }) {
  return (
    <section className="cmc-student-section cmc-student-access-card" aria-label="Your access" data-testid="simple-mode-access-status">
      <div className="cmc-student-access-card-head">
        <div>
          <p className="cmc-student-eyebrow">Account &amp; privileges</p>
          <h2>{status.title}</h2>
        </div>
        <span className="cmc-student-access-badge cmc-student-access-badge--account">{status.label}</span>
      </div>
      <p className="cmc-student-access-card-description">{status.description}</p>
      <ul className="cmc-student-access-card-list">
        {status.privileges.map((privilege) => <li key={privilege}>{privilege}</li>)}
      </ul>
      <button type="button" className="cmc-student-btn" onClick={onBrowse}>
        <Compass aria-hidden="true" />
        Browse all site pages
      </button>
    </section>
  );
}

/** A role-aware locked state for direct hash links. In particular, the admin
 *  and teacher render callbacks are never invoked for an unauthorized role. */
function SimpleModeLocked({
  route,
  session,
  overrides,
}: {
  route: string;
  session: RestoredSession | null;
  overrides: SimpleModeAccessOverrides;
}) {
  const destination = getSimpleModeDestination(route);
  const capabilities = simpleModeCapabilities(session, overrides);
  const adminArea = destination?.access === 'admin';
  const teacherArea = destination?.access === 'teacher';
  let title = 'Page unavailable in Simple Mode';
  let description = 'This destination is not available in the current interface. Return to Standard Mode or choose another page.';

  if (capabilities.pending) {
    title = 'Teacher verification pending';
    description = 'Teacher accounts have no platform access until their email or admin approval is verified.';
  } else if (capabilities.revoked && teacherArea) {
    title = 'Teacher access was revoked';
    description = 'Your teacher privileges were revoked. Student/general-user content and the existing account rules remain unchanged.';
  } else if (adminArea) {
    title = 'Admin access required';
    description = 'This area is restricted to site administrators. No admin content has been rendered for your account.';
  } else if (teacherArea) {
    title = 'Verified teacher access required';
    description = session?.accountType === 'user'
      ? 'Your general-user account has the same privileges as a student account on the main site. Teacher-only areas stay locked.'
      : session
        ? 'Your current account keeps student-accessible content and downloads; verified teacher areas stay locked.'
        : 'Sign in with a verified teacher account to open this teacher-only area.';
  }

  const openAuth = () => requestAuth({
    mode: session ? 'sign-in' : 'sign-up',
    contextPrompt: title,
  });
  return (
    <section className="cmc-student-locked" role="status" data-testid="simple-mode-route-locked">
      <span className="cmc-student-locked-icon"><Lock aria-hidden="true" /></span>
      <p className="cmc-student-eyebrow">{adminArea ? 'Admin only' : teacherArea ? 'Teacher only' : 'Simple Mode'}</p>
      <h1 className="cmc-student-page-title">{title}</h1>
      <p className="cmc-student-page-sub">{description}</p>
      <button type="button" className="cmc-student-btn cmc-student-btn--primary" onClick={openAuth}>
        {session ? 'View account / sign in' : 'Sign in or create an account'}
      </button>
    </section>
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
    <section className="cmc-student-teacher" aria-label="Simple Mode teacher settings">
      <h2><ShieldCheck aria-hidden="true" />Simple Mode settings</h2>
      <p>
        Choose what students see in Simple Mode on this device. Access to the full pages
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
      <div className="cmc-student-teacher-row cmc-student-teacher-row--open">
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
              <FocusIcon aria-hidden="true" className="cmc-student-focus-chip-icon" />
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
