import { connectCoreKnowledge } from './lib/coreKnowledge';
import { SiteLanguageController } from './components/SiteLanguageController';
import type { CoreAccess, DecisionContext, SurveyBearing } from './lib/coreDecision';
import { connectCoreMemory, coreMemory, importStandaloneMemory, memoryOwner } from './lib/coreMemory';
import { reportUniverse, selectUniverseRoute, universeRoute } from './lib/universeInteractions';
/*
 * Copyright © 2026 CMCKHMER.
 * All rights reserved.
 * No use, reproduction, redistribution, or adaptation of this project content
 * is permitted without the express written permission of the copyright owner.
 */

import { Suspense, lazy, memo, useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Navbar } from './components/Navbar';
import WorldExplorer from './components/WorldExplorer';
import { TestThanksOverlay } from './components/TestThanksOverlay';
import { TickerBanner } from './components/TickerBanner';
import { QuickDrawer } from './components/QuickDrawer';
import { Footer } from './components/Footer';
import { NewsPage } from './components/NewsWindow';
import { LazyMount } from './components/LazyMount';
import { ErrorBoundary } from './components/ErrorBoundary';
import { retryImport } from './lib/lazyRetry';
import { Sparkles, ArrowUp } from 'lucide-react';
import { useMemberAuth } from './hooks/useMemberAuth';
import { useFirebaseAuth } from './hooks/useFirebaseAuth';
import { ensureFreshSession, getPendingGoogleRedirect, restoreSession } from './lib/firebaseAuth';
import { AUTH_PROMPT_EVENT, type AuthPromptRequest } from './lib/authPrompt';
import {
  currentRelativeUrl,
  navigateToReturnUrl,
  parseAuthSearch,
  safeReturnUrl,
  sessionSatisfiesAuthRequest,
  stripAuthParams,
  type AuthLinkRequest,
} from './lib/authLinks';
import type { AccountType } from './lib/userProfile';
import { supabase } from './lib/supabase';
import { PendingTeacherGate } from './components/PendingTeacherGate';
import { hasActiveAccount, hasVerifiedTeacherAccess, isAwaitingTeacherVerification } from './lib/gameAccess';
import { SectionDirectory, PageBar, MoreInGroup } from './components/SectionDirectory';
import { GalaxyTransit } from './components/GalaxyTransit';
import { FreeAiChatGate } from './components/FreeAiChatGate';
import { resolveAiEntitlement } from './lib/entitlements';
import { useGalaxyTransit } from './hooks/useGalaxyTransit';
import Phase1NexusHome from './components/Phase1NexusHome';
import { SpotlightCarousel } from './components/SpotlightCarousel';
import { TeacherCommandCenterHandoff } from './components/TeacherCommandCenterHandoff';
import { ProgressProvider, useProgress } from './hooks/useProgress';
import { SPEAKING_PRACTICE } from './lib/coreSearch';
import { EventHorizon } from './components/EventHorizon';
import { DIRECTORY_HASH, findPage, hashKey, isInPageAnchor, KHMER_SUBJECT_PAGES, resolveRoute, TEACHER_COMMAND_CENTER_PAGE, TEACHER_COMMAND_CENTER_ROUTE } from './lib/sitePages';
import { navigateToRegisteredVoicePage } from './lib/voiceCore/registeredRouteNavigation';
import { getWorldPrimaryDestination } from './lib/educationalWorlds';
import type { NexusActionHandler, NexusContextState, NexusDestination } from './lib/voiceCore/nexusBridge';
import type { PortalOrigin } from './lib/portalFlight';
import { postIdFromSearch } from './lib/announcementMedia';
import { StudentModeProvider, useStudentMode } from './student-mode/StudentModeContext';
import { canOpenSimpleModeDestination, getSimpleModeDestination } from './student-mode/simpleModeCatalog';

/**
 * The sections that used to be stacked on the one-page home. Each is now a
 * page of its own (see src/lib/sitePages.ts) and still (a) its own async
 * chunk — the code downloads only when its page is opened, and (b) memoized —
 * App-level state changes (Quick Drawer, modals) do not re-render it.
 * Paired with <LazyMount> in the JSX, which keeps the per-section error
 * boundary and the placeholder that carries the section's anchor id.
 */
/* eslint-disable @typescript-eslint/no-explicit-any -- `pick` projects each
 * module's export; memo() re-wraps it. (ComponentType<any> avoids React's
 * contravariance fight on the generic constraint; every call site passes
 * the same props the statically-imported components were type-checked with
 * before this refactor.)
 *
 * `load` must be the bare import() so retryImport can re-request the same
 * module after a failed download; the export is picked afterwards. */
function lazySection<M>(load: () => Promise<M>, pick: (module: M) => ComponentType<any>) {
  return lazy(() => retryImport(load).then((m) => ({ default: memo(pick(m)) })));
}
/* eslint-enable @typescript-eslint/no-explicit-any */
const AnnouncementBoard = lazySection(() => import('./components/AnnouncementBoard'), (m) => m.AnnouncementBoard);
const BlogSection = lazySection(() => import('./components/BlogSection'), (m) => m.default);
const DailyAssessmentCard = lazySection(() => import('./components/DailyAssessmentCard'), (m) => m.DailyAssessmentCard);
const TOEFLiBTCard = lazySection(() => import('./components/TOEFLiBTCard'), (m) => m.TOEFLiBTCard);
const LMSCard = lazySection(() => import('./components/LMSCard'), (m) => m.LMSCard);
const BiWeekPlannerCard = lazySection(() => import('./components/BiWeekPlannerCard'), (m) => m.BiWeekPlannerCard);
const SocialProof = lazySection(() => import('./components/SocialProof'), (m) => m.SocialProof);
const KidGradeHub = lazySection(() => import('./components/KidGradeHub'), (m) => m.KidGradeHub);
const GEPISecHub = lazySection(() => import('./components/GEPISecHub'), (m) => m.GEPISecHub);
const InteractiveShowcase = lazySection(() => import('./components/InteractiveShowcase'), (m) => m.InteractiveShowcase);
const FeaturesBento = lazySection(() => import('./components/FeaturesBento'), (m) => m.FeaturesBento);
const ToeflJuniorAssessments = lazySection(() => import('./components/ToeflJuniorAssessments'), (m) => m.ToeflJuniorAssessments);
const ResourceLibrary = lazySection(() => import('./components/ResourceLibrary'), (m) => m.ResourceLibrary);
const RoiCalculator = lazySection(() => import('./components/RoiCalculator'), (m) => m.RoiCalculator);
const ComparisonTable = lazySection(() => import('./components/ComparisonTable'), (m) => m.ComparisonTable);
const Testimonials = lazySection(() => import('./components/Testimonials'), (m) => m.Testimonials);
const Pricing = lazySection(() => import('./components/Pricing'), (m) => m.Pricing);
const FaqSection = lazySection(() => import('./components/FaqSection'), (m) => m.FaqSection);
const CtaSection = lazySection(() => import('./components/CtaSection'), (m) => m.CtaSection);

