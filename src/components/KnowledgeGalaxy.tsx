// KnowledgeGalaxy — the home directory as a map you can walk.
//
// Replaces the grid of cards under the hero with a sky of stars (pages) joined
// by lines (paths a learner could actually take). Drag to pan, scroll or pinch
// to zoom, click a star to open it and see what is one hop away.
//
// WHY SVG AND NOT CANVAS
// 27 stars is small, and SVG gives every star a real, focusable element for
// free: `role="button"`, `tabIndex`, hover and an accessible name. A canvas
// would need a hit-testing layer plus an invisible accessible twin, and two
// themes to redraw. The connectors are plain <line>s, so theme support is a
// colour change and zoom never re-renders pixels.
//
// MOTION BUDGET (docs/button-motion.md, docs/redesign-interaction-layer.md)
//   · pan and zoom write ONE transform on a single <g> — no per-star work;
//   · zoom is clamped; the wheel listener is non-passive on the map only, so
//     it can preventDefault without hijacking the page scroll elsewhere;
//   · pointer parallax is a CSS custom property written at most once a frame
//     and consumed by two transform layers — no layout, no filters;
//   · reduced motion: no entrance stagger, no parallax, no transitions.
//
// THE PART THAT MATTERS FOR LEARNING
// Clicking a star does not navigate — it opens the paths panel, which names
// the pages one hop away and offers to walk to them. "Discover a route" then
// plots a real shortest path across the map (galaxy.ts: pathBetween), so the
// learner can see, before clicking, that TOEFL → Teacher tools → Games is a
// route and why. That is the difference between a directory and a map.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mapSupported, pointerEffectsSupported } from '../lib/pointerEffects';
import {
  ArrowRight, ArrowUpRight, Compass, Minus, Plus, RotateCcw, Shuffle, Sparkles, X,
} from 'lucide-react';
import {
  buildAdjacency, layoutStars, liveEdges, matchIds, neighboursOf, placeLabels, shortLabel,
  skyFor, suggestRoute,
  type SkyFit,
  type Star,
} from '../lib/galaxy';
import {
  PAGE_GROUPS, SITE_PAGES, type PageGroupId, type SitePage,
} from '../lib/sitePages';
import { PAGE_ICONS } from './pageIcons';
import { useMapOwnership } from '../hooks/useMapOwnership';

/**
 * Map labels. A truncated page title is worse than a short one: "Daily
 * assessment…" is noise, "Records" is a place. The full title, blurb and link
 * always appear in the paths panel and the star's accessible name, so the map
 * only has to be recognisable at a glance.
 */
const MAP_LABEL: Record<string, string> = {
  announcements: 'Announcements',
  news: 'Education news',
  'daily-assessment': 'Records',
  'toefl-ibt-mock': 'TOEFL iBT',
  'toefl-itp-planner': 'ITP planner',
  'toefl-junior-assessments': 'TOEFL Junior',
  'toefl-mini-test': 'Mini mock',
  'brain-lounge': 'Brain Lounge',
  games: 'Games',
  'gep-isec': 'GEP & ISEC',
  'kid-grades': 'Kid 5–12',
  library: 'Reading room',
  resources: 'Resources',
  'interactive-demo': 'Try it live',
  'live-results': 'Live results',
  'lms-workspace': 'Studio',
  'teacher-tools': 'Teacher tools',
  faq: 'Questions',
  features: 'Features',
  'get-started': 'Get started',
  'practice-notes': 'Practice notes',
  pricing: 'Pricing',
  'roi-calc': 'Time calculator',
  toolkit: 'Inside CMC',
  'users-admin': 'Users & teachers',
  'whats-live': 'What is live',
};

const mapLabel = (page: SitePage) => MAP_LABEL[page.id] ?? shortLabel(page.title, 15);

