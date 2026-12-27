import { buildSphereCatalogSyncPayload, detectFreshCatalogUpdates, subscribeCoreKnowledge } from '../lib/coreKnowledge';
import { coreVoicePreferences, connectCoreVoicePreferences, type CoreVoiceMode } from '../lib/coreVoicePreferences';
import { coreMemory, type MemoryScope } from '../lib/coreMemory';
import { hasRecommendationEvidence, subscribeDecisionRefresh } from '../lib/coreIntegration';
import type { CoreDecision, SurveyBearing } from '../lib/coreDecision';
import { reportMapInteraction, subscribeCoreInteractions } from '../lib/universeInteractions';
import { useProgress } from '../hooks/useProgress';
/*
 * The home-page section sphere and the frame of a section page.
 * The sphere is the sole home-page directory; its routes map to the canonical
 * page ids in src/lib/sitePages.ts.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import {
  DIRECTORY_HASH, KHMER_SUBJECT_PAGES, PAGE_GROUPS, SITE_PAGES, TEACHER_COMMAND_CENTER_PAGE, TEACHER_COMMAND_CENTER_ROUTE, neighbours, pagesInGroup,
  type SitePage,
} from '../lib/sitePages';
import { readPortalOrigin, type PortalOrigin } from '../lib/portalFlight';
import { chartedSector, SECTOR_CHARTED_SIGNAL } from '../lib/universeSignals';
import { PAGE_ICONS } from './pageIcons';
import { parseNexusDestinations, type NexusActionHandler, type NexusContextState, type NexusDestination } from '../lib/voiceCore/nexusBridge';

function setDirectoryCardTilt(event: ReactPointerEvent<HTMLAnchorElement>, reset = false) {
  const card = event.currentTarget;
  if (reset || event.pointerType !== 'mouse') {
    card.style.setProperty('--card-tilt-x', '0deg');
    card.style.setProperty('--card-tilt-y', '0deg');
    return;
  }
  const bounds = card.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
  const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
  card.style.setProperty('--card-tilt-x', `${((0.5 - y) * 6).toFixed(2)}deg`);
  card.style.setProperty('--card-tilt-y', `${((x - 0.5) * 6).toFixed(2)}deg`);
}

type FlyToPage = (route: string, title?: string, origin?: PortalOrigin) => void;

function travelByLink(event: ReactMouseEvent<HTMLAnchorElement>, page: SitePage, flyToPage?: FlyToPage) {
  if (!flyToPage || event.button !== 0 || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  flyToPage(page.id, page.title);
}

/** One card = one page, used for neighbouring-page links on section pages. */
function PageCard({ page, flyToPage }: { page: SitePage; flyToPage?: FlyToPage }) {
  const Icon = PAGE_ICONS[page.icon];
  return (
    <a
      href={`#${page.id}`}
      className="cmc-page-card group"
      data-page={page.id}
      onClick={(event) => travelByLink(event, page, flyToPage)}
      onPointerMove={(event) => setDirectoryCardTilt(event)}
      onPointerLeave={(event) => setDirectoryCardTilt(event, true)}
    >
      <span className="cmc-page-card-top">
        <span className="cmc-page-card-icon" aria-hidden="true"><Icon className="h-4 w-4" /></span>
        <span className="cmc-page-card-title">
          {page.title}{page.badge && <span className="cmc-page-card-badge">{page.badge}</span>}
        </span>
      </span>
      <span className="cmc-page-card-blurb">{page.blurb}</span>
      <ArrowUpRight className="cmc-page-card-arrow h-3.5 w-3.5" aria-hidden="true" />
    </a>
  );
}