// Lazy-load heavy modals and the games route into separate chunks so they
// don't bloat the initial landing-page download. They load on demand.
// Every chunk import is retried (retryImport) and rendered under its own
// <Suspense> + <ErrorBoundary>, so a slow or failed download can neither
// hold up the first paint nor blank the page.
const TeacherPassModal = lazy(() => retryImport(() => import('./components/TeacherPassModal')).then(m => ({ default: m.TeacherPassModal })));
const StudentDemoModal = lazy(() => retryImport(() => import('./components/StudentDemoModal')).then(m => ({ default: m.StudentDemoModal })));
const BookshelfComingSoonModal = lazy(() =>
  retryImport(() => import('./components/BookshelfComingSoonModal')).then(m => ({
    default: m.BookshelfComingSoonModal,
  })),
);
const MiniMockTest = lazy(() => retryImport(() => import('./components/MiniMockTest')).then(m => ({ default: memo(m.MiniMockTest) })));
const LibraryPage = lazy(() => retryImport(() => import('./components/LibraryPage')).then(m => ({ default: m.LibraryPage })));
const LearningGamesPage = lazy(() => retryImport(() => import('./components/LearningGamesPage')).then(m => ({ default: m.LearningGamesPage })));
const BrainLoungePage = lazy(() => retryImport(() => import('./components/BrainLoungePage')).then(m => ({ default: m.BrainLoungePage })));
const TeacherToolsPage = lazy(() => retryImport(() => import('./components/TeacherTools')).then(m => ({ default: m.TeacherToolsPage })));
const CommandPalette = lazy(() => retryImport(() => import('./components/CommandPalette')).then(m => ({ default: m.CommandPalette })));
const FirebaseDashboard = lazy(() => retryImport(() => import('./components/FirebaseDashboard')).then(m => ({ default: memo(m.FirebaseDashboard) })));
const AdminUsersPanel = lazy(() => retryImport(() => import('./components/AdminUsersPanel')).then(m => ({ default: memo(m.AdminUsersPanel) })));
// Simple Mode shell — lazy: visitors of the standard site never download it.
const StudentModeShell = lazy(() => retryImport(() => import('./student-mode/StudentModeShell')).then(m => ({ default: m.StudentModeShell })));

const HOME_TITLE = typeof document !== 'undefined' ? document.title : '';

interface NavState {
  /** 'home' or the id of a page in SITE_PAGES. */
  route: string;
  /** The hash that produced it — also names an anchor to scroll to. */
  hash: string;
  /** Counts navigations, so the scroll effect runs on every one. */
  tick: number;
}

/**
 * The app shell. Kept thin: it owns the two things that must outlive every
 * page — the progress record (streak / XP / achievements) and the ⌘K palette —
 * and hands the rest to <AppBody>, which is the page itself.
 */
const LEARNING_SURFACE_ROUTES = new Set<string>([
  'toefl-junior-assessments', 'toefl-ibt-mock', 'toefl-mini-test', 'toefl-itp-planner',
  'daily-assessment', 'resources', 'kid-grades', 'gep-isec', 'library',
]);

export function App() {
  return (
    <ProgressProvider>
      {/* Simple Mode sits above the shell but below progress, so the
          dashboard can read the same XP / streak record. Mode switching
          never unmounts this provider — progress and auth survive it. */}
      <StudentModeProvider>
        <AppBody />
      </StudentModeProvider>
    </ProgressProvider>
  );
}