/** The stars that keep their name on a narrow pane. On a phone the map is
 *  ~350px wide; 26 labels at 11px cannot all fit, and hiding all of them would
 *  leave a scatter of anonymous dots. So the sky keeps one landmark per
 *  constellation — enough to orient — and every other name appears on hover,
 *  focus or search. */
const ANCHOR_LABELS = new Set([
  'announcements', 'toefl-ibt-mock', 'games', 'teacher-tools', 'pricing', 'library',
]);

/** Reading order of the constellations, left to right across the sky. */
const GROUP_ORDER: PageGroupId[] = ['news', 'tests', 'programs', 'classroom', 'about'];

/** Short constellation names, printed faintly inside each halo. */
const GROUP_LABEL: Record<PageGroupId, string> = {
  news: 'News',
  tests: 'Tests & practice',
  programs: 'Programs & materials',
  classroom: 'Classroom',
  about: 'About CMC',
};

const MIN_ZOOM = 0.6;
const MAX_ZOOM = 2.6;

/** Below this pane ratio a 2:1 sky letterboxes into a band; use the compact one. */
const WIDE_FIT_RATIO = 1.45;

/** Ink widths, in sky units, tuned so a star reads ~9 screen px and a name
 *  ~11 on both skies. The compact sky is much narrower, so its units are
 *  bigger: 116 units across a 350px phone is ~3px per unit. */
const INK = {
  wide: { label: 2.3, core: 1.1, ring: 3.4, halo: 6.2, hit: 4.4, cluster: 1.9 },
  compact: { label: 3.4, core: 1.7, ring: 4.6, halo: 8.4, hit: 6.2, cluster: 2.8 },
} as const;

interface View { x: number; y: number; k: number }
const HOME_VIEW: View = { x: 0, y: 0, k: 1 };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));


export interface KnowledgeGalaxyProps {
  /** Current text of the directory's search box (owned by SectionDirectory so
   *  both surfaces share one input). */
  query?: string;
}