export function SectionDirectory({ immersive = false, galaxyActive = true, teacher = false, member = false, account = false, planner = false, admin = false, coreDestination, onCoreDialogueReady, decideSelectedRoute, decisionScope, coreSurvey, transiting = false, flyToPage, cancelFlight, onOpenCore, onOpenAtlas, onNexusDestinations, onNexusContextChange, registerNexusActionHandler }: {
  immersive?: boolean;
  galaxyActive?: boolean;
  teacher?: boolean;
  member?: boolean;
  account?: boolean;
  planner?: boolean;
  admin?: boolean;
  coreDestination?: { route: string; title: string } | null;
  onCoreDialogueReady?: () => void;
  decideSelectedRoute?: (route: string) => Promise<CoreDecision>;
  decisionScope?: MemoryScope;
  coreSurvey?: SurveyBearing | null;
  transiting?: boolean;
  flyToPage?: FlyToPage;
  cancelFlight?: () => void;
  onOpenCore?: () => void;
  onOpenAtlas?: () => void;
  onNexusDestinations?: (destinations: readonly NexusDestination[]) => void;
  onNexusContextChange?: (context: NexusContextState) => void;
  registerNexusActionHandler?: (handler: NexusActionHandler) => () => void;
}) {
  const sphereFrame = useRef<HTMLIFrameElement>(null);
  const sphereFrameReady = useRef(false);
  const progress = useProgress();
  const knowledge = progress?.knowledge;
  const recordDiscovery = progress?.recordDiscovery;
  const discovered = progress?.state.seen;
  const horizon = progress?.horizon.crossings.length ?? 0;
  const syncGalaxy = useCallback(() => {
    sphereFrame.current?.contentWindow?.postMessage(
      { type: 'cmc-galaxy-presentation', active: galaxyActive, teacher, member, account, planner, admin, knowledge, discovered, transiting, horizon },
      window.location.origin,
    );
  }, [galaxyActive, teacher, member, account, planner, admin, knowledge, discovered, transiting, horizon]);
  useLayoutEffect(syncGalaxy, [syncGalaxy]);

  // Let the immersive sphere respond to the visitor's cursor even when the
  // cursor is over the React hero content layered above its iframe. The child
  // applies the coordinates with a slow spring; touch interaction stays native.
  useEffect(() => {
    const frame = sphereFrame.current;
    const origin = window.location.origin;
    if (!frame || origin === 'null') return;
    const sendPointer = (payload: { type: string; active: boolean; x?: number; y?: number }) => {
      if (!sphereFrameReady.current) return;
      frame.contentWindow?.postMessage(payload, origin);
    };
    const resetPointer = () => sendPointer({ type: 'cmc-holo-pointer', active: false });
    const followPointer = (event: PointerEvent) => {
      if (!galaxyActive || event.pointerType === 'touch' || !window.innerWidth || !window.innerHeight) return;
      sendPointer({
        type: 'cmc-holo-pointer',
        active: true,
        x: Math.max(-1, Math.min(1, event.clientX / window.innerWidth * 2 - 1)),
        y: Math.max(-1, Math.min(1, -(event.clientY / window.innerHeight) * 2 + 1)),
      });
    };
    if (!galaxyActive) resetPointer();
    window.addEventListener('pointermove', followPointer, { passive: true });
    window.addEventListener('pointerleave', resetPointer);
    window.addEventListener('blur', resetPointer);
    return () => {
      window.removeEventListener('pointermove', followPointer);
      window.removeEventListener('pointerleave', resetPointer);
      window.removeEventListener('blur', resetPointer);
    };
  }, [galaxyActive]);

  useEffect(() => {
    if (!coreDestination || !galaxyActive) return;
    sphereFrame.current?.contentWindow?.postMessage({ type: 'cmc-core-destination', ...coreDestination }, window.location.origin);
  }, [coreDestination, galaxyActive]);

  useEffect(() => {
    if (!coreSurvey) return;
    sphereFrame.current?.contentWindow?.postMessage({ type: 'cmc-core-survey', ...coreSurvey }, window.location.origin);
  }, [coreSurvey]);

  const freshUpdatesRef = useRef<string[]>([]);
  const syncCatalogToSphere = useCallback(() => {
    const payload = buildSphereCatalogSyncPayload(freshUpdatesRef.current);
    sphereFrame.current?.contentWindow?.postMessage(payload, window.location.origin);
  }, []);
  useEffect(() => {
    freshUpdatesRef.current = detectFreshCatalogUpdates();
    syncCatalogToSphere();
    return subscribeCoreKnowledge(syncCatalogToSphere);
  }, [syncCatalogToSphere]);

  const syncVoice = useCallback(() => {
    const preference = coreVoicePreferences.getSnapshot();
    sphereFrame.current?.contentWindow?.postMessage({ type: 'cmc-core-voice-preference', ...preference }, window.location.origin);
  }, []);
  useLayoutEffect(() => {
    sphereFrame.current?.contentWindow?.postMessage({ type: 'cmc-core-scope-reset' }, window.location.origin);
    coreVoicePreferences.setScope(decisionScope);
    syncVoice();
  }, [decisionScope, syncVoice]);
  useEffect(() => {
    const microphone = (event: Event) => sphereFrame.current?.contentWindow?.postMessage({ type: 'cmc-core-microphone', listening: (event as CustomEvent).detail === true }, window.location.origin);
    const reply = (event: Event) => sphereFrame.current?.contentWindow?.postMessage({ type: 'cmc-core-spoken-reply', speaking: (event as CustomEvent).detail === true }, window.location.origin);
    window.addEventListener('cmc-core-microphone', microphone);
    window.addEventListener('cmc-core-reply-presence', reply);
    return () => { window.removeEventListener('cmc-core-microphone', microphone); window.removeEventListener('cmc-core-reply-presence', reply); };
  }, []);
  useEffect(() => {
    const unsubscribe = coreVoicePreferences.subscribe(syncVoice);
    const disconnect = connectCoreVoicePreferences();
    return () => { unsubscribe(); disconnect(); };
  }, [syncVoice]);

  useLayoutEffect(() => {
    // Invalidate any visible explanation on an account or decision-context change.
    sphereFrame.current?.contentWindow?.postMessage({ type: 'cmc-core-decision-refresh' }, window.location.origin);
  }, [decideSelectedRoute]);

  // Feedback and learning can change without changing route/auth props. Refresh
  // the active Sphere decision, coalescing bursts and discarding old replies.
  useLayoutEffect(() => subscribeDecisionRefresh(coreMemory, () => {
    sphereFrame.current?.contentWindow?.postMessage({ type: 'cmc-core-decision-refresh' }, window.location.origin);
  }), []);

  useLayoutEffect(() => subscribeCoreInteractions((event, captureMemory) => {
    if (captureMemory === false || event?.type !== 'achievement_unlocked' || event.source !== 'progress') return;
    sphereFrame.current?.contentWindow?.postMessage({ type: 'cmc-core-achievement' }, window.location.origin);
  }), [decisionScope]);

  const syncHeaderClearance = useCallback(() => {
    const frame = sphereFrame.current;
    const header = frame?.closest('.cmc-app')?.querySelector<HTMLElement>('header.cmc-nav');
    if (!immersive || !frame || !header) return;
    const clearance = Math.ceil(Math.max(0, header.getBoundingClientRect().bottom - frame.getBoundingClientRect().top));
    frame.contentWindow?.postMessage({ type: 'cmc-galaxy-header', clearance }, window.location.origin);
  }, [immersive]);
  useEffect(() => {
    if (!immersive) return;
    const app = sphereFrame.current?.closest('.cmc-app');
    if (!app) return;
    const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(syncHeaderClearance) : null;
    let scrollPastFrame = 0;
    const syncScrollPast = () => {
      if (scrollPastFrame) return;
      scrollPastFrame = window.requestAnimationFrame(() => {
        scrollPastFrame = 0;
        const pastHero = window.scrollY > Math.max(240, window.innerHeight * 0.5);
        sphereFrame.current?.contentWindow?.postMessage({ type: 'cmc-galaxy-scroll', pastHero }, window.location.origin);
      });
    };
    const observeHeader = () => {
      sizes?.disconnect();
      app.querySelectorAll('header.cmc-nav, .cmc-topbar').forEach((el) => sizes?.observe(el));
      syncHeaderClearance();
      syncScrollPast();
    };
    const changes = new MutationObserver(observeHeader);
    changes.observe(app, { childList: true });
    observeHeader();
    window.addEventListener('scroll', syncHeaderClearance, { passive: true });
    window.addEventListener('scroll', syncScrollPast, { passive: true });
    window.addEventListener('resize', syncHeaderClearance);
    return () => {
      sizes?.disconnect(); changes.disconnect();
      if (scrollPastFrame) window.cancelAnimationFrame(scrollPastFrame);
      window.removeEventListener('scroll', syncHeaderClearance);
      window.removeEventListener('scroll', syncScrollPast);
      window.removeEventListener('resize', syncHeaderClearance);
    };
  }, [immersive, syncHeaderClearance]);

  useEffect(() => {
    let scrollInertiaFrame = 0;
    let latestRegistry: readonly NexusDestination[] = [];
    let actionSequence = 0;
    const pendingVoiceActions = new Map<string, { resolve: (ok: boolean) => void; timer: number; abort?: () => void }>();
    const settleVoiceAction = (requestId: string, ok: boolean) => {
      const pending = pendingVoiceActions.get(requestId);
      if (!pending) return;
      pendingVoiceActions.delete(requestId);
      window.clearTimeout(pending.timer);
      pending.abort?.();
      pending.resolve(ok);
    };
    const performNexusAction: NexusActionHandler = (request, signal) => new Promise((resolve) => {
      if (!galaxyActive || transiting || !sphereFrameReady.current || signal?.aborted) { resolve(false); return; }
      const destination = request.destinationId ? latestRegistry.find((item) => item.id === request.destinationId) : undefined;
      if (request.destinationId && !destination) { resolve(false); return; }
      if (request.action !== 'reset' && !destination) { resolve(false); return; }
      if (request.route && destination && request.route !== destination.route && !destination.modules.some((module) => module.route === request.route)) { resolve(false); return; }
      const requestId = `nexus-voice-${Date.now()}-${++actionSequence}`;
      const timer = window.setTimeout(() => settleVoiceAction(requestId, false), 2500);
      const onAbort = () => settleVoiceAction(requestId, false);
      if (signal) signal.addEventListener('abort', onAbort, { once: true });
      pendingVoiceActions.set(requestId, { resolve, timer, abort: () => signal?.removeEventListener('abort', onAbort) });
      sphereFrame.current?.contentWindow?.postMessage({ type: 'cmc-holo-voice-action', requestId, ...request }, window.location.origin);
    });
    const unregisterNexusActions = registerNexusActionHandler?.(performNexusAction);
    const stopScrollInertia = () => {
      if (scrollInertiaFrame) cancelAnimationFrame(scrollInertiaFrame);
      scrollInertiaFrame = 0;
    };
    const handleSphereMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin || event.source !== sphereFrame.current?.contentWindow) return;
      if (!event.data || typeof event.data !== 'object') return;
      const message = event.data as { type?: unknown; route?: unknown; title?: unknown; origin?: unknown; deltaY?: unknown; velocity?: unknown; open?: unknown; requestId?: unknown; mode?: unknown; destinations?: unknown; ok?: unknown; destinationId?: unknown; cardOpen?: unknown };
      if (message.type === 'cmc-holo-ready') {
        latestRegistry = parseNexusDestinations(message.destinations);
        onNexusDestinations?.(latestRegistry);
        return;
      }
      if (message.type === 'cmc-holo-context') {
        const destinationId = typeof message.destinationId === 'string' && latestRegistry.some((item) => item.id === message.destinationId) ? message.destinationId : null;
        onNexusContextChange?.({ destinationId, cardOpen: destinationId !== null && message.cardOpen === true });
        return;
      }
      if (message.type === 'cmc-holo-voice-result') {
        if (typeof message.requestId === 'string') settleVoiceAction(message.requestId, message.ok === true);
        return;
      }
      if (message.type === 'cmc-core-voice-mode') {
        if (typeof message.mode === 'string' && ['SILENT', 'ESSENTIAL', 'GUIDE'].includes(message.mode)) coreVoicePreferences.setMode(message.mode as CoreVoiceMode);
        return;
      }
      if (message.type === 'cmc-core-dialogue-ready') {
        syncCatalogToSphere();
        onCoreDialogueReady?.();
        return;
      }
      if (message.type === 'cmc-core-decision-request') {
        if (!galaxyActive || transiting || !decideSelectedRoute || typeof message.route !== 'string' || !Number.isSafeInteger(message.requestId)) return;
        const requestedRoute = message.route;
        const requestId = message.requestId;
        const target = event.source;
        void Promise.all([decideSelectedRoute(requestedRoute), import('../lib/coreDecisionVoice')]).then(([decision, decisionVoice]) => {
          const frame = sphereFrame.current;
          if (!frame || frame.contentWindow !== target || !frame.contentWindow) return;
          // Only display data crosses the bridge, never an action, raw evidence, or score.
          frame.contentWindow.postMessage({ type: 'cmc-core-decision', route: requestedRoute,
            requestId, reason: decision.reason, confidence: decision.confidence,
            recommended: hasRecommendationEvidence(decision),
            why: decisionVoice.explainCoreEvidence(decision) }, window.location.origin);
        }).catch(() => {
          // A failed on-demand recommendation chunk leaves ordinary navigation usable.
        });
        return;
      }
      if (message.type === 'cmc-core-dialogue-mode') {
        const app = sphereFrame.current?.closest<HTMLElement>('.cmc-app');
        app?.toggleAttribute('data-core-dialogue-open', message.open === true && galaxyActive && app.dataset.route === 'home');
        return;
      }
      if (message.type === 'cmc-universe-interaction') {
        if (galaxyActive) reportMapInteraction(message);
        return;
      }
      if (message.type === 'cmc-sector-charted') {
        const sector = galaxyActive && chartedSector(message.route);
        if (sector) window.dispatchEvent(new CustomEvent(SECTOR_CHARTED_SIGNAL, { detail: sector.route }));
        return;
      }
      if (message.type === 'cmc-atlas-open') { if (galaxyActive) onOpenAtlas?.(); return; }
      // The privileged-sector orb answers entirely inside the scene (its own
      // small preview bubble). The host-side member-gated panel was removed,
      // so 'cmc-holo-priv-sector' posts — including from stale scene builds —
      // are ignored on purpose.
      if (message.type === 'cmc-core-open') { if (galaxyActive) onOpenCore?.(); return; }
      if (message.type === 'cmc-galaxy-travel-cancel') { cancelFlight?.(); return; }
      if (message.type === 'cmc-galaxy-travel') {
        if (!galaxyActive || !flyToPage || typeof message.route !== 'string') return;
        flyToPage(message.route, typeof message.title === 'string' ? message.title.slice(0, 80) : undefined, readPortalOrigin(message.origin));
        return;
      }
      if (message.type === 'cmc-galaxy-mode') {
        const app = sphereFrame.current?.closest<HTMLElement>('.cmc-app');
        app?.toggleAttribute('data-galaxy-map-open', message.open === true && app.dataset.route === 'home');
        return;
      }
      if (message.type === 'cmc-holo-panel') {
        const environment = sphereFrame.current?.closest('.cmc-sphere-environment');
        const app = environment?.closest<HTMLElement>('.cmc-app');
        const shouldRaise = message.open === true && app?.dataset.route === 'home';
        environment?.classList.toggle('cmc-sphere-environment--panel-open', Boolean(shouldRaise));
        app?.toggleAttribute('data-sphere-panel-open', Boolean(shouldRaise));
        return;
      }
      if (message.type === 'cmc-holo-wheel') {
        if (!immersive || typeof message.deltaY !== 'number' || !Number.isFinite(message.deltaY)) return;
        stopScrollInertia();
        window.scrollBy({ top: Math.max(-1200, Math.min(1200, message.deltaY)), behavior: 'auto' });
        return;
      }
      if (message.type === 'cmc-holo-scroll') {
        if (!immersive || typeof message.deltaY !== 'number' || !Number.isFinite(message.deltaY)) return;
        stopScrollInertia();
        window.scrollBy({ top: Math.max(-1200, Math.min(1200, -message.deltaY)), behavior: 'auto' });
        return;
      }
      if (message.type === 'cmc-holo-scroll-inertia') {
        if (!immersive || typeof message.velocity !== 'number' || !Number.isFinite(message.velocity)) return;
        stopScrollInertia();
        let velocity = Math.max(-2.5, Math.min(2.5, message.velocity));
        let previousTime = performance.now();
        const step = (time: number) => {
          const elapsed = Math.min(32, time - previousTime);
          previousTime = time;
          window.scrollBy({ top: velocity * elapsed, behavior: 'auto' });
          velocity *= Math.exp(-elapsed / 240);
          if (Math.abs(velocity) > 0.025) scrollInertiaFrame = requestAnimationFrame(step);
          else scrollInertiaFrame = 0;
        };
        scrollInertiaFrame = requestAnimationFrame(step);
        return;
      }
      // The Teacher Command Center lives on its own page now, so a selection of
      // the classroom node hands straight off to it instead of routing the
      // in-app world. The sphere has already cleared its focus and returned to
      // the resting orbit, so nothing is left zoomed behind the new page.
      if (message.type === 'cmc-holo-open-page') {
        if (typeof message.route !== 'string') return;
        if (message.route !== TEACHER_COMMAND_CENTER_ROUTE) return;
        if (galaxyActive && flyToPage) { flyToPage(TEACHER_COMMAND_CENTER_ROUTE, undefined, readPortalOrigin(message.origin)); return; }
        recordDiscovery?.(TEACHER_COMMAND_CENTER_ROUTE);
        window.location.assign(TEACHER_COMMAND_CENTER_PAGE);
        return;
      }
      if (message.type === 'cmc-holo-open-subject') {
        if (typeof message.route !== 'string' || !Object.prototype.hasOwnProperty.call(KHMER_SUBJECT_PAGES, message.route)) return;
        const subject = KHMER_SUBJECT_PAGES[message.route];
        if (galaxyActive && flyToPage) { flyToPage(message.route, subject.title, readPortalOrigin(message.origin)); return; }
        window.location.assign(subject.href);
        return;
      }
      if (message.type !== 'cmc-holo-navigate' || typeof message.route !== 'string') return;
      // The iframe may navigate only to a known in-app page or the direct
      // Teacher Command Center neural-core route (not part of the page menu).
      if (message.route !== TEACHER_COMMAND_CENTER_ROUTE && !SITE_PAGES.some((page) => page.id === message.route)) return;
      if (galaxyActive && flyToPage) flyToPage(message.route, undefined, readPortalOrigin(message.origin));
      else window.location.hash = message.route;
    };

    type DragGesture = {
      pointerId: number;
      pointerType: 'mouse' | 'touch';
      startX: number;
      startY: number;
      lastX: number;
      lastY: number;
      pressTarget: EventTarget;
      mode: 'pending' | 'rotate' | 'scroll' | 'ignore';
      scrollOnly: boolean;
    };
    let gesture: DragGesture | null = null;
    let suppressClickUntil = 0;
    let suppressClickTarget: EventTarget | null = null;
    const sendDrag = (phase: 'start' | 'move' | 'end', dx = 0, dy = 0) => {
      sphereFrame.current?.contentWindow?.postMessage(
        { type: 'cmc-holo-drag', phase, dx, dy },
        window.location.origin,
      );
    };
    const onPointerDown = (event: PointerEvent) => {
      const isMouse = event.pointerType === 'mouse' && event.button === 0;
      const isTouch = event.pointerType === 'touch';
      if (!immersive || (!isMouse && !isTouch) || !event.isPrimary) return;
      if (!(event.target instanceof Element)) return;
      const worldPanel = event.target.closest('.cmc-world-panel');
      const target = event.target;
      if (!worldPanel || worldPanel.hasAttribute('data-learning-surface') || target.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return;
      const onControl = target.closest('a, button, [role="button"], [role="tab"], [role="menuitem"]');
      if (isMouse && onControl) return;
      gesture = {
        pointerId: event.pointerId,
        pointerType: isTouch ? 'touch' : 'mouse',
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        pressTarget: event.target,
        mode: 'pending',
        scrollOnly: isTouch && Boolean(onControl),
      };
      suppressClickTarget = null;
      if (isMouse && target instanceof HTMLElement) {
        try { target.setPointerCapture(event.pointerId); } catch { /* Best-effort; some targets cannot capture. */ }
      }
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!gesture || gesture.pointerId !== event.pointerId) return;
      const dx = event.clientX - gesture.lastX;
      const dy = event.clientY - gesture.lastY;
      const travelX = event.clientX - gesture.startX;
      const travelY = event.clientY - gesture.startY;
      gesture.lastX = event.clientX;
      gesture.lastY = event.clientY;
      if (gesture.mode === 'pending' && Math.hypot(travelX, travelY) > 8) {
        if (gesture.pointerType === 'mouse') {
          gesture.mode = 'rotate';
        } else if (gesture.scrollOnly) {
          gesture.mode = Math.abs(travelY) > Math.abs(travelX) ? 'scroll' : 'ignore';
        } else {
          gesture.mode = Math.abs(travelY) > Math.abs(travelX) * 1.15 ? 'scroll' : 'rotate';
        }
        if (gesture.mode === 'rotate') sendDrag('start');
      }
      if (gesture.mode === 'scroll') {
        // Let the browser own vertical scrolling over real page content so
        // native momentum, accessibility, and nested scroll areas keep working.
        return;
      }
      if (gesture.mode !== 'rotate') return;
      if (event.cancelable) event.preventDefault();
      sendDrag('move', dx, dy);
    };
    const finishGesture = (event: PointerEvent) => {
      if (!gesture || gesture.pointerId !== event.pointerId) return;
      if (gesture.mode === 'rotate') sendDrag('end');
      if (gesture.mode !== 'pending') {
        suppressClickTarget = gesture.pressTarget;
        suppressClickUntil = Date.now() + 300;
      }
      gesture = null;
    };
    const onClick = (event: MouseEvent) => {
      if (event.detail === 0 || !suppressClickTarget || Date.now() > suppressClickUntil) return;
      if (!event.composedPath().includes(suppressClickTarget)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      suppressClickUntil = 0;
      suppressClickTarget = null;
    };

    window.addEventListener('message', handleSphereMessage);
    if (immersive && galaxyActive) {
      window.addEventListener('pointerdown', onPointerDown, true);
      window.addEventListener('pointermove', onPointerMove, { capture: true, passive: false });
      window.addEventListener('pointerup', finishGesture, true);
      window.addEventListener('pointercancel', finishGesture, true);
      window.addEventListener('click', onClick, true);
    }
    return () => {
      stopScrollInertia();
      unregisterNexusActions?.();
      for (const requestId of pendingVoiceActions.keys()) settleVoiceAction(requestId, false);
      latestRegistry = [];
      window.removeEventListener('message', handleSphereMessage);
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointermove', onPointerMove, true);
      window.removeEventListener('pointerup', finishGesture, true);
      window.removeEventListener('pointercancel', finishGesture, true);
      window.removeEventListener('click', onClick, true);
    };
  }, [immersive, galaxyActive, flyToPage, cancelFlight, recordDiscovery, onOpenCore, onOpenAtlas, onCoreDialogueReady, decideSelectedRoute, transiting, syncCatalogToSphere, onNexusDestinations, onNexusContextChange, registerNexusActionHandler]);

  return (
    <section
      id={DIRECTORY_HASH}
      className={immersive ? 'cmc-sphere-environment' : 'cmc-directory cmc-directory--sphere'}
      aria-label="Explore Creative Minds Network sections"
    >
      <div className={immersive ? 'cmc-sphere-environment__frame' : 'cmc-sphere-frame-wrap'}>
        {/* spherev: bump together with the service-worker CACHE_VERSION on
            sphere-page changes so HTTP caching can never strand clients on a
            stale hologram-navigation.html at this stable URL */}
        <iframe
          ref={sphereFrame}
          onLoad={() => { sphereFrameReady.current = true; syncGalaxy(); syncHeaderClearance(); syncVoice(); sphereFrame.current?.contentWindow?.postMessage({ type: 'cmc-holo-registry-request' }, window.location.origin); }}
          className={`cmc-sphere-frame${immersive ? ' cmc-sphere-frame--immersive' : ''}`}
          src={`${import.meta.env.BASE_URL}hologram-navigation.html?spherev=188${immersive ? '&embedded=1' : ''}`}
          title="Holographic sphere navigation for Creative Minds Network"
          loading={immersive ? 'eager' : 'lazy'}
          allow="fullscreen"
        />
      </div>
      <p className="sr-only">Use Explore galaxy or zoom out to chart the sectors. Scan unknown signals and investigate artifacts to find more destinations. Drag to rotate the command sphere, or choose one of its nodes to enter a category. On touch screens, swipe vertically to scroll the page, swipe horizontally to rotate, and pinch to zoom.</p>
    </section>
  );
}