function AppBody() {
  const [quickDrawerOpen, setQuickDrawerOpen] = useState(false);
  const [atlasMode, setAtlasMode] = useState(() => new URLSearchParams(window.location.search).get('atlas') === '1');
  const [paletteOpen, setPaletteOpen] = useState(() => ['core', 'atlas'].some((key) => new URLSearchParams(window.location.search).get(key) === '1'));
  const [nexusDestinations, setNexusDestinations] = useState<readonly NexusDestination[]>([]);
  const [nexusContext, setNexusContext] = useState<NexusContextState>({ destinationId: null, cardOpen: false });
  const nexusActionHandler = useRef<NexusActionHandler | null>(null);
  const registerNexusActionHandler = useCallback((handler: NexusActionHandler) => {
    nexusActionHandler.current = handler;
    return () => { if (nexusActionHandler.current === handler) nexusActionHandler.current = null; };
  }, []);
  const performNexusAction = useCallback((request: Parameters<NexusActionHandler>[0], signal?: AbortSignal) =>
    nexusActionHandler.current?.(request, signal) ?? Promise.resolve(false), []);
  const openCore = useCallback(() => { setAtlasMode(false); setPaletteOpen(true); }, []);
  const openAtlas = useCallback(() => { setAtlasMode(true); setPaletteOpen(true); }, []);
  const closeCore = useCallback(() => setPaletteOpen(false), []);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('core') && !url.searchParams.has('atlas')) return;
    url.searchParams.delete('core');
    url.searchParams.delete('atlas');
    try { window.history.replaceState(window.history.state, '', url.href); } catch { /* The guide still opens. */ }
  }, []);
  const [teacherPassModalOpen, setTeacherPassModalOpen] = useState(false);
  const [studentDemoModalOpen, setStudentDemoModalOpen] = useState(false);
  /** Which bookshelf shelf the hero asked about; null = panel closed. */
  const [bookshelfShelf, setBookshelfShelf] = useState<'pdf' | 'interactive' | null>(null);
  /* The privileged-sector orb answers inside the scene with its own small
     preview bubble; the host-side gated panel was removed with it. */
  const [authInitialMode, setAuthInitialMode] = useState<'sign-up' | 'sign-in'>('sign-up');
  const [authAccountType, setAuthAccountType] = useState<AccountType | null>(null);
  const [authContext, setAuthContext] = useState<string | null>(null);
  const [authReturnUrl, setAuthReturnUrl] = useState<string | null>(null);
  const memberAuth = useMemberAuth();
  // Firebase REST session — used as a fallback for the MiniMockTest
  // access gate when Supabase member-auth is not configured (which is the
  // case for this deployment). Without this, a Firebase-signed-in user
  // sees the misleading "Secure membership is not configured" gate even
  // though they're fully authenticated.
  const firebaseAuth = useFirebaseAuth();
  // Simple Mode — the simplified alternative interface. The provider reads
  // the same session/role system as everything else; when it is active the
  // shell below renders the student dashboard instead of the standard chrome.
  const studentMode = useStudentMode();

  // Which page is open. The hash is the address: `/#pricing` is the Pricing
  // page, `/#games` the Play Lab, no hash (or #top / #sections) the home page.
  const [nav, setNav] = useState<NavState>(() => {
    let hash = typeof window !== 'undefined' ? window.location.hash : '';
    // A shared announcement (`?post=<id>`) opens the Announcements page even
    // when the site that carried the link dropped the `#announcements` part.
    if (!hash && typeof window !== 'undefined' && postIdFromSearch(window.location.search)) {
      hash = '#announcements';
      try { window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${hash}`); } catch { /* the page still opens */ }
    }
    return { route: resolveRoute(hash), hash, tick: 0 };
  });
  const route = nav.route;
  // The Teacher Command Center is a standalone page (public/teacher-command-center.html).
  // `#teacher-command-center` still resolves — the sphere sends visitors here and
  // old bookmarks must keep working — but there is no in-app world: the route
  // hands off to the page below instead of rendering a deck inside the sphere.
  const isTeacherCommandCenter = route === TEACHER_COMMAND_CENTER_ROUTE;
  const page = route === 'home' || isTeacherCommandCenter ? undefined : findPage(route);

  // Capture only after the existing auth providers identify the current account.
  // Firebase and Supabase identifiers occupy distinct namespaces.
  const authSession = firebaseAuth.session;
  // Free.ai chat (owner decision 2026-12-31): open to every signed-in
  // account at 5 questions/day (gate counter); the 'owner' tier keeps
  // a private unlimited version. Entitlement at the mounts below is
  // Pro/owner resolver OR simply signed in — the resolver solely
  // decides the owner's unlimited tier here (the writing/speech
  // coaches keep their own Pro gating in entitlements.ts).
  const freeAiEntitlement = resolveAiEntitlement({
    uid: firebaseAuth.session?.localId,
    isAdmin: firebaseAuth.isAdmin,
  });
  // Fresh Firebase ID token for the Ask AI server proxy (the
  // tamper-proof 5/day cap; functions/lib/freeAiChatProxy.cjs).
  const getFreeAiIdToken = useCallback(async () => {
    const fresh = await ensureFreshSession();
    return fresh?.idToken ?? null;
  }, []);
  const memberUser = memberAuth.session?.user;
  const memoryScope = !firebaseAuth.hydrated ? undefined
    : authSession ? (hasActiveAccount(authSession) && !authSession.isExpired ? memoryOwner('firebase', authSession.localId) : undefined)
    : !memberAuth.sessionReady ? undefined
    : memberUser ? (memberUser.email_confirmed_at ? memoryOwner('supabase', memberUser.id) : undefined) : null;
  useLayoutEffect(connectCoreMemory, []);
  useLayoutEffect(() => {
    coreMemory.setScope(memoryScope);
    importStandaloneMemory();
  }, [memoryScope]);
  useEffect(() => {
    // Hide stale in-memory context immediately on sign-out/account changes,
    // including when a suspended document returns via browser Back.
    const verifyFirebaseOwner = () => {
      const session = restoreSession();
      const owner = session && hasActiveAccount(session) && !session.isExpired ? memoryOwner('firebase', session.localId) : undefined;
      const current = coreMemory.getScope();
      if (current?.startsWith('firebase:') ? current !== owner : Boolean(session)) coreMemory.setScope(undefined);
      else importStandaloneMemory();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key.startsWith('cmc-student-') || event.key === 'cmc-account-type') verifyFirebaseOwner();
    };
    window.addEventListener('cmc-auth-changed', verifyFirebaseOwner);
    window.addEventListener('storage', onStorage);
    window.addEventListener('pageshow', verifyFirebaseOwner);
    return () => {
      window.removeEventListener('cmc-auth-changed', verifyFirebaseOwner);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', verifyFirebaseOwner);
    };
  }, []);
  useEffect(() => { if (route === 'home') coreMemory.arrive('home'); }, [route, memoryScope]);

  // A sphere popup can be raised above the home HUD while selected. Clear that
  // temporary stacking mode whenever another route takes over the world.
  useEffect(() => {
    const app = document.querySelector<HTMLElement>('.cmc-app');
    app?.removeAttribute('data-sphere-panel-open');
    app?.querySelector('.cmc-sphere-environment')?.classList.remove('cmc-sphere-environment--panel-open');
  }, [nav.tick]);

  const openMemberAuth = useCallback((mode: 'sign-up' | 'sign-in' = 'sign-up') => {
    setAuthInitialMode(mode);
    setAuthAccountType(null);
    setAuthContext(null);
    setAuthReturnUrl(null);
    setTeacherPassModalOpen(true);
  }, []);

  const handleMemberSignOut = useCallback(() => {
    void supabase?.auth.signOut();
  }, []);

  // ⌘K / Ctrl-K opens the palette from anywhere. Bare "/" works too — but
  // only when the visitor is not already typing into a field, or every search
  // box on the site would lose its slash key.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = !!target && (
        target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' || target.isContentEditable
      );
      if ((event.key === 'k' || event.key === 'K') && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setAtlasMode(false);
        setPaletteOpen((v) => !v);
        return;
      }
      if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        openCore();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openCore]);

  /** Open a page by its id — the hashchange listener below does the rest. */
  const openPage = useCallback((id: string) => {
    selectUniverseRoute(id);
    window.location.hash = id;
  }, []);

  // Capture ordinary catalog anchors without taking ownership of their navigation.
  useEffect(() => {
    const capture = (event: MouseEvent) => {
      if ((event.type === 'click' && event.button !== 0) || (event.type === 'auxclick' && event.button !== 1)) return;
      const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href]');
      if (!link) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin) return;
      const base = new URL(import.meta.env.BASE_URL, location.href);
      if (url.pathname === base.pathname || url.pathname === new URL('index.html', base).pathname) {
        const key = hashKey(url.hash);
        const id = findPage(key.startsWith('library/') ? 'library' : key)?.id ?? key;
        selectUniverseRoute(id);
      } else if (url.pathname === new URL('teacher-command-center.html', base).pathname) {
        selectUniverseRoute(TEACHER_COMMAND_CENTER_ROUTE);
      } else if (url.pathname === new URL(SPEAKING_PRACTICE.path, base).pathname) {
        selectUniverseRoute(SPEAKING_PRACTICE.id);
      } else if (url.pathname === new URL('toefl-ibt/index.html', base).pathname || url.pathname === new URL('toefl-ibt/', base).pathname) {
        reportUniverse('destination_selected', 'toefl-ibt-exam', 'app');
      }
    };
    document.addEventListener('click', capture, true);
    document.addEventListener('auxclick', capture, true);
    return () => {
      document.removeEventListener('click', capture, true);
      document.removeEventListener('auxclick', capture, true);
    };
  }, []);

  // Report arrival when the route is displayed, not when a flight is queued.
  // These three destination gates already exist; this never sets clearance.
  const arrival = useRef<{ route: string; allowed: boolean; scope: typeof memoryScope } | null>(null);
  useEffect(() => {
    if (!universeRoute(route) || isTeacherCommandCenter) { arrival.current = null; return; }
    if (arrival.current?.route !== route) arrival.current = null;
    const gated = ['lms-workspace', 'toefl-mini-test', 'users-admin'].includes(route);
    if ((gated && !firebaseAuth.hydrated) ||
        ((route === 'lms-workspace' || route === 'toefl-mini-test') && memberAuth.status === 'loading')) return;
    if (isAwaitingTeacherVerification(firebaseAuth.session)) return;
    const allowed = route === 'users-admin' ? firebaseAuth.isAdmin : route === 'toefl-mini-test'
      ? Boolean(firebaseAuth.session || memberAuth.status === 'active') : route === 'lms-workspace'
        ? Boolean((firebaseAuth.isTeacher && firebaseAuth.session) || (memberAuth.status === 'active' && memberAuth.member?.role?.toLowerCase().includes('educat')))
        : true;
    const previous = arrival.current;
    if (previous?.allowed === allowed && previous.scope === memoryScope) return;
    arrival.current = { route, allowed, scope: memoryScope };
    if (allowed && previous?.scope === memoryScope && previous?.allowed === false) reportUniverse('destination_unlocked', route, 'app');
    reportUniverse(allowed ? 'destination_entered' : 'destination_locked', route, 'app');
  }, [route, isTeacherCommandCenter, firebaseAuth.hydrated, firebaseAuth.session, firebaseAuth.isAdmin, firebaseAuth.isTeacher, memberAuth.status, memberAuth.member, memoryScope]);

  const focusOnArrival = useRef<string | null>(null);
  const progress = useProgress();
  const recordDiscovery = progress?.recordDiscovery;
  const { flight, startFlight, cancelFlight } = useGalaxyTransit();
  const flyToPage = useCallback((id: string, title?: string, origin?: PortalOrigin) => {
    const direct = id === TEACHER_COMMAND_CENTER_ROUTE;
    if (id === SPEAKING_PRACTICE.id) {
      startFlight({ route: 'toefl-ibt-mock', title: SPEAKING_PRACTICE.title, origin }, () => { recordDiscovery?.(id); window.location.assign(SPEAKING_PRACTICE.path); });
      return;
    }
    if (Object.prototype.hasOwnProperty.call(KHMER_SUBJECT_PAGES, id)) {
      const subject = KHMER_SUBJECT_PAGES[id];
      startFlight({ route: id, title: title || subject.title, origin }, () => { window.location.assign(subject.href); });
      return;
    }
    const page = findPage(id);
    if (!direct && page?.id !== id) return;
    const label = title || page?.title || 'Teacher System';
    startFlight({ route: id, title: label, origin }, () => {
      if (direct) {
        recordDiscovery?.(id);
        window.location.assign(TEACHER_COMMAND_CENTER_PAGE);
      } else {
        focusOnArrival.current = id;
        window.location.hash = id;
      }
    });
  }, [startFlight, recordDiscovery]);

  // Use the existing hash router for in-app pages and the existing transit handler for registered 3D exhibits.
  const navigateVoiceRoute = useCallback((targetId: string, signal: AbortSignal): Promise<boolean> => {
    if (targetId.startsWith('world-')) {
      if (signal.aborted) return Promise.resolve(false);
      const destination = getWorldPrimaryDestination(targetId.slice('world-'.length));
      if (!destination) return Promise.resolve(false);
      if (Object.prototype.hasOwnProperty.call(KHMER_SUBJECT_PAGES, destination.id)) {
        flyToPage(destination.id, destination.title);
      } else if (destination.kind === 'page') {
        flyToPage(destination.id, destination.title);
      } else {
        window.location.assign(destination.href);
      }
      return Promise.resolve(true);
    }
    if (Object.prototype.hasOwnProperty.call(KHMER_SUBJECT_PAGES, targetId) || targetId === TEACHER_COMMAND_CENTER_ROUTE) {
      if (signal.aborted) return Promise.resolve(false);
      const title = Object.prototype.hasOwnProperty.call(KHMER_SUBJECT_PAGES, targetId)
        ? KHMER_SUBJECT_PAGES[targetId].title : 'Teacher Command Center';
      flyToPage(targetId, title);
      return Promise.resolve(true);
    }
    return navigateToRegisteredVoicePage(targetId, signal, {
      getCurrentRoute: () => resolveRoute(window.location.hash),
      openPage: (routeId) => openPage(routeId === 'home' ? DIRECTORY_HASH : routeId),
    });
  }, [flyToPage, openPage]);

  const [coreDialogueReady, setCoreDialogueReady] = useState(false);
  const [coreDestination, setCoreDestination] = useState<{ route: string; title: string } | null>(null);
  const [coreSurvey, setCoreSurvey] = useState<SurveyBearing | null>(null);
  const memberTeacher = Boolean(memberAuth.status === 'active'
    && memberAuth.member?.role?.toLowerCase().includes('educat'));
  const teacher = Boolean((firebaseAuth.isTeacher && firebaseAuth.session) || memberTeacher);
  const member = Boolean(firebaseAuth.session || memberAuth.status === 'active');
  const account = hasActiveAccount(firebaseAuth.session);
  const planner = hasVerifiedTeacherAccess(firebaseAuth.session);
  const admin = firebaseAuth.isAdmin;
  const classroom = memberAuth.status === 'active' || account ? true : undefined;
  const rolesReady = firebaseAuth.hydrated && (memberAuth.status !== 'loading' || Boolean(firebaseAuth.session));
  const crossings = progress?.horizon.crossings.length;
  const decisionContext = useCallback(async (): Promise<DecisionContext> => {
    const [universeCatalog, coreDecision] = await Promise.all([
      import('./lib/coreUniverseCatalog'),
      import('./lib/coreDecision'),
    ]);
    const access: CoreAccess = isAwaitingTeacherVerification(firebaseAuth.session) ? {}
      : { teacher: rolesReady ? teacher : undefined, member: rolesReady ? member : undefined,
        account: firebaseAuth.hydrated ? account : undefined, planner: firebaseAuth.hydrated ? planner : undefined,
        admin: firebaseAuth.hydrated ? admin : undefined, classroom };
    return { location: route, memory: coreMemory.getSnapshot(), catalog: universeCatalog.readUniverseMemory(),
      access, survey: coreDecision.readCoreSurvey(coreDialogueReady), crossings, now: Date.now() };
  }, [route, firebaseAuth.session, firebaseAuth.hydrated, rolesReady, teacher, member, account, planner, admin, classroom, coreDialogueReady, crossings]);
  const decideSelectedRoute = useCallback(async (id: string) => {
    const [coreDecision, context] = await Promise.all([import('./lib/coreDecision'), decisionContext()]);
    return coreDecision.decideCore(context, { type: 'selected', route: id });
  }, [decisionContext]);
  const showSurvey = useCallback(async ({ ring, signal }: SurveyBearing) => {
    if (route !== 'home' || flight || !coreDialogueReady) return;
    const { readCoreSurvey } = await import('./lib/coreDecision');
    const next = readCoreSurvey()?.signal;
    if (next?.ring === ring && next.signal === signal) setCoreSurvey({ ring, signal });
  }, [route, flight, coreDialogueReady]);
  const markCoreDialogueReady = useCallback(() => setCoreDialogueReady(true), []);
  useEffect(() => connectCoreKnowledge(), []);
  useEffect(() => { if (route !== 'home') { setCoreDestination(null); setCoreSurvey(null); } }, [route]);
  const chooseCoreDestination = useCallback((id: string) => {
    // Keep ordinary app navigation usable without WebGL, from standalone panels, or for Khmer 3D archive exhibits.
    if (Object.prototype.hasOwnProperty.call(KHMER_SUBJECT_PAGES, id)) {
      if (!flight) flyToPage(id);
      return;
    }
    if (route !== 'home' || !coreDialogueReady) { flyToPage(id); return; }
    if (!universeRoute(id) || flight) return;
    const title = findPage(id)?.title ?? (id === SPEAKING_PRACTICE.id ? SPEAKING_PRACTICE.title : 'Teacher System');
    setCoreDestination({ route: id, title });
  }, [route, coreDialogueReady, flight, flyToPage]);

  // Simple Mode's atlas uses the same catalog as its directory. Unauthorized
  // routes go through the hash so the shell can show its locked state; known
  // static destinations keep their existing HTML authentication gates.
  const chooseSimpleModeDestination = useCallback((id: string) => {
    const destination = getSimpleModeDestination(id);
    if (destination && !canOpenSimpleModeDestination(destination, firebaseAuth.session, { memberTeacher })) {
      // Keep unauthorized SPA bodies unmounted and let the shell explain the
      // locked state. Static pages are never handed off without this check.
      openPage(id);
      return;
    }
    // Search and the atlas can name standalone pages too. Preserve their real
    // HTML destination (and its own authentication gate) instead of turning
    // them into in-app hashes that Simple Mode would correctly reject.
    if (destination?.kind === 'static' && destination.href) {
      window.location.assign(destination.href);
      return;
    }
    if (destination) {
      openPage(destination.id);
      return;
    }
    // Compatibility fallback for atlas/voice ids outside the catalog.
    if (id === SPEAKING_PRACTICE.id) {
      window.location.assign(SPEAKING_PRACTICE.path);
      return;
    }
    if (Object.prototype.hasOwnProperty.call(KHMER_SUBJECT_PAGES, id)) {
      window.location.assign(KHMER_SUBJECT_PAGES[id].href);
      return;
    }
    openPage(id);
  }, [firebaseAuth.session, memberTeacher, openPage]);

  const openGamesPage = useCallback(() => openPage('games'), [openPage]);

  // "Back" on a page with its own header: return to the cards on the home
  // page — that is where the visitor chose the page.
  const returnHome = useCallback(() => openPage(DIRECTORY_HASH), [openPage]);

  const handleQuickLinkSelect = useCallback((toolId: string) => {
    if (toolId === 'learning-games') {
      openPage('games');
    } else if (toolId === 'daily-assessment') {
      openPage('daily-assessment');
    } else if (toolId === 'kid-grades' || toolId === 'kid-program') {
      openPage('kid-grades');
    } else if (toolId === 'toefl-assessments') {
      openPage('toefl-junior-assessments');
    } else if (toolId === 'toefl-suite') {
      openPage('toefl-mini-test');
    } else if (toolId === 'toefl-ibt-mock') {
      // The Quick Link declares path '#toefl-ibt-mock' — the full mock-test
      // page, not the generic features page.
      openPage('toefl-ibt-mock');
    } else if (toolId === 'toefl-itp-planner') {
      // Declared path './biweek-planner/' — open the standalone planner hub.
      window.location.assign('./biweek-planner/');
    } else if (toolId === 'worksheet-uploads' || toolId === 'prefix-suffix' || toolId === 'pre-kid' || toolId === 'chinese-language') {
      // Declared path '#resources': printable handouts + the morphology
      // assignment with its teacher key live in the Resource Library vault.
      openPage('resources');
    } else if (toolId === 'auto-grading' || toolId === 'worksheets') {
      openPage('interactive-demo');
    } else if (toolId === 'gep-program' || toolId === 'isec-program') {
      openPage('gep-isec');
    } else if (toolId === 'teacher-tools') {
      openPage('teacher-tools');
    } else if (toolId === 'cm-studio') {
      window.location.assign('./studio/');
    } else if (toolId === 'lms-workspace') {
      openPage('lms-workspace');
    } else if (toolId === 'cambodia-news') {
      openPage('news');
    } else if (toolId === 'brain-lounge') {
      openPage('brain-lounge');
    } else {
      openPage('features');
    }
  }, [openPage]);

  // An anchor inside a page (`#privacy-notice`) does not say which page it
  // belongs to, so the page is written into that history entry: going Back
  // to it later, from anywhere, shows the page it was opened on.
  const routeRef = useRef(route);
  useEffect(() => {
    const syncRoute = () => {
      const hash = window.location.hash;
      let base = routeRef.current;
      if (isInPageAnchor(hash)) {
        const remembered: unknown = window.history.state?.cmcPage;
        if (typeof remembered === 'string' && (remembered === 'home' || remembered === TEACHER_COMMAND_CENTER_ROUTE || findPage(remembered))) {
          base = remembered;
        } else {
          try {
            window.history.replaceState({ ...(window.history.state ?? {}), cmcPage: base }, '');
          } catch {
            /* history unavailable — the anchor still works */
          }
        }
      }
      const next = resolveRoute(hash, base);
      routeRef.current = next;
      setNav((prev) => ({ route: next, hash, tick: prev.tick + 1 }));
    };
    window.addEventListener('hashchange', syncRoute);
    return () => window.removeEventListener('hashchange', syncRoute);
  }, []);

  // Where the window sits after a navigation. Every page opens at its top
  // (main.tsx turns the browser's own scroll restoration off); `#sections`
  // shows the home page at its cards; any other hash that is not a page is an
  // anchor inside the page already open (`#privacy-notice` in the footer).
  // behavior 'instant': the stylesheet sets scroll-behavior: smooth, and a
  // page change must not glide down from wherever the last page was left.
  useLayoutEffect(() => {
    // The command-center route hands off to its own page immediately; scrolling
    // the home page underneath it would only race the navigation.
    if (isTeacherCommandCenter) return;
    const key = hashKey(nav.hash);
    const anchor = key === DIRECTORY_HASH || isInPageAnchor(nav.hash) ? document.getElementById(key) : null;
    if (anchor) {
      anchor.scrollIntoView({ behavior: 'instant', block: 'start' });
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [nav.tick, nav.hash]);

  useLayoutEffect(() => {
    if (focusOnArrival.current !== nav.route) return;
    focusOnArrival.current = null;
    document.querySelector<HTMLElement>('[data-galaxy-arrival]')?.focus({ preventScroll: true });
  }, [nav.route]);

  // The tab title names the page that is open.
  useEffect(() => {
    document.title = isTeacherCommandCenter
      ? 'Teacher Command Center · CMC NEXUS'
      : page ? `${page.title} · CMC NEXUS` : HOME_TITLE;
  }, [isTeacherCommandCenter, page]);

  const pendingAuthRequestRef = useRef<AuthLinkRequest | null>(null);

  // Deep-link support for every locked surface: `?auth=signup|signin|student|
  // teacher|user` opens the account dialog in the right mode, and a validated
  // relative `next=` target is remembered so the visitor lands where they were
  // headed (a hash route inside the SPA, or a static page path). The params are
  // stripped after handling so a refresh does not re-pop the dialog. Visitors
  // who ALREADY hold a fresh, verified session skip straight to the target;
  // an expired 1-hour ID token is refreshed first so we never bounce in a loop
  // between `cmc-auth-gate.js` and the homepage.
  useEffect(() => {
    let cancelled = false;
    try {
      let request = pendingAuthRequestRef.current;
      if (!request) {
        request = parseAuthSearch(window.location.search);
        pendingAuthRequestRef.current = request;
        const cleaned = stripAuthParams(window.location.search);
        if (cleaned !== window.location.search.replace(/^\?/, '')) {
          window.history.replaceState(
            null,
            '',
            window.location.pathname + (cleaned ? `?${cleaned}` : '') + window.location.hash,
          );
        }
      }
      // A full-page Google redirect returns to the same URL, which may not
      // contain ?auth= at all. Reopen the membership dialog from the small
      // pending handoff so Firebase's one-shot redirect result is consumed.
      const pendingGoogle = getPendingGoogleRedirect();
      if (pendingGoogle) {
        setAuthInitialMode('sign-in');
        setAuthAccountType(pendingGoogle.accountType);
        setAuthContext('Finishing Google sign-in…');
        setAuthReturnUrl(safeReturnUrl(pendingGoogle.returnUrl) ?? request.returnUrl);
        setTeacherPassModalOpen(true);
        return;
      }

      if (!request.mode && !request.returnUrl) return;

      const openDialogFor = (req: AuthLinkRequest, fallbackMode?: 'sign-up' | 'sign-in', fallbackContext?: string) => {
        if (req.accountType === 'teacher') {
          setAuthInitialMode('sign-in');
        } else if (fallbackMode) {
          setAuthInitialMode(fallbackMode);
        } else if (req.mode) {
          setAuthInitialMode(req.mode);
        }
        setAuthAccountType(req.accountType ?? null);
        setAuthContext(req.contextPrompt ?? fallbackContext ?? null);
        setAuthReturnUrl(safeReturnUrl(req.returnUrl));
        setTeacherPassModalOpen(true);
      };

      const existing = restoreSession();
      if (sessionSatisfiesAuthRequest(existing, request)) {
        if (request.returnUrl) navigateToReturnUrl(request.returnUrl);
        return;
      }

      if (existing?.emailVerified && existing.isExpired) {
        const activeRequest = request;
        void ensureFreshSession()
          .then((fresh) => {
            if (cancelled) return;
            if (sessionSatisfiesAuthRequest(fresh, activeRequest)) {
              if (activeRequest.returnUrl) navigateToReturnUrl(activeRequest.returnUrl);
              return;
            }
            openDialogFor(activeRequest, 'sign-in', 'Your session expired. Sign in again to open your link.');
          })
          .catch(() => {
            if (cancelled) return;
            openDialogFor(activeRequest, 'sign-in', 'Your session expired. Sign in again to open your link.');
          });
        return () => { cancelled = true; };
      }

      openDialogFor(request);
    } catch {
      /* noop */
    }
    return () => { cancelled = true; };
  }, []);

  // Global "open the account dialog" channel — locked cards, download buttons
  // and games call requestAuth()/requestSignUp() instead of prop-drilling a
  // callback through every component.
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<AuthPromptRequest>).detail ?? {};
      setAuthInitialMode(detail.mode ?? 'sign-up');
      setAuthAccountType(detail.accountType ?? null);
      setAuthContext(detail.contextPrompt ?? null);
      setAuthReturnUrl(safeReturnUrl(detail.returnUrl) ?? currentRelativeUrl());
      setTeacherPassModalOpen(true);
    };
    window.addEventListener(AUTH_PROMPT_EVENT, handler as EventListener);
    return () => window.removeEventListener(AUTH_PROMPT_EVENT, handler as EventListener);
  }, []);

  // The teacher sign-in / sign-up modal is rendered on EVERY route. It used
  // to live only in the landing-page tree, so "Sign in as teacher" on the
  // locked #teacher-tools page set the open flag with nothing mounted to
  // show it (the dialog then popped up later, back on the homepage).
  // Own Suspense: the modal chunk never suspends the page around it.
  const authModal = (
    <ErrorBoundary variant="silent" label="teacher-pass-modal">
      <Suspense fallback={null}>
        <TeacherPassModal
          isOpen={teacherPassModalOpen}
          onClose={() => setTeacherPassModalOpen(false)}
          initialMode={authInitialMode}
          initialAccountType={authAccountType}
          contextPrompt={authContext}
          returnUrl={authReturnUrl}
        />
      </Suspense>
    </ErrorBoundary>
  );

  // Standalone section pages share the same sphere backdrop and rise into the
  // same transparent floating panel as the regular section routes.
  const standaloneFrame = (content: ReactNode) => (
    <div className="cmc-app cmc-standalone-shell min-h-screen text-slate-100" data-route={route}>
      <SiteLanguageController pageId={page?.id ?? null} />
      <SectionDirectory immersive galaxyActive={false} transiting={Boolean(flight)} onNexusDestinations={setNexusDestinations} onNexusContextChange={setNexusContext} registerNexusActionHandler={registerNexusActionHandler} />
      <GalaxyTransit flight={flight} />
      <div className="cmc-standalone-shell__content" role="group" aria-label={page?.title} data-galaxy-arrival tabIndex={-1}>
        <div className="cmc-world-panel cmc-world-panel--page cmc-world-panel--standalone" data-learning-surface={LEARNING_SURFACE_ROUTES.has(route) ? 'true' : undefined}>
          <button type="button" className="cmc-atlas-entry" onClick={openAtlas}>Star Atlas</button>
          {content}
        </div>
      </div>
      <Footer
        onOpenQuickLinks={() => setQuickDrawerOpen(true)}
        onOpenTeacherPass={() => openMemberAuth('sign-up')}
      />
      <TickerBanner onOpenTeacherPass={() => openMemberAuth('sign-up')} />
      <WorldExplorer />
      <QuickDrawer
        isOpen={quickDrawerOpen}
        onClose={() => setQuickDrawerOpen(false)}
        onSelectAction={handleQuickLinkSelect}
      />
      {paletteOpen && (
        <ErrorBoundary variant="silent" label="command-palette">
          <Suspense fallback={null}>
            <CommandPalette open={paletteOpen} atlas={atlasMode} admin={firebaseAuth.isAdmin} onAtlas={openAtlas} onClose={closeCore} onOpenPage={flyToPage} onNavigateVoice={navigateVoiceRoute} onOpenVoicePanel={openCore} decisionContext={decisionContext} nexusDestinations={nexusDestinations} nexusContext={nexusContext} onNexusAction={performNexusAction} />
          </Suspense>
        </ErrorBoundary>
      )}
      {authModal}
    </div>
  );

  // ── Simple Mode ────────────────────────────────────────────────
  // The distraction-free alternative interface. While it is on, this shell
  // replaces the standard chrome (no sphere, no ticker, no floating
  // panels) but keeps every existing page component, its access gates and
  // the hash router — the current route survives switching either way.
  // Focus Mode lives inside the shell itself. `sectionBody` below is a
  // hoisted function declaration on purpose: this branch sits above its
  // definition and calls it only once the shell renders a page.
  // (The four standalone pages are dispatched through a record, not a
  // switch, so the sitePages structural test keeps counting only the real
  // section bodies in `sectionBody`.)
  const renderStudentRoute = (id: string): ReactNode => {
    const standalone: Record<string, () => ReactNode> = {
      games: () => (
        <Suspense fallback={null}>
          <LearningGamesPage onBackHome={returnHome} />
        </Suspense>
      ),
      library: () => (
        <Suspense fallback={null}>
          <LibraryPage onBackHome={returnHome} />
        </Suspense>
      ),
      news: () => (
        <Suspense fallback={null}>
          <NewsPage onBackHome={returnHome} />
        </Suspense>
      ),
      'brain-lounge': () => (
        <Suspense fallback={null}>
          <BrainLoungePage onBackHome={returnHome} />
        </Suspense>
      ),
      'teacher-tools': () => (
        <Suspense fallback={null}>
          <TeacherToolsPage onBackHome={returnHome} onOpenAuth={() => openMemberAuth('sign-up')} />
        </Suspense>
      ),
      [TEACHER_COMMAND_CENTER_ROUTE]: () => (
        <TeacherCommandCenterHandoff pageHref={TEACHER_COMMAND_CENTER_PAGE} />
      ),
    };
    return standalone[id]?.() ?? sectionBody(id);
  };
  if (studentMode?.active) {
    // The regular app's global dialog and pending-teacher lock must remain
    // mounted here too. The shell intentionally does not duplicate them.
    return (
      <>
        <SiteLanguageController pageId={page?.id ?? null} />
        {/* Ask AI follows signed-in users into Simple Mode too. */}
        <FreeAiChatGate
          uid={firebaseAuth.session?.localId ?? null}
          entitled={freeAiEntitlement.allowed || Boolean(firebaseAuth.session?.localId)}
          unlimited={freeAiEntitlement.tier === 'owner'}
          getIdToken={getFreeAiIdToken}
        />
        <ErrorBoundary variant="page" label="student-mode-shell">
          <Suspense fallback={null}>
            <StudentModeShell
              route={route}
              renderRoute={renderStudentRoute}
              openPage={openPage}
              memberTeacher={memberTeacher}
              onOpenAtlas={openAtlas}
            />
          </Suspense>
        </ErrorBoundary>
        {paletteOpen && (
          <ErrorBoundary variant="silent" label="command-palette">
            <Suspense fallback={null}>
              <CommandPalette
                open={paletteOpen}
                atlas={atlasMode}
                admin={firebaseAuth.isAdmin}
                onAtlas={openAtlas}
                onClose={closeCore}
                onOpenPage={chooseSimpleModeDestination}
                onNavigateVoice={navigateVoiceRoute}
                onOpenVoicePanel={openCore}
                decisionContext={decisionContext}
                onShowSurvey={showSurvey}
                nexusDestinations={nexusDestinations}
                nexusContext={nexusContext}
                onNexusAction={performNexusAction}
              />
            </Suspense>
          </ErrorBoundary>
        )}
        {authModal}
        {firebaseAuth.hydrated && isAwaitingTeacherVerification(firebaseAuth.session) && (
          <PendingTeacherGate onSignOut={firebaseAuth.signOut} />
        )}
      </>
    );
  }

  // ── Pages that bring their own header ──────────────────────────────
  if (route === 'games') return standaloneFrame(
    <Suspense fallback={null}>
      <LearningGamesPage onBackHome={returnHome} />
    </Suspense>,
  );

  // The Reading room: books read on the site (list in public/library/catalog.json).
  if (route === 'library') return standaloneFrame(
    <Suspense fallback={null}>
      <LibraryPage onBackHome={returnHome} />
    </Suspense>,
  );

  if (route === 'teacher-tools') return standaloneFrame(
    <Suspense fallback={null}>
      <TeacherToolsPage onBackHome={returnHome} onOpenAuth={() => openMemberAuth('sign-up')} />
    </Suspense>,
  );

  if (route === 'news') return standaloneFrame(
    <Suspense fallback={null}>
      <NewsPage onBackHome={returnHome} />
    </Suspense>,
  );

  // The Brain Lounge — dedicated arcade page for CMC-built games
  // (cartridge registry in src/games/registry.ts). Reachable from the
  // navbar, Quick Links, its card, or directly via #brain-lounge.
  if (route === 'brain-lounge') return standaloneFrame(
    <Suspense fallback={null}>
      <BrainLoungePage onBackHome={returnHome} />
    </Suspense>,
  );

  // ── Section pages: one former home section each ────────────────────
  // LazyMount keeps what it gave the long page: a per-section error
  // boundary, a placeholder of about the right height while the chunk
  // downloads, and the section's anchor id.
  // A `function` declaration (not an arrow const) so the Simple Mode branch
  // above can reference it — function declarations hoist to the top of the
  // component scope, arrows do not.
  function sectionBody(id: string): ReactNode {
    switch (id) {
      // Blog-style announcement board. Public to read. Only approved admins
      // (site owner + accounts approved in the board's "Approve admins"
      // panel, stored in site_config/admins) can publish/edit/pin/delete.
      // Under it, "From the Blog": one small Blogger-style badge linking to
      // creativemindscambodia.blogspot.com — the director's own writings.
      case 'announcements': return (
        <>
          <LazyMount id="announcements" minHeight={620}>
            <AnnouncementBoard />
          </LazyMount>
          <LazyMount id="blog" minHeight={96}>
            <BlogSection />
          </LazyMount>
        </>
      );
      // Link to the separate daily student record workspace
      case 'daily-assessment': return (
        <LazyMount id="daily-assessment" minHeight={480}>
          <DailyAssessmentCard onOpenAuth={() => openMemberAuth('sign-up')} />
        </LazyMount>
      );
      // Full TOEFL iBT mock test card — opens 4-section practice exam
      case 'toefl-ibt-mock': return (
        <LazyMount id="toefl-ibt-mock" minHeight={460}>
          <TOEFLiBTCard />
        </LazyMount>
      );
      // Admin-only: every registered account + one-click teacher verification.
      // The panel itself renders the strict `isCmcAdmin()` check (a verified
      // teacher who opens the hash gets the "admin only" screen, never data).
      case 'event-horizon': return <EventHorizon admin={firebaseAuth.isAdmin} inTransit={Boolean(flight)} startFlight={startFlight} flyToPage={flyToPage} />;
      case 'users-admin': return (
        <LazyMount id="users-admin" minHeight={420}>
          <AdminUsersPanel />
        </LazyMount>
      );
      // Creative Minds Studio — teacher-only gated feature (requires signup)
      case 'lms-workspace': return (
        <LazyMount id="lms-workspace" minHeight={480}>
          <LMSCard onOpenAuth={() => openMemberAuth('sign-up')} />
        </LazyMount>
      );
      // Firebase real-time dashboard — live class results + student score
      // tracking. Lazy chunk: the Firebase SDK and its live listeners start
      // only when this page is opened.
      case 'live-results': return (
        <LazyMount minHeight={240}>
          <FirebaseDashboard />
        </LazyMount>
      );
      // TOEFL ITP Bi-Weekly Planner card — opens 8-week study plan with 15
      // test pages. Teacher-account-only: the planner content is gated inside
      // the card (RoleGate); the standalone planner hub is gated by
      // public/biweek-planner/teacher-gate.js.
      case 'toefl-itp-planner': return (
        <LazyMount id="toefl-itp-planner" minHeight={560}>
          <BiWeekPlannerCard onOpenAuth={() => openMemberAuth('sign-in')} />
        </LazyMount>
      );
      // Available learning materials and skills
      case 'toolkit': return (
        <LazyMount id="toolkit" minHeight={520}>
          <SocialProof />
        </LazyMount>
      );
      // Kid Program grade 5-12 resource pathway; Kid 6, 7, 8 and 11 have live materials.
      case 'kid-grades': return (
        <LazyMount id="kid-grades" minHeight={640}>
          <KidGradeHub onOpenAuth={() => openMemberAuth('sign-in')} />
        </LazyMount>
      );
      // GEP & ISEC adult-level program resources (Bi-Weekly Planner + ISEC drills).
      case 'gep-isec': return (
        <LazyMount id="gep-isec" minHeight={640}>
          <GEPISecHub />
        </LazyMount>
      );
      // Live Interactive Sandbox: Auto-Grader, Worksheet Generator & Roster
      case 'interactive-demo': return (
        <LazyMount id="interactive-demo" minHeight={720}>
          <InteractiveShowcase />
        </LazyMount>
      );
      // Core Features Bento Grid
      case 'features': return (
        <LazyMount id="features" minHeight={640}>
          <FeaturesBento
            onExploreMockTest={() => openPage('toefl-mini-test')}
            onExploreJuniorAssessments={() => openPage('toefl-junior-assessments')}
            onExploreGames={openGamesPage}
            onExploreDailyAssessment={() => openPage('daily-assessment')}
            onExploreKidGrades={() => openPage('kid-grades')}
          />
        </LazyMount>
      );
      // Member-gated timed TOEFL-style mini mock
      case 'toefl-mini-test': return (
        <LazyMount id="toefl-mini-test" minHeight={560}>
          <MiniMockTest
            key={memberAuth.member?.userId ?? firebaseAuth.session?.localId ?? 'guest'}
            accessStatus={memberAuth.status}
            member={memberAuth.member}
            firebaseSession={firebaseAuth.session}
            onOpenAuth={openMemberAuth}
            onSignOut={handleMemberSignOut}
          />
        </LazyMount>
      );
      case 'toefl-junior-assessments': return (
        <LazyMount id="toefl-junior-assessments" minHeight={620}>
          <ToeflJuniorAssessments />
        </LazyMount>
      );
      // Teacher Resource Library & Download Vault
      case 'resources': return (
        <LazyMount id="resources" minHeight={560}>
          <ResourceLibrary />
        </LazyMount>
      );
      // Time Savings / ROI Calculator
      case 'roi-calc': return (
        <LazyMount id="roi-calc" minHeight={520}>
          <RoiCalculator onOpenTeacherPass={() => openMemberAuth('sign-up')} />
        </LazyMount>
      );
      // Honest product status: what is live and what is planned
      case 'whats-live': return (
        <LazyMount id="whats-live" minHeight={560}>
          <ComparisonTable onOpenTeacherPass={() => openMemberAuth('sign-up')} />
        </LazyMount>
      );
      // What educators can explore in the current build
      case 'practice-notes': return (
        <LazyMount id="practice-notes" minHeight={520}>
          <Testimonials />
        </LazyMount>
      );
      // Teacher & School Pricing
      case 'pricing': return (
        <LazyMount id="pricing" minHeight={560}>
          <Pricing onOpenTeacherPass={() => openMemberAuth('sign-up')} />
        </LazyMount>
      );
      // Searchable FAQ
      case 'faq': return (
        <LazyMount id="faq" minHeight={560}>
          <FaqSection onOpenTeacherPass={() => openMemberAuth('sign-up')} />
        </LazyMount>
      );
      // Teacher account call-to-action
      case 'get-started': return (
        <LazyMount id="get-started" minHeight={420}>
          <CtaSection onSuccess={() => openMemberAuth('sign-up')} />
        </LazyMount>
      );
      default: return null;
    }
  }

  const body = page ? sectionBody(page.id) : null;

  return (
    <div
      className="cmc-app min-h-screen bg-slate-950 text-slate-100 flex flex-col relative selection:bg-cyan-500 selection:text-white"
      data-route={page && body ? page.id : 'home'}
    >
      {/* The sphere stays mounted through route changes, so site content opens
          inside the same interactive 3D environment instead of replacing it. */}
      <SectionDirectory immersive galaxyActive={!page && !isTeacherCommandCenter}
        transiting={Boolean(flight)} flyToPage={flyToPage} cancelFlight={cancelFlight} onOpenCore={openCore} onOpenAtlas={openAtlas}
        teacher={teacher} member={member} account={account} planner={planner} admin={admin}
        coreDestination={coreDestination} onCoreDialogueReady={markCoreDialogueReady}
        decideSelectedRoute={decideSelectedRoute} decisionScope={memoryScope} coreSurvey={coreSurvey}
        onNexusDestinations={setNexusDestinations} onNexusContextChange={setNexusContext} registerNexusActionHandler={registerNexusActionHandler}
      />

      <GalaxyTransit flight={flight} />

      {/* Thank-you overlay after an invited bi-weekly test submission (?thanks=1) */}
      <TestThanksOverlay />

      {/* Sticky Top Navbar */}
      <Navbar
        onOpenQuickLinks={() => setQuickDrawerOpen(true)}
        onOpenSearch={openCore}
        onOpenTeacherPass={() => openMemberAuth('sign-up')}
        pageId={page?.id ?? null}
      />
      <SiteLanguageController pageId={page?.id ?? null} />
      {!page && !isTeacherCommandCenter && <SpotlightCarousel onNavigate={flyToPage} />}
      {!page && !isTeacherCommandCenter && (
        <Phase1NexusHome
          onOpenCore={openCore}
          onOpenQuickLinks={() => setQuickDrawerOpen(true)}
          onOpenWorldExplorer={() => window.dispatchEvent(new CustomEvent('cmc-open-world-explorer'))}
          onNavigate={flyToPage}
        />
      )}

      {isTeacherCommandCenter ? <TeacherCommandCenterHandoff pageHref={TEACHER_COMMAND_CENTER_PAGE} /> : null}

      {page && body ? (
        /* A selected section rises into view as a floating panel over the sphere. */
        <main className="cmc-page cmc-world-content cmc-world-content--page flex-1" key={page.id} aria-label={page.title} data-galaxy-arrival tabIndex={-1}>
          <div className="cmc-world-panel cmc-world-panel--page" data-learning-surface={LEARNING_SURFACE_ROUTES.has(page.id) ? 'true' : undefined}>
            <PageBar page={page} flyToPage={flyToPage} admin={firebaseAuth.isAdmin} onOpenAtlas={openAtlas} />
            <div className="cmc-page-body">{body}</div>
            <MoreInGroup page={page} flyToPage={flyToPage} admin={firebaseAuth.isAdmin} />
          </div>
        </main>
      ) : null}

      {(page && body || isTeacherCommandCenter) && (
        <Footer
          onOpenQuickLinks={() => setQuickDrawerOpen(true)}
          onOpenTeacherPass={() => openMemberAuth('sign-up')}
        />
      )}
      <TickerBanner onOpenTeacherPass={() => openMemberAuth('sign-up')} />
      <WorldExplorer />

      {/* Slide-out Quick Links Drawer (matching the user's screenshot) */}
      <QuickDrawer
        isOpen={quickDrawerOpen}
        onClose={() => setQuickDrawerOpen(false)}
        onSelectAction={handleQuickLinkSelect}
      />

      {/* ⌘K command palette — the fastest route to any of the 27 pages. */}
      {paletteOpen && (
        <ErrorBoundary variant="silent" label="command-palette">
          <Suspense fallback={null}>
            <CommandPalette
              open={paletteOpen}
              atlas={atlasMode} admin={firebaseAuth.isAdmin} onAtlas={openAtlas}
              onClose={closeCore}
              onOpenPage={chooseCoreDestination}
              onNavigateVoice={navigateVoiceRoute}
              onOpenVoicePanel={openCore}
              decisionContext={decisionContext} onShowSurvey={showSurvey}
              nexusDestinations={nexusDestinations} nexusContext={nexusContext} onNexusAction={performNexusAction}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {/* Teacher Free Pass Modal — uses Firebase Authentication (Email/Password
          + Google), independent of the Supabase member-entitlement flow that
          gates the MiniMockTest. */}
      {authModal}


      {/* Teacher accounts that are not verified yet (no school email and no
          admin approval) get no platform access — cover the site until then. */}
      {firebaseAuth.hydrated && isAwaitingTeacherVerification(firebaseAuth.session) && (
        <PendingTeacherGate onSignOut={firebaseAuth.signOut} />
      )}

      {/* Live Student Experience Demo Modal */}
      <ErrorBoundary variant="silent" label="student-demo-modal">
        <Suspense fallback={null}>
          <StudentDemoModal
            isOpen={studentDemoModalOpen}
            onClose={() => setStudentDemoModalOpen(false)}
            onOpenTeacherPass={() => openMemberAuth('sign-up')}
          />
        </Suspense>
      </ErrorBoundary>

      {/* Bookshelf shelves (PDF packs + interactive books) — both still being
          uploaded, so the hero asks here rather than linking nowhere. */}
      <ErrorBoundary variant="silent" label="bookshelf-modal">
        <Suspense fallback={null}>
          <BookshelfComingSoonModal kind={bookshelfShelf} onClose={() => setBookshelfShelf(null)} />
        </Suspense>
      </ErrorBoundary>

      {/* Free.ai chat — injected for every signed-in account, capped at
          5 questions/day/account; the owner tier keeps a private
          unlimited version (FreeAiChatGate). */}
      <FreeAiChatGate
        uid={firebaseAuth.session?.localId ?? null}
        entitled={freeAiEntitlement.allowed || Boolean(firebaseAuth.session?.localId)}
        unlimited={freeAiEntitlement.tier === 'owner'}
        getIdToken={getFreeAiIdToken}
      />

      {/* Quick actions stay available over selected sections, but the initial
          view remains clear so the sphere is the sole focal element. */}
      {page && <div className="cmc-dock fixed right-4 sm:right-6 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] sm:bottom-16 z-40 flex items-center gap-2">
        <button
          onClick={() => setQuickDrawerOpen(true)}
          className="hidden sm:flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[linear-gradient(135deg,#a78bfa,#8b5cf6_55%,#7c3aed)] hover:brightness-110 border border-white/25 text-white text-xs font-semibold shadow-xl transition hover:scale-105 active:scale-95"
        >
          <Sparkles className="w-3.5 h-3.5 text-white" />
          <span>Quick Links</span>
        </button>

        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="p-2.5 rounded-full bg-[linear-gradient(135deg,#a78bfa,#8b5cf6_55%,#7c3aed)] hover:brightness-110 border border-white/25 text-white shadow-xl transition hover:scale-105 active:scale-95"
          aria-label="Scroll to top"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      </div>}
    </div>
  );
}
export default App;