export function KnowledgeGalaxy({ query = '' }: KnowledgeGalaxyProps) {
  const [supported, setSupported] = useState(false);
  const [fit, setFit] = useState<SkyFit>('wide');

  const sky = useMemo(() => skyFor(fit), [fit]);
  const ink = INK[fit];
  const stars = useMemo(() => layoutStars(SITE_PAGES, fit), [fit]);
  const edges = useMemo(() => liveEdges(), []);
  const adjacency = useMemo(() => buildAdjacency(), []);
  const starById = useMemo(() => new Map(stars.map((star) => [star.page.id, star])), [stars]);
  /** Label side per star: above, below, left or right, chosen to avoid
   *  overprinting names (see placeLabels in lib/galaxy.ts). */
  const labels = useMemo(() => placeLabels(stars, sky), [stars, sky]);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [view, setView] = useState<View>(HOME_VIEW);
  const [dragging, setDragging] = useState(false);
  const [route, setRoute] = useState<string[]>([]);
  const [routeCount, setRouteCount] = useState(0);
  const [note, setNote] = useState('');

  // Which sky to compose for the pane we actually got. Measured on the stage,
  // not the window: the panel column changes the stage's ratio, not the
  // viewport's.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      setFit(rect.width / rect.height >= WIDE_FIT_RATIO ? 'wide' : 'compact');
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [supported]);

  // Decide once on mount (never during render: matchMedia is a browser-only
  // read, and the server/first paint must stay deterministic).
  useEffect(() => {
    // The capability read itself must not run during render (matchMedia is a
    // browser read and the first paint has to match the server's), but the
    // decision it makes is one-shot, so it is a functional update.
    const decide = () => setSupported(() => mapSupported());
    decide();
  }, []);
  useMapOwnership(supported);

  const svgRef = useRef<SVGSVGElement>(null);
  const starRefs = useRef(new Map<string, SVGGElement>());

  const matched = useMemo(() => matchIds(SITE_PAGES, query), [query]);
  const searching = query.trim().length > 0;
  const activeStar = activeId ? starById.get(activeId) : undefined;
  const activePage = activeStar?.page;
  const activeNeighbours = useMemo(() => (activeId ? neighboursOf(activeId) : []), [activeId]);

  /** Edge keys (`a~b`, sorted) along the suggested route, for the bright trail. */
  const routeKeys = useMemo(() => {
    const keys = new Set<string>();
    for (let i = 0; i < route.length - 1; i += 1) {
      keys.add([route[i], route[i + 1]].sort().join('~'));
    }
    return keys;
  }, [route]);

  const clampView = useCallback((next: View): View => ({
    x: clamp(next.x, -sky.w * 0.3, sky.w * 0.3),
    y: clamp(next.y, -sky.h * 0.3, sky.h * 0.3),
    k: clamp(next.k, MIN_ZOOM, MAX_ZOOM),
  }), []);

  const zoomBy = useCallback((factor: number) => {
    setView((current) => clampView({ ...current, k: current.k * factor }));
  }, [clampView]);

  /* ---- pan and pinch -------------------------------------------------
     One pointer pans. Two pointers pinch-zoom around their midpoint.
     A star keeps its own click; everything else is the sky.

     Why pinch is hand-rolled rather than left to the browser: the map is an
     SVG the site draws, and the browser's own pinch scales the whole page
     (text, navbar and all), which is not zooming the map. `touch-action` in
     galaxy.css hands us the gesture instead.
  --------------------------------------------------------------------- */
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{
    pointerId: number; startX: number; startY: number;
    originX: number; originY: number; moved: boolean;
  } | null>(null);
  const pinch = useRef<{ distance: number; k: number } | null>(null);

  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      // second finger: switch from panning to pinching
      const [a, b] = [...pointers.current.values()];
      pinch.current = { distance: Math.hypot(a.x - b.x, a.y - b.y) || 1, k: view.k };
      drag.current = null;
      setDragging(true);
      return;
    }
    if ((event.target as Element).closest('[data-star]')) return; // a star keeps its click
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: view.x,
      originY: view.y,
      moved: false,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (pointers.current.has(event.pointerId)) {
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
    if (pinch.current && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const scale = distance / pinch.current.distance;
      const k = clamp(pinch.current.k * scale, MIN_ZOOM, MAX_ZOOM);
      setView((current) => clampView({ ...current, k }));
      return;
    }
    const state = drag.current;
    if (!state || state.pointerId !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;
    if (!state.moved && Math.hypot(dx, dy) > 3) {
      state.moved = true;
      setDragging(true); // only after real movement, so a plain click never flickers
    }
    // While panning on a touch screen the page has to stop scrolling, or the
    // map and the page fight for the finger.
    if (state.moved && event.pointerType !== 'mouse') event.preventDefault();
    // One drag across the stage moves the sky by a third of its width, so the
    // map follows the finger at a constant, comfortable rate on either sky.
    const scale = Math.min(sky.w / 3 / rect.width, sky.h / 2 / rect.height);
    setView(clampView({
      ...view,
      x: state.originX + dx * scale,
      y: state.originY + dy * scale,
    }));
  };

  const endDrag = (event?: React.PointerEvent<SVGSVGElement>) => {
    if (event) pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (!event || (drag.current && drag.current.pointerId === event.pointerId)) drag.current = null;
    if (pointers.current.size === 0) setDragging(false);
  };

  /* ---- zoom: wheel and pinch ---------------------------------------- */
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    let frame = 0;
    let pending = 1;
    const flush = () => {
      frame = 0;
      const factor = pending;
      pending = 1;
      setView((current) => ({ ...current, k: clamp(current.k * factor, MIN_ZOOM, MAX_ZOOM) }));
    };
    const onWheel = (event: WheelEvent) => {
      // Leave ctrl+wheel (browser zoom) and shift+wheel (horizontal scroll) alone.
      if (event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      pending *= event.deltaY > 0 ? 0.92 : 1.08;
      if (!frame) frame = window.requestAnimationFrame(flush);
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      svg.removeEventListener('wheel', onWheel);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [supported]);

  /* ---- pointer parallax on the dust layers (one write per frame) ----- */
  const stageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    // Parallax needs a pointer that can hover; a touch screen gets stillness.
    if (!pointerEffectsSupported()) return;
    let frame = 0;
    let px = 0;
    let py = 0;
    const flush = () => {
      frame = 0;
      stage.style.setProperty('--galaxy-px', px.toFixed(3));
      stage.style.setProperty('--galaxy-py', py.toFixed(3));
    };
    const onMove = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      px = clamp((event.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5);
      py = clamp((event.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5);
      if (!frame) frame = window.requestAnimationFrame(flush);
    };
    stage.addEventListener('pointermove', onMove);
    return () => {
      stage.removeEventListener('pointermove', onMove);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [supported]);

  /* ---- selection ----------------------------------------------------- */
  const choose = useCallback((page: SitePage, announce = true) => {
    setActiveId((current) => (current === page.id ? null : page.id));
    setRoute([]);
    setRouteCount(0);
    if (announce) setNote(`${page.title}: one hop from ${adjacency.get(page.id)?.size ?? 0} pages`);
  }, [adjacency]);

  const discover = () => {
    const from = activePage?.id ?? 'announcements';
    // Rotate through the suggestions on repeat presses, deterministically.
    const nextCount = routeCount + 1;
    setRouteCount(nextCount);
    const path = suggestRoute(from, nextCount);
    setRoute(path);
    setActiveId(from);
    setNote(path.length
      ? `Route to ${starById.get(path[path.length - 1])?.page.title ?? 'a new page'}: ${path.length - 1} steps`
      : 'No route found');
  };

  /** Spatial keyboard navigation: the arrow key picks the nearest star in
   *  that direction, so the map can be walked without a mouse. */
  const focusDirection = (fromId: string, dx: number, dy: number) => {
    const from = starById.get(fromId);
    if (!from) return;
    let best: Star | undefined;
    let bestScore = Infinity;
    for (const star of stars) {
      if (star.page.id === fromId) continue;
      const vx = star.x - from.x;
      const vy = star.y - from.y;
      const along = vx * dx + vy * dy;
      if (along <= 1.5) continue; // not in this direction
      const across = Math.abs(vx * dy - vy * dx);
      const score = along + across * 1.6; // prefer straight ahead
      if (score < bestScore) { bestScore = score; best = star; }
    }
    if (best) starRefs.current.get(best.page.id)?.focus();
  };

  const onStarKeyDown = (event: React.KeyboardEvent<SVGGElement>, page: SitePage) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      choose(page);
      return;
    }
    const arrows: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
    };
    const dir = arrows[event.key];
    if (dir) {
      event.preventDefault();
      event.stopPropagation();
      focusDirection(page.id, dir[0], dir[1]);
    }
  };

  const onStageKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget && (event.target as Element).closest?.('[data-star]')) return;
    if (event.key === '+' || event.key === '=') { event.preventDefault(); zoomBy(1.15); }
    else if (event.key === '-' || event.key === '_') { event.preventDefault(); zoomBy(0.87); }
    else if (event.key === '0') { event.preventDefault(); setView(HOME_VIEW); }
    else if (event.key === 'Escape') { setActiveId(null); setRoute([]); }
  };

  /* Which stars stay bright: the focused star plus its one-hop neighbours. */
  const lit = useMemo(() => {
    const focus = hoverId ?? activeId;
    if (!focus) return null;
    return new Set<string>([focus, ...(adjacency.get(focus) ?? [])]);
  }, [hoverId, activeId, adjacency]);

  /** Constellation captions, in reading order across the foot of the stage.
   *  Laid out by the flex row rather than by map coordinates: captions are
   *  screen-pixel text, while a star position is sky geometry, and mixing the
   *  two is how the first pass printed "ABOUT CMC NEWS" as one word. */
  const captions = useMemo(() => GROUP_ORDER.map((group) => {
    const groupStars = stars.filter((star) => star.page.group === group);
    return {
      group,
      label: GROUP_LABEL[group],
      empty: searching && !groupStars.some((s2) => matched.has(s2.page.id)),
    };
  }), [stars, searching, matched]);

  const routeEnds = route.length > 1 ? new Set([route[0], route[route.length - 1]]) : new Set<string>();
  const zoomPercent = Math.round(view.k * 100);

  if (!supported) return null;

  return (
    <div className="cmc-galaxy">
      <div className="cmc-galaxy-bar">
        <p className="cmc-galaxy-hint" id="cmc-galaxy-hint">
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          Drag to pan · scroll or pinch to zoom · click a star to see its paths
        </p>
        <div className="cmc-galaxy-controls">
          <button type="button" onClick={discover}>
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            Discover a route
          </button>
          <span className="cmc-galaxy-divider" aria-hidden="true" />
          <button type="button" onClick={() => zoomBy(1.15)} aria-label="Zoom in" title="Zoom in (+)">
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="cmc-galaxy-zoom" aria-hidden="true">{zoomPercent}%</span>
          <button type="button" onClick={() => zoomBy(0.87)} aria-label="Zoom out" title="Zoom out (−)">
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => { setView(HOME_VIEW); setActiveId(null); setRoute([]); }} aria-label="Recentre the map" title="Recentre (0)">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="cmc-galaxy-frame">
        <div
          ref={stageRef}
          className={`cmc-galaxy-stage ${dragging ? 'is-dragging' : ''}`}
          role="group"
          aria-label="Knowledge galaxy: 27 pages drawn as stars joined by paths"
          aria-describedby="cmc-galaxy-hint"
          tabIndex={0}
          onKeyDown={onStageKeyDown}
        >
          {/* Two dust layers that drift against the pointer — transform only. */}
          <span className="cmc-galaxy-dust cmc-galaxy-dust--far" aria-hidden="true" />
          <span className="cmc-galaxy-dust cmc-galaxy-dust--near" aria-hidden="true" />

          <svg
            ref={svgRef}
            className="cmc-galaxy-svg"
            viewBox={`0 0 ${sky.w} ${sky.h}`}
            preserveAspectRatio="xMidYMid meet"
            aria-hidden={false}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => endDrag()}
            onPointerCancel={() => endDrag()}
            onPointerLeave={() => { setHoverId(null); endDrag(); }}
          >
            <defs>
              {/* One gradient, five colours: `currentColor` is set per cluster,
                  so each constellation glows in its own hue for the cost of a
                  single paint server. */}
              <radialGradient id="galaxy-nebula" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.17" />
                <stop offset="55%" stopColor="currentColor" stopOpacity="0.07" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </radialGradient>
            </defs>

            <g
              className="cmc-galaxy-world"
              aria-label="Constellations"
              style={{ '--galaxy-zoom': view.k } as React.CSSProperties}
              transform={`translate(${view.x} ${view.y}) translate(${sky.w / 2} ${sky.h / 2}) scale(${view.k}) translate(${-sky.w / 2} ${-sky.h / 2})`}
            >
              {GROUP_ORDER.map((group) => {
                const groupStars = stars.filter((star) => star.page.group === group);
                if (!groupStars.length) return null;
                const cx = groupStars.reduce((sum, star) => sum + star.x, 0) / groupStars.length;
                const cy = groupStars.reduce((sum, star) => sum + star.y, 0) / groupStars.length;
                const spread = Math.max(sky.h * 0.13, ...groupStars.map((star) => Math.hypot(star.x - cx, star.y - cy) * 2.2));
                return (
                  <g key={`cluster-${group}`} className="cmc-galaxy-cluster" data-group={group}>
                    <ellipse
                      className="cmc-galaxy-nebula"
                      cx={cx}
                      cy={cy}
                      rx={spread * 1.5}
                      ry={spread * 0.95}
                    />
                  </g>
                );
              })}

              <g className="cmc-galaxy-edges" aria-hidden="true">
                {edges.map(({ a, b }) => {
                  const from = starById.get(a);
                  const to = starById.get(b);
                  if (!from || !to) return null;
                  const key = [a, b].sort().join('~');
                  const onRoute = routeKeys.has(key);
                  const isLit = onRoute || (!!lit && lit.has(a) && lit.has(b));
                  // A curve, not a line: two paths between the same
                  // constellations would otherwise lie on top of each other, and
                  // straight strokes across a 2:1 sky read as a grid. The bend
                  // is a fixed fraction of the span and flips by edge name, so
                  // it is deterministic and never exits the stage.
                  const dx = to.x - from.x;
                  const dy = to.y - from.y;
                  const span = Math.hypot(dx, dy) || 1;
                  const bend = (key.charCodeAt(0) % 2 === 0 ? 1 : -1) * Math.min(14, span * 0.16);
                  const cx = (from.x + to.x) / 2 - (dy / span) * bend;
                  const cy = (from.y + to.y) / 2 + (dx / span) * bend;
                  return (
                    <path
                      key={key}
                      d={`M${from.x.toFixed(2)} ${from.y.toFixed(2)} Q${cx.toFixed(2)} ${cy.toFixed(2)} ${to.x.toFixed(2)} ${to.y.toFixed(2)}`}
                      className="cmc-galaxy-edge"
                      data-lit={isLit ? 'true' : undefined}
                      data-route={onRoute ? 'true' : undefined}
                      data-dim={searching && !(matched.has(a) && matched.has(b)) ? 'true' : undefined}
                    />
                  );
                })}
              </g>

              <g className="cmc-galaxy-stars">
                {stars.map((star, index) => {
                  const { page } = star;
                  const dim = searching && !matched.has(page.id);
                  const isActive = activeId === page.id;
                  const isLit = !!lit?.has(page.id);
                  const onRoute = routeEnds.has(page.id) || route.includes(page.id);
                  // Narrow panes label selectively (see ANCHOR_LABELS): the
                  // landmarks stay, and a name appears as soon as it matters.
                  const labelled = fit === 'wide'
                    || ANCHOR_LABELS.has(page.id)
                    || isLit
                    || isActive
                    || (searching && matched.has(page.id))
                    || onRoute;
                  const placement = labels.get(page.id) ?? { dx: 0, dy: -4.6, anchor: 'middle' as const };
                  return (
                    <g
                      key={page.id}
                      ref={(node) => {
                        if (node) starRefs.current.set(page.id, node);
                        else starRefs.current.delete(page.id);
                      }}
                      data-star
                      data-page={page.id}
                      data-group={page.group}
                      className="cmc-galaxy-star"
                      data-active={isActive ? 'true' : undefined}
                      data-lit={isLit ? 'true' : undefined}
                      data-route={onRoute ? 'true' : undefined}
                      data-dim={dim ? 'true' : undefined}
                      transform={`translate(${star.x} ${star.y})`}
                      style={{ '--star-i': index } as React.CSSProperties}
                      role="button"
                      tabIndex={0}
                      aria-label={`${page.title}. ${page.blurb}`}
                      aria-pressed={isActive}
                      onClick={() => choose(page)}
                      onKeyDown={(event) => onStarKeyDown(event, page)}
                      onPointerEnter={() => setHoverId(page.id)}
                      onPointerLeave={() => setHoverId((current) => (current === page.id ? null : current))}
                      onFocus={() => setHoverId(page.id)}
                      onBlur={() => setHoverId((current) => (current === page.id ? null : current))}
                    >
                      <circle className="cmc-galaxy-star-hit" r={ink.hit} />
                      <circle className="cmc-galaxy-star-glow" r={ink.halo} />
                      <circle className="cmc-galaxy-star-ring" r={ink.ring} />
                      <circle className="cmc-galaxy-star-core" r={isActive ? ink.core * 1.4 : ink.core} />
                      <text
                        className="cmc-galaxy-star-label"
                        data-hidden={labelled ? undefined : 'true'}
                        x={placement.dx}
                        y={placement.dy}
                        textAnchor={placement.anchor}
                        style={{ fontSize: ink.label / view.k }}
                        data-far={lit && !isLit && !isActive ? 'true' : undefined}
                      >
                        {mapLabel(page)}
                      </text>
                    </g>
                  );
                })}
              </g>
            </g>
          </svg>

          <div className="cmc-galaxy-captions" aria-hidden="true">
            {captions.map(({ group, label, empty }) => (
              <span
                key={group}
                className="cmc-galaxy-caption"
                data-group={group}
                data-dim={empty ? 'true' : undefined}
              >
                {label}
              </span>
            ))}
          </div>

          {searching && matched.size === 0 && (
            <p className="cmc-galaxy-no-hit" role="status">
              No star matches “{query}”. Try “TOEFL”, “games” or “teacher”.
            </p>
          )}
        </div>

        {/* The paths panel: what is one hop away, and where a route leads. */}
        <aside className="cmc-galaxy-paths" aria-live="polite" aria-atomic="false">
          {!activePage ? (
            <div className="cmc-galaxy-empty">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              <h3>Pick a star</h3>
              <p>
                Every star is a page. The lines are one-step paths between them — pick one to
                see where it leads, or let CMC plot a route for you.
              </p>
              <button type="button" className="cmc-galaxy-empty-cta" onClick={discover}>
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                Discover a route
              </button>
              <ul className="cmc-galaxy-legend">
                {PAGE_GROUPS.map((group) => (
                  <li key={group.id} data-group={group.id}>
                    <span className="cmc-galaxy-legend-dot" aria-hidden="true" />
                    {group.title}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="cmc-galaxy-body">
              <div className="cmc-galaxy-body-head">
                <span className="cmc-galaxy-body-icon" data-group={activePage.group} aria-hidden="true">
                  {(() => { const Icon = PAGE_ICONS[activePage.icon]; return <Icon className="h-4 w-4" />; })()}
                </span>
                <div>
                  <h3>{activePage.title}</h3>
                  <p>{activePage.blurb}</p>
                </div>
                <button
                  type="button"
                  className="cmc-galaxy-close"
                  onClick={() => { setActiveId(null); setRoute([]); }}
                  aria-label="Close the paths panel"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <a href={`#${activePage.id}`} className="cmc-galaxy-open">
                Open this page
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>

              {route.length > 1 && (
                <div className="cmc-galaxy-route">
                  <p className="cmc-galaxy-label">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    A route worth walking — {route.length - 1} step{route.length === 2 ? '' : 's'}
                  </p>
                  <ol>
                    {route.map((id, index) => {
                      const page = starById.get(id)?.page;
                      if (!page) return null;
                      return (
                        <li key={id} data-current={index === route.length - 1 ? 'true' : undefined}>
                          <button
                            type="button"
                            onClick={() => { setActiveId(id); setRoute([]); }}
                            title={page.blurb}
                          >
                            {page.title}
                          </button>
                          {index < route.length - 1 && <ArrowRight className="h-3 w-3" aria-hidden="true" />}
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}

              <p className="cmc-galaxy-label">
                One hop away — {activeNeighbours.length} page{activeNeighbours.length === 1 ? '' : 's'}
              </p>
              <ul className="cmc-galaxy-list">
                {activeNeighbours.map((near) => (
                  <li key={near.id}>
                    <button type="button" onClick={() => { setActiveId(near.id); setRoute([]); }}>
                      <span className="cmc-galaxy-list-dot" data-group={near.group} aria-hidden="true" />
                      {near.title}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      <p className="sr-only" aria-live="polite">{note}</p>
    </div>
  );
}