/** The strip at the top of a section page: return to the sphere, show the
 *  current location, and link to the previous / next page. */
export function PageBar({ page, flyToPage, onOpenAtlas, admin = false }: { page: SitePage; flyToPage?: FlyToPage; onOpenAtlas?: () => void; admin?: boolean }) {
  const group = PAGE_GROUPS.find((g) => g.id === page.group);
  const around = neighbours(page.id, admin);
  return (
    <nav className="cmc-page-bar" aria-label="This page">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-5 sm:px-8 lg:px-12">
        <a href={`#${DIRECTORY_HASH}`} className="cmc-page-bar-back">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to sphere
        </a>
        {onOpenAtlas && <button type="button" className="cmc-atlas-entry" onClick={onOpenAtlas}>Star Atlas</button>}
        <p className="cmc-page-bar-crumb">
          {group && <span>{group.title}</span>}
          <span aria-hidden="true">/</span>
          <strong aria-current="page">{page.title}</strong>
        </p>
        {around && (
          <span className="cmc-page-bar-steps">
            <a href={`#${around.previous.id}`} onClick={(event) => travelByLink(event, around.previous, flyToPage)} title={`Previous: ${around.previous.title}`} aria-label={`Previous page: ${around.previous.title}`}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <a href={`#${around.next.id}`} onClick={(event) => travelByLink(event, around.next, flyToPage)} title={`Next: ${around.next.title}`} aria-label={`Next page: ${around.next.title}`}>
              <span className="hidden sm:inline">{around.next.title}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </span>
        )}
      </div>
    </nav>
  );
}

/** The other pages of the same group, at the foot of a section page. */
export function MoreInGroup({ page, flyToPage, admin = false }: { page: SitePage; flyToPage?: FlyToPage; admin?: boolean }) {
  const group = PAGE_GROUPS.find((g) => g.id === page.group);
  const others = pagesInGroup(page.group).filter((other) => other.id !== page.id && (admin || other.id !== 'users-admin'));
  if (!group || others.length === 0) return null;
  return (
    <aside className="cmc-page-more" aria-label={`More in ${group.title}`}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="cmc-directory-group-head">
          <h3>More in {group.title}</h3>
          <span className="cmc-directory-rule" aria-hidden="true" />
          <a href={`#${DIRECTORY_HASH}`} className="cmc-page-more-all">All pages <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></a>
        </div>
        <div className="cmc-directory-grid">
          {others.map((other) => <PageCard key={other.id} page={other} flyToPage={flyToPage} />)}
        </div>
      </div>
    </aside>
  );
}
