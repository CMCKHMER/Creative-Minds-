// KnowledgeGalaxy — the home directory as an explorable universe.
//
// Six galaxies, 26 worlds. Each node is a page; each curved energy link is a
// one-hop path a learner can actually take. Drag to travel, wheel or pinch to
// zoom from the whole universe onto a single world, click a world to open its
// dossier: what is next to it, what is live on it, and where CMC suggests you
// go from here.
//
// ── ARCHITECTURE ────────────────────────────────────────────────────────
// Four surfaces, each doing the one job it is good at:
//
//   canvas BITFIELD   depth starfield + parallax dust
//   canvas FLOW       photons travelling the energy links
//   SVG    STRUCTURE  link splines, galaxy boundaries and fog, orbit hint
//   HTML   NODES      one absolutely-positioned <button> per world
//
// The worlds are HTML on purpose. A real button gives focus, Enter/Space, an
// accessible name and a finger-sized hit area for free, and its size can be a
// CSS value that scales with zoom (--node-scale) instead of being re-laid-out
// every frame. Canvas would need a hit test and an invisible accessible twin;
// SVG text would need font-size hacks to stay legible at every zoom level.
//
// Panning and zooming write ONE CSS transform to the node layer and one
// `transform` to the SVG group — no React re-render per frame, and the node
// loop is memoised per star so a pan does not touch 26 components.
//
// ── HONESTY RULES ───────────────────────────────────────────────────────
//   · Node size is EARNED: tier comes from the page's degree in the real link
//     graph (galaxy.ts). TOEFL iBT is a planet because seven worlds lead to it.
//   · Heat is OBSERVED: from the public results feed only. With no results
//     there is no hotspot and the panel says so.
//   · The suggested route is a REAL shortest path (suggestRoute), not an arc
//     drawn to look good.
//   · Progress and milestone beacons are the learner's own local record
//     (lib/progress.ts) — not a second, invented gamification layer.
//
// ── MOTION BUDGET (docs/button-motion.md) ───────────────────────────────
// One rAF loop for both canvases (hooks/useGalaxyEngine), stopped when the
// stage is off-screen or the tab is hidden. Reduced motion draws a single
// still frame and never starts the loop. Pan and zoom are transforms. No
// blur filters and no blend modes on anything that moves.

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  ArrowRight, ArrowUpRight, Compass, Crosshair, Minus, Navigation, Plus, RotateCcw,
  Shuffle, Sparkles, X, Zap,
} from 'lucide-react';
import {
  GALAXIES, GALAXY_BY_ID, anchorsFor, anchorLinks, bandFor, buildLinks, clampPan,
  heatWeights, layoutSystems, linkCurve, placeNodeLabels, requiredGap, visibleSky,
  type Anchor, type GalaxyId, type SystemStar, type ZoomBand,
} from '../lib/knowledgeGalaxy';
import { matchIds, skyFor, suggestRoute, type SkyFit } from '../lib/galaxy';
import { SITE_PAGES, type SitePage } from '../lib/sitePages';
import { EMPTY_SIGNALS, loadGalaxySignals, type GalaxySignals } from '../lib/galaxySignals';
import { mapSupported, pointerEffectsSupported } from '../lib/pointerEffects';
import { useMapOwnership } from '../hooks/useMapOwnership';
import { useGalaxyEngine, type FlowLink } from '../hooks/useGalaxyEngine';
import { useProgress } from '../hooks/useProgress';
import { PAGE_ICONS } from './pageIcons';
import { GalaxyNode } from './GalaxyNode';

/* ───────────────────────────── copy tables ───────────────────────────── */

/** Short names for the map. A truncated page title is noise; a name is a
 *  landmark. The full title, blurb and link live in the dossier. */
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

const label = (page: SitePage) => MAP_LABEL[page.id] ?? page.title;

/** Worlds that keep their name on a narrow pane — one landmark per galaxy. */
const ANCHOR_LABELS = new Set(['announcements', 'toefl-ibt-mock', 'games', 'teacher-tools', 'pricing', 'library']);

const GALAXY_LABEL: Record<GalaxyId, string> = {
  education: 'Education',
  assessment: 'Assessment',
  student: 'Student journey',
  classroom: 'Classroom',
  teacher: 'Teacher tools',
  ai: 'AI systems',
};

/** The six galaxy hues, as concrete colours for the SVG paint servers.
 *  SVG gradients cannot read a CSS custom property from the canvas page in
 *  every browser, so the fog is generated once per hue instead. */
const HUE_STOPS: ReadonlyArray<{ hue: string; color: string }> = [
  { hue: 'cyan', color: '#63e6ff' },
  { hue: 'azure', color: '#6aa8ff' },
  { hue: 'violet', color: '#b190ff' },
  { hue: 'gold', color: '#f0c87a' },
  { hue: 'teal', color: '#5fe3c4' },
  { hue: 'rose', color: '#ff8fb8' },
];

const MIN_ZOOM = 0.45;
const MAX_ZOOM = 3.2;
const WIDE_FIT_RATIO = 1.45;

interface View { x: number; y: number; k: number }
const HOME_VIEW: View = { x: 0, y: 0, k: 1 };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export interface KnowledgeGalaxyProps {
  /** The directory's search box, shared with the fallback grid. */
  query?: string;
}

/* ───────────────────────────── the map ───────────────────────────── */

export function KnowledgeGalaxy({ query = '' }: KnowledgeGalaxyProps) {
  const hintId = useId();
  const [supported, setSupported] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [fit, setFit] = useState<SkyFit>('wide');
  const [stageSize, setStageSize] = useState({ w: 0, h: 0 });

  const stageRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLCanvasElement>(null);
  const flowRef = useRef<HTMLCanvasElement>(null);
  const parallaxRef = useRef({ x: 0, y: 0 });

  const sky = useMemo(() => skyFor(fit), [fit]);

  const [signals, setSignals] = useState<GalaxySignals>(EMPTY_SIGNALS);
  const progress = useProgress();

  const [activeId, setActiveId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [view, setView] = useState<View>(HOME_VIEW);
  const [dragging, setDragging] = useState(false);
  const [route, setRoute] = useState<string[]>([]);
  const [routeCount, setRouteCount] = useState(0);
  const [note, setNote] = useState('');

  /* ---- model ------------------------------------------------------- */
  const stars = useMemo(() => layoutSystems(SITE_PAGES, fit), [fit]);
  const starById = useMemo(() => new Map(stars.map((star) => [star.page.id, star])), [stars]);
  const traffic = useMemo(() => heatWeights(signals.heat), [signals]);
  const links = useMemo(() => buildLinks(stars, undefined, traffic), [stars, traffic]);
  // The model lays out the names that are actually drawn — "TOEFL iBT", not
  // "TOEFL iBT full mock test" — so its collision boxes match the pixels.
  const labels = useMemo(
    () => placeNodeLabels(stars, sky, 17, (star) => (MAP_LABEL[star.page.id] ?? star.page.title).length),
    [stars, sky],
  );

  /** The box a world's name occupies, in sky units — the unit every collision
   *  check in this file works in. Shared by the constellation-name placer so
   *  a constellation never writes over a world's name. */
  const labelBoxes = useMemo(() => {
    const out: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    for (const star of stars) {
      const slot = labels.get(star.page.id);
      if (!slot || !slot.clear) continue;
      const width = Math.min(17, Math.max(3, (MAP_LABEL[star.page.id] ?? star.page.title).length * 0.52)) * 2;
      const x = star.x + slot.dx;
      const y = star.y + slot.dy;
      const left = slot.anchor === 'middle' ? x - width / 2 : slot.anchor === 'end' ? x - width : x;
      out.push({ x1: left, y1: y - 1.9, x2: left + width, y2: y + 1.2 });
    }
    return out;
  }, [stars, labels]);

  const adjacency = useMemo(() => {
    const map = new Map<string, Set<string>>();
    const add = (from: string, to: string) => {
      const set = map.get(from) ?? new Set<string>();
      set.add(to);
      map.set(from, set);
    };
    for (const link of links) { add(link.a, link.b); add(link.b, link.a); }
    return map;
  }, [links]);

  // Where each constellation's name goes. Six names in one sky will collide if
  // each one simply sits above its own cluster (Assessment and Student Journey
  // are neighbours), so they are placed greedily: above, below, then out to
  // either side, each candidate scored against the names already placed, the
  // worlds themselves, and the sky's edge.
  const galaxyLabel = useMemo(() => {
    const out = new Map<GalaxyId, { x: number; y: number; clear: boolean }>();
    const placed: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    const order = [...GALAXIES].sort((a, b) => b.pages.length - a.pages.length);
    for (const galaxy of order) {
      const members = stars.filter((star) => star.galaxy.id === galaxy.id);
      if (!members.length) continue;
      const cx = members.reduce((sum, star) => sum + star.x, 0) / members.length;
      const cy = members.reduce((sum, star) => sum + star.y, 0) / members.length;
      const half = Math.min(sky.w * 0.2, galaxy.name.length * 1.15);
      const top = Math.min(...members.map((star) => star.y - star.r));
      const bottom = Math.max(...members.map((star) => star.y + star.r));
      const left = Math.min(...members.map((star) => star.x - star.r));
      const right = Math.max(...members.map((star) => star.x + star.r));
      const off = galaxy.name.length * 0.62;
      // More candidates than there are galaxies' worth of neighbours: above,
      // further above, below, either side, and the two upper corners of the
      // boundary. The greedy pass picks the cheapest free one; if none is free
      // the name is dropped rather than printed over a world's name.
      const candidates: Array<{ x: number; y: number }> = [
        { x: cx, y: top - 5 },
        { x: cx, y: top - 9.6 },
        { x: cx, y: bottom + 6.6 },
        { x: cx, y: bottom + 10.8 },
        { x: left - off - half * 0.4, y: cy },
        { x: right + off + half * 0.4, y: cy },
        { x: cx - half * 0.9, y: top - 8 },
        { x: cx + half * 0.9, y: top - 8 },
        { x: cx, y: cy },
      ];
      let best = candidates[0];
      let bestCost = Infinity;
      for (const candidate of candidates) {
        const x = clamp(candidate.x, half + 1.5, sky.w - half - 1.5);
        const y = clamp(candidate.y, 4, sky.h - 4);
        const box = { x1: x - half, y1: y - 2.4, x2: x + half, y2: y + 2 };
        let cost = Math.abs(x - candidate.x) * 6 + Math.abs(y - candidate.y) * 6;
        for (const other of placed) {
          const ox = Math.min(box.x2, other.x2) - Math.max(box.x1, other.x1);
          const oy = Math.min(box.y2, other.y2) - Math.max(box.y1, other.y1);
          if (ox > -1 && oy > -1) cost += 300 + ox * 8;
        }
        for (const star of stars) {
          if (star.x > box.x1 - 2 && star.x < box.x2 + 2 && star.y > box.y1 - 2.6 && star.y < box.y2 + 2.6) cost += 26;
        }
        // A constellation's name must never sit on a world's name: that is the
        // one collision a reader cannot resolve ("TEACHER TOOLS GALAXY" over
        // "Teacher tools" reads as one broken line).
        for (const world of labelBoxes) {
          const ox = Math.min(box.x2, world.x2) - Math.max(box.x1, world.x1);
          const oy = Math.min(box.y2, world.y2) - Math.max(box.y1, world.y1);
          if (ox > -1.5 && oy > -1.2) cost += 520 + ox * 12;
        }
        if (cost < bestCost) { bestCost = cost; best = { x, y }; }
      }
      placed.push({ x1: best.x - half, y1: best.y - 2.4, x2: best.x + half, y2: best.y + 2 });
      out.set(galaxy.id, { ...best, clear: bestCost < 500 });
    }
    return out;
  }, [stars, sky, labelBoxes]);

  const maxDegree = useMemo(() => Math.max(1, ...stars.map((star) => star.degree)), [stars]);
  const anchors = useMemo(() => anchorsFor(stars, sky), [stars, sky]);
  const anchorById = useMemo(() => new Map(anchors.map((anchor) => [anchor.id, anchor])), [anchors]);
  const foldedLinks = useMemo(() => anchorLinks(anchors, stars, undefined, sky), [anchors, stars, sky]);

  const matched = useMemo(() => matchIds(SITE_PAGES, query), [query]);
  const searching = query.trim().length > 0;
  const band: ZoomBand = bandFor(view.k);
  const visibility = visibleSky(view, view.k, stageSize, sky);

  const activeStar = activeId ? starById.get(activeId) : undefined;
  const activePage = activeStar?.page;
  const activeNeighbours = useMemo(
    () => (activeId ? SITE_PAGES.filter((page) => adjacency.get(activeId)?.has(page.id)) : []),
    [activeId, adjacency],
  );

  const routeKeys = useMemo(() => new Set(
    route.slice(0, -1).map((id, index) => [id, route[index + 1]].sort().join('~')),
  ), [route]);
  const routeLinkIndexes = useMemo(
    () => links.map((link, index) => (routeKeys.has(link.key) ? index : -1)).filter((i) => i >= 0),
    [links, routeKeys],
  );

  const visited = useMemo(() => new Set(progress?.state.seen ?? []), [progress]);
  const currentGalaxy = useMemo(() => {
    const recent = progress?.recents?.[0]?.id;
    return (recent ? starById.get(recent)?.galaxy : undefined) ?? null;
  }, [progress, starById]);

  /* ---- capability + measurement ------------------------------------ */
  useEffect(() => {
    // Capability detection must run after mount (matchMedia does not exist
    // during a build's server pass) — the same one-frame gate the rest of the
    // site's pointer effects use.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(mapSupported());
    const win = typeof window === 'undefined' ? null : window;
    setReduced(Boolean(win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
  }, []);
  useMapOwnership(supported);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      setStageSize((prev) => (prev.w === rect.width && prev.h === rect.height ? prev : { w: rect.width, h: rect.height }));
      setFit(rect.width / rect.height >= WIDE_FIT_RATIO ? 'wide' : 'compact');
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [supported]);

  /* ---- live signals: public results only, never invented ----------- */
  useEffect(() => {
    if (!supported) return;
    let alive = true;
    loadGalaxySignals().then((next) => { if (alive) setSignals(next); });
    return () => { alive = false; };
  }, [supported]);

  /* ---- flow geometry, in percent space for the canvas --------------- */
  const flowLinks = useMemo<FlowLink[]>(() => links.flatMap((link) => {
    const curve = linkCurve(link, starById);
    if (!curve) return [];
    return [{
      x1: (curve.x1 / sky.w) * 100,
      y1: (curve.y1 / sky.h) * 100,
      cx: (curve.cx / sky.w) * 100,
      cy: (curve.cy / sky.h) * 100,
      x2: (curve.x2 / sky.w) * 100,
      y2: (curve.y2 / sky.h) * 100,
      weight: link.weight,
    }];
  }), [links, starById, sky]);

  useGalaxyEngine({
    hostRef: stageRef,
    backdropRef,
    flowRef,
    links: band === 'far' ? [] : flowLinks,
    hotKeys: routeLinkIndexes,
    animate: supported && !reduced,
    parallaxRef,
  });

  /* ---- pointer parallax (the engine reads this each frame) --------- */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !pointerEffectsSupported()) return;
    const onMove = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      parallaxRef.current = {
        x: clamp((event.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5),
        y: clamp((event.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5),
      };
    };
    stage.addEventListener('pointermove', onMove);
    return () => stage.removeEventListener('pointermove', onMove);
  }, [supported]);

  /* ---- zoom + pan -------------------------------------------------- */
  const settle = useCallback((next: View): View => {
    const pan = clampPan({ x: next.x, y: next.y }, next.k, stageSize, sky);
    return { x: pan.x, y: pan.y, k: clamp(next.k, MIN_ZOOM, MAX_ZOOM) };
  }, [stageSize, sky]);

  /** Zoom about a point in stage pixels — the cursor for a wheel, the pinch
   *  midpoint for two fingers. The point under the pointer stays put, which is
   *  what "zoom" means to a hand. Falls back to a centre zoom. */
  const zoomAt = useCallback((factor: number, point?: { x: number; y: number }) => {
    const stage = stageRef.current;
    setView((current) => {
      const k = clamp(current.k * factor, MIN_ZOOM, MAX_ZOOM);
      const ratio = k / current.k;
      if (!point || !stage) return settle({ ...current, k });
      const rect = stage.getBoundingClientRect();
      const px = point.x - rect.left - rect.width / 2;
      const py = point.y - rect.top - rect.height / 2;
      return settle({ x: current.x - px * (ratio - 1), y: current.y - py * (ratio - 1), k });
    });
  }, [settle]);

  const zoomBy = useCallback((factor: number) => zoomAt(factor), [zoomAt]);

  /** Travel to a world and open its dossier. */
  const travelTo = useCallback((star: SystemStar) => {
    const zoom = Math.max(1.9, view.k);
    const scale = Math.max(stageSize.w / sky.w, stageSize.h / sky.h) * zoom;
    setView(settle({ x: (sky.w / 2 - star.x) * scale, y: (sky.h / 2 - star.y) * scale, k: zoom }));
  }, [stageSize, sky, settle, view.k]);

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{
    pointerId: number;
    startX: number; startY: number;
    originX: number; originY: number;
    moved: boolean;
    /** 'x' once the gesture is clearly horizontal, 'y' once clearly vertical,
     *  null while undecided. A vertical gesture belongs to the page's scroll. */
    axis: 'x' | 'y' | null;
  } | null>(null);
  const pinch = useRef<{ distance: number; k: number; mx: number; my: number; vx: number; vy: number } | null>(null);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = {
        distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        k: view.k,
        mx: (a.x + b.x) / 2,
        my: (a.y + b.y) / 2,
        vx: view.x,
        vy: view.y,
      };
      drag.current = null;
      setDragging(true);
      return;
    }
    if ((event.target as Element).closest?.('[data-node]')) return; // a world keeps its click
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX, startY: event.clientY,
      originX: view.x, originY: view.y,
      moved: false,
      axis: null,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (pointers.current.has(event.pointerId)) {
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
    if (pinch.current && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const start = pinch.current;
      const k = clamp(start.k * (distance / start.distance), MIN_ZOOM, MAX_ZOOM);
      // Two fingers do both jobs at once: the midpoint is the zoom anchor and
      // its travel is the pan, so a pinch-and-slide feels like one gesture.
      const stage = stageRef.current;
      const rect = stage?.getBoundingClientRect();
      if (!rect) { setView((current) => settle({ ...current, k })); return; }
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const ratio = k / start.k;
      const px = start.mx - rect.left - rect.width / 2;
      const py = start.my - rect.top - rect.height / 2;
      setView(() => settle({
        x: start.vx - px * (ratio - 1) + (mx - start.mx),
        y: start.vy - py * (ratio - 1) + (my - start.my),
        k,
      }));
      return;
    }
    const state = drag.current;
    if (!state || state.pointerId !== event.pointerId) return;
    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;
    if (!state.axis) {
      // Lock the gesture to an axis once it is clearly going one way. A finger
      // that mostly moves up/down is scrolling the page (the stage allows
      // pan-y); letting it also drag the map made a scroll feel like the map
      // was sliding under the thumb.
      const travel = Math.hypot(dx, dy);
      if (travel > 6) {
        state.axis = Math.abs(dx) >= Math.abs(dy) * 1.15 ? 'x' : 'y';
        if (state.axis === 'x') { state.moved = true; setDragging(true); }
      }
      if (!state.axis) return;
      if (state.axis === 'y') return;
    }
    if (state.axis !== 'x') return;
    if (!state.moved && Math.hypot(dx, dy) > 3) {
      state.moved = true;
      setDragging(true);
    }
    if (state.moved && event.pointerType !== 'mouse') event.preventDefault();
    setView((current) => settle({ ...current, x: state.originX + dx, y: state.originY + dy }));
  };

  const endPointer = (event?: React.PointerEvent<HTMLDivElement>) => {
    if (event) pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (!event || (drag.current && drag.current.pointerId === event.pointerId)) drag.current = null;
    if (pointers.current.size === 0) setDragging(false);
  };

  /* ---- wheel zoom -------------------------------------------------- */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let frame = 0;
    let factor = 1;
    let anchor: { x: number; y: number } | undefined;
    const flush = () => {
      frame = 0;
      const applied = factor;
      factor = 1;
      zoomAt(applied, anchor);
      anchor = undefined;
    };
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.shiftKey) return; // browser zoom / horizontal scroll
      event.preventDefault();
      anchor = { x: event.clientX, y: event.clientY };
      factor *= event.deltaY > 0 ? 0.9 : 1.1;
      if (!frame) frame = window.requestAnimationFrame(flush);
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      stage.removeEventListener('wheel', onWheel);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [zoomAt]);

  /* ---- keyboard ---------------------------------------------------- */
  const onStageKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === '+' || event.key === '=') { event.preventDefault(); zoomBy(1.15); }
    else if (event.key === '-' || event.key === '_') { event.preventDefault(); zoomBy(0.87); }
    else if (event.key === '0') { event.preventDefault(); setView(HOME_VIEW); }
    else if (event.key === 'Escape') { setActiveId(null); setRoute([]); }
  };

  const nodeRefs = useRef(new Map<string, HTMLButtonElement>());
  const focusDirection = (from: SystemStar, dx: number, dy: number) => {
    let best: SystemStar | undefined;
    let bestScore = Infinity;
    for (const star of stars) {
      if (star.page.id === from.page.id) continue;
      const vx = star.x - from.x;
      const vy = star.y - from.y;
      const along = vx * dx + vy * dy;
      if (along <= 2) continue;
      const across = Math.abs(vx * dy - vy * dx);
      const score = along + across * 1.7;
      if (score < bestScore) { bestScore = score; best = star; }
    }
    if (best) nodeRefs.current.get(best.page.id)?.focus();
  };

  /* ---- selection --------------------------------------------------- */
  const choose = useCallback((page: SitePage) => {
    setActiveId((current) => (current === page.id ? null : page.id));
    setRoute([]);
    setRouteCount(0);
    setNote(`${page.title}: ${adjacency.get(page.id)?.size ?? 0} connected worlds`);
  }, [adjacency]);

  const discover = () => {
    const from = activePage?.id ?? 'announcements';
    const nextCount = routeCount + 1;
    setRouteCount(nextCount);
    const path = suggestRoute(from, nextCount);
    setRoute(path);
    setActiveId(from);
    setNote(path.length
      ? `Suggested route to ${starById.get(path[path.length - 1])?.page.title ?? 'a new world'}: ${path.length - 1} jumps`
      : 'No route found');
  };

  /* ---- lit geometry ------------------------------------------------ */
  const focusId = hoverId ?? activeId;
  const lit = useMemo(() => {
    if (!focusId) return null;
    return new Set<string>([focusId, ...(adjacency.get(focusId) ?? [])]);
  }, [focusId, adjacency]);

  const hiddenByZoom = (galaxyId: GalaxyId) => {
    const galaxy = GALAXY_BY_ID.get(galaxyId);
    return Boolean(galaxy && view.k < galaxy.revealAt);
  };

  const zoomPercent = Math.round(view.k * 100);
  const hottest = useMemo(
    () => [...traffic.entries()].sort((a, b) => b[1] - a[1])[0],
    [traffic],
  );
  const revealedAi = view.k >= (GALAXY_BY_ID.get('ai')?.revealAt ?? Infinity);

  /* ---- node layer: the same fit the SVG applies --------------------- */
  const skyRatio = sky.w / sky.h;
  const stageRatio = stageSize.h ? stageSize.w / stageSize.h : skyRatio;
  const fitted = stageRatio >= skyRatio
    ? { w: stageSize.h * skyRatio, h: stageSize.h }
    : { w: stageSize.w, h: stageSize.w / skyRatio };
  const insetX = stageSize.w ? (stageSize.w - fitted.w) / 2 : 0;
  const insetY = stageSize.h ? (stageSize.h - fitted.h) / 2 : 0;
  // The worlds are drawn inside a layer that is scaled by the zoom. Text and
  // bodies must not grow at the same rate, or a 300% zoom becomes a wall of
  // giant words. Two numbers are handed to every node:
  //   --scale        the drawn body, growing gently with the zoom
  //   --label-scale  the name, growing very gently (and never below 78% or
  //                  above 125%) so a world's name stays legible at every
  //                  zoom level instead of turning into a headline
  // The name's offset is divided by the zoom above, so it stays a constant
  // reading distance from its body on screen.
  const bodyScale = 0.82 + Math.min(view.k, 2.4) * 0.19;
  const labelScale = Math.max(0.78, Math.min(1.25, view.k ** -0.62 * 1.02));
  const nodeVars = {
    '--scale': bodyScale.toFixed(3),
    '--label-scale': labelScale.toFixed(3),
  } as CSSProperties;
  const nodeLayerStyle: React.CSSProperties = {
    width: `${fitted.w || 1}px`,
    height: `${fitted.h || 1}px`,
    left: `${insetX}px`,
    top: `${insetY}px`,
    transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
    transformOrigin: 'center',
    ...nodeVars,
  };
  // The SVG draws in sky units inside the same fitted box, so its world
  // transform is the node transform expressed in sky units.
  const svgScaleX = fitted.w ? sky.w / fitted.w : 1;
  const svgScaleY = fitted.h ? sky.h / fitted.h : 1;

  if (!supported) return null;

  return (
    <div className="cmc-galaxy" data-band={band} data-fit={fit}>
      {/* ── command bar ── */}
      <div className="cmc-galaxy-bar">
        <p className="cmc-galaxy-hint" id={hintId}>
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          Drag to travel · scroll or pinch to zoom · click a world to open it
        </p>
        <div className="cmc-galaxy-controls">
          <button type="button" onClick={discover} className="cmc-galaxy-primary">
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            Suggest a route
          </button>
          <span className="cmc-galaxy-divider" aria-hidden="true" />
          <button type="button" onClick={() => zoomBy(1.2)} aria-label="Zoom in" title="Zoom in (+)">
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="cmc-galaxy-zoom" aria-hidden="true">{zoomPercent}%</span>
          <button type="button" onClick={() => zoomBy(0.84)} aria-label="Zoom out" title="Zoom out (−)">
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => { setView(HOME_VIEW); setActiveId(null); setRoute([]); }}
            aria-label="Recentre the universe"
            title="Recentre (0)"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="cmc-galaxy-frame">
        <div
          ref={stageRef}
          className={`cmc-galaxy-stage ${dragging ? 'is-dragging' : ''}`}
          role="group"
          aria-label="Knowledge galaxy: 26 pages drawn as worlds joined by learning paths"
          aria-describedby={hintId}
          tabIndex={0}
          onKeyDown={onStageKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => endPointer()}
          onPointerCancel={() => endPointer()}
          onPointerLeave={() => { setHoverId(null); endPointer(); }}
        >
          <canvas ref={backdropRef} className="cmc-galaxy-canvas cmc-galaxy-canvas--back" aria-hidden="true" />

          <svg
            className="cmc-galaxy-svg"
            viewBox={`0 0 ${sky.w} ${sky.h}`}
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
          >
            <defs>
              {/* One paint server for all six fogging galaxies: a radial
                  gradient with `currentColor` (set per galaxy via data-hue),
                  so "volumetric fog" costs one gradient rather than six blur
                  filters — and a filter on a zooming layer would re-rasterise
                  every frame. */}
              {HUE_STOPS.map(({ hue, color }) => (
                <radialGradient key={hue} id={`cmc-galaxy-fog-${hue}`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={color} stopOpacity="0.46" />
                  <stop offset="38%" stopColor={color} stopOpacity="0.2" />
                  <stop offset="72%" stopColor={color} stopOpacity="0.055" />
                  <stop offset="100%" stopColor={color} stopOpacity="0" />
                </radialGradient>
              ))}
            </defs>
            <g
              className="cmc-galaxy-world"
              transform={`translate(${view.x * svgScaleX} ${view.y * svgScaleY}) translate(${sky.w / 2} ${sky.h / 2}) scale(${view.k}) translate(${-sky.w / 2} ${-sky.h / 2})`}
            >
              {/* galaxies: boundary + fog, tinted per galaxy */}
              {GALAXIES.map((galaxy) => {
                const labelSlot = galaxyLabel.get(galaxy.id);
                const members = stars.filter((star) => star.galaxy.id === galaxy.id);
                if (!members.length) return null;
                const cx = members.reduce((sum, star) => sum + star.x, 0) / members.length;
                const cy = members.reduce((sum, star) => sum + star.y, 0) / members.length;
                const spread = Math.max(
                  sky.h * 0.1,
                  ...members.map((star) => Math.hypot(star.x - cx, star.y - cy) + requiredGap(star, star) * 0.3),
                );
                const empty = searching && !members.some((star) => matched.has(star.page.id));
                return (
                  <g
                    key={galaxy.id}
                    className="cmc-galaxy-galaxy"
                    data-galaxy={galaxy.id}
                    data-hue={galaxy.hue}
                    data-hidden={hiddenByZoom(galaxy.id) ? 'true' : undefined}
                    data-dim={empty ? 'true' : undefined}
                    data-current={currentGalaxy?.id === galaxy.id ? 'true' : undefined}
                  >
                    <ellipse className="cmc-galaxy-boundary" cx={cx} cy={cy} rx={spread * 1.62} ry={spread * 1.2} />
                    {/* Four nested clouds, not one: halo, body, core and a
                        rotated dust lane. Stacked gradients read as volume and
                        cost nothing — no blur filter on a zooming layer. */}
                    <ellipse className="cmc-galaxy-fog cmc-galaxy-fog--halo" data-hue={galaxy.hue} cx={cx} cy={cy} rx={spread * 2.0} ry={spread * 1.5} />
                    <ellipse className="cmc-galaxy-fog cmc-galaxy-fog--body" data-hue={galaxy.hue} cx={cx + spread * 0.12} cy={cy + spread * 0.05} rx={spread * 1.2} ry={spread * 0.88} />
                    {/* A compact stage pays for every painted pixel under a
                        hundred circles: two clouds there, four on a wide one. */}
                    {fit === 'wide' && (
                      <>
                        <ellipse
                          className="cmc-galaxy-fog cmc-galaxy-fog--dust"
                          data-hue={galaxy.hue}
                          cx={cx - spread * 0.1} cy={cy - spread * 0.02}
                          rx={spread * 1.35} ry={spread * 0.34}
                          transform={`rotate(-14 ${cx - spread * 0.1} ${cy - spread * 0.02})`}
                        />
                        <ellipse className="cmc-galaxy-fog cmc-galaxy-fog--core" data-hue={galaxy.hue} cx={cx - spread * 0.08} cy={cy - spread * 0.06} rx={spread * 0.62} ry={spread * 0.46} />
                      </>
                    )}
                    {/* The constellation's name, painted into the sky at a
                        slot chosen for all six at once (galaxyLabel), so two
                        constellations never write on the same line. */}
                    {labelSlot?.clear && (
                      <>
                        <text className="cmc-galaxy-galaxy-name" x={labelSlot.x} y={labelSlot.y}>{galaxy.name}</text>
                        <text className="cmc-galaxy-galaxy-count" x={labelSlot.x} y={labelSlot.y + 3.1}>{members.length} worlds</text>
                      </>
                    )}
                  </g>
                );
              })}

              {/* energy links */}
              <g className="cmc-galaxy-links">
                {links.map((link) => {
                  const curve = linkCurve(link, starById);
                  const fromStar = starById.get(link.a);
                  const toStar = starById.get(link.b);
                  if (!curve || !fromStar || !toStar) return null;
                  const hidden = hiddenByZoom(fromStar.galaxy.id) || hiddenByZoom(toStar.galaxy.id);
                  const onRoute = routeKeys.has(link.key);
                  const isLit = onRoute || (Boolean(lit) && lit!.has(link.a) && lit!.has(link.b));
                  const dim = searching && !(matched.has(link.a) && matched.has(link.b));
                  const d = `M${curve.x1.toFixed(2)} ${curve.y1.toFixed(2)} Q${curve.cx.toFixed(2)} ${curve.cy.toFixed(2)} ${curve.x2.toFixed(2)} ${curve.y2.toFixed(2)}`;
                  return (
                    <g key={link.key} data-hidden={hidden ? 'true' : undefined} className="cmc-galaxy-link-group">
                      {/* Bloom without a blur: the same curve, three times as
                          wide and a tenth as bright, under the line itself. */}
                      <path
                        className="cmc-galaxy-link-glow"
                        data-hot={onRoute ? 'true' : undefined}
                        data-lit={isLit ? 'true' : undefined}
                        data-weight={Math.round(link.weight * 4)}
                        d={d}
                      />
                      <path
                        className="cmc-galaxy-link"
                        data-local={link.local ? 'true' : undefined}
                        data-hot={onRoute ? 'true' : undefined}
                        data-lit={isLit ? 'true' : undefined}
                        data-dim={dim ? 'true' : undefined}
                        data-weight={Math.round(link.weight * 4)}
                        d={d}
                      />
                    </g>
                  );
                })}

                {band === 'far' && (
                  <g className="cmc-galaxy-far">
                    {foldedLinks.map((link) => {
                      const from = anchorById.get(link.a);
                      const to = anchorById.get(link.b);
                      if (!from || !to) return null;
                      return (
                        <line
                          key={`a-${link.key}`}
                          className="cmc-galaxy-anchor-link"
                          x1={from.x} y1={from.y} x2={to.x} y2={to.y}
                        />
                      );
                    })}
                    {anchors.map((anchor: Anchor) => (
                      <circle
                        key={`anchor-${anchor.id}`}
                        className="cmc-galaxy-anchor"
                        data-hue={GALAXY_BY_ID.get(anchor.galaxy)?.hue}
                        cx={anchor.x} cy={anchor.y}
                        r={2.6 + anchor.count * 0.62 + anchor.weight * 1.8}
                      />
                    ))}
                  </g>
                )}
              </g>
            </g>
          </svg>

          <canvas ref={flowRef} className="cmc-galaxy-canvas cmc-galaxy-canvas--flow" aria-hidden="true" />

          {/* ── the worlds ── */}
          <div className="cmc-galaxy-nodes" style={nodeLayerStyle}>
            {stars.map((star) => {
              const { page } = star;
              const isActive = activeId === page.id;
              const isLit = Boolean(lit?.has(page.id));
              const onRoute = route.includes(page.id);
              const dim = searching && !matched.has(page.id);
              const slot = labels.get(page.id) ?? { dx: 0, dy: -4.6, anchor: 'middle' as const, clear: true };
              const heat = traffic.get(page.id) ?? 0;
              // A name shows when it fits: every name on a wide stage, one
              // landmark per galaxy on a narrow one — plus anything the
              // visitor is currently looking at. A crowded corner stays quiet
              // instead of overprinting three names on one another.
              const labelled = slot.clear ? (
                fit === 'wide'
                || ANCHOR_LABELS.has(page.id)
                || isLit || isActive || onRoute
                || (searching && matched.has(page.id))
              ) : (isLit || isActive || onRoute);
              // Sky units → screen pixels inside the zoomed layer. A label
              // offset is a reading distance, not a map distance: divide by the
              // zoom so it stays put relative to the body on screen.
              const unit = (stageSize.h ? fitted.h / sky.h : 1) / Math.max(0.001, view.k);
              return (
                <GalaxyNode
                  key={page.id}
                  star={star}
                  label={label(page)}
                  active={isActive}
                  lit={isLit}
                  onRoute={onRoute}
                  dim={dim}
                  hidden={hiddenByZoom(star.galaxy.id)}
                  labelled={labelled}
                  heat={heat}
                  visited={visited.has(page.id)}
                  degreeShare={star.degree / maxDegree}
                  labelX={slot.dx * unit}
                  labelY={slot.dy * unit}
                  labelAnchor={slot.anchor}
                  onSelect={choose}
                  onArrow={(dx, dy) => focusDirection(star, dx, dy)}
                  onHover={(id) => {
                    if (id) setHoverId(id);
                    else setHoverId((current) => (current === page.id ? null : current));
                  }}
                  registerRef={(node) => {
                    if (node) nodeRefs.current.set(page.id, node);
                    else nodeRefs.current.delete(page.id);
                  }}
                />
              );
            })}
          </div>
          {/* ── HUD: radar + zoom band ── */}
          <div className="cmc-galaxy-hud">
            <div className="cmc-galaxy-minimap" aria-hidden="true">
              <svg viewBox={`0 0 ${sky.w} ${sky.h}`} preserveAspectRatio="xMidYMid meet">
                {links.map((link) => {
                  const curve = linkCurve(link, starById);
                  if (!curve) return null;
                  return (
                    <line
                      key={`m-${link.key}`}
                      className="cmc-galaxy-minimap-link"
                      x1={curve.x1} y1={curve.y1} x2={curve.x2} y2={curve.y2}
                    />
                  );
                })}
                {stars.map((star) => (
                  <circle
                    key={`m-${star.page.id}`}
                    className="cmc-galaxy-minimap-node"
                    data-hue={star.galaxy.hue}
                    data-active={star.page.id === activeId ? 'true' : undefined}
                    cx={star.x} cy={star.y}
                    r={star.tier === 'hub' ? 3.2 : star.tier === 'major' ? 2.3 : 1.6}
                  />
                ))}
                <rect
                  className="cmc-galaxy-minimap-view"
                  x={clamp(visibility.x, 0, sky.w)}
                  y={clamp(visibility.y, 0, sky.h)}
                  width={Math.min(visibility.w, sky.w)}
                  height={Math.min(visibility.h, sky.h)}
                />
              </svg>
              <span className="cmc-galaxy-minimap-label">Radar</span>
            </div>

            <div className="cmc-galaxy-band-chip">
              <Crosshair className="h-3 w-3" aria-hidden="true" />
              <span>{band === 'far' ? 'Universe' : band === 'system' ? 'Constellations' : 'Worlds'}</span>
              <span className="cmc-galaxy-band-hint">
                {band === 'far' ? 'zoom in to resolve' : band === 'system' ? `${GALAXIES.length} galaxies` : revealedAi ? 'incl. AI systems' : 'orbits + signals'}
              </span>
            </div>
          </div>

          {/* ── breadcrumb trail ── */}
          {route.length > 1 && (
            <nav className="cmc-galaxy-trail" aria-label="Suggested route">
              {route.map((id, index) => {
                const page = starById.get(id)?.page;
                if (!page) return null;
                return (
                  <span key={id} className="cmc-galaxy-trail-step">
                    {index > 0 && <ArrowRight className="h-3 w-3" aria-hidden="true" />}
                    <button
                      type="button"
                      data-last={index === route.length - 1 ? 'true' : undefined}
                      onClick={() => { setActiveId(id); setRoute([]); }}
                      title={page.blurb}
                    >
                      {label(page)}
                    </button>
                  </span>
                );
              })}
              <button
                type="button"
                className="cmc-galaxy-trail-clear"
                onClick={() => setRoute([])}
                aria-label="Clear the suggested route"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </nav>
          )}

          {searching && matched.size === 0 && (
            <p className="cmc-galaxy-no-hit" role="status">
              No star matches “{query}”. Try “TOEFL”, “games” or “teacher”.
            </p>
          )}
        </div>

        {/* ── dossier ── */}
        <aside className="cmc-galaxy-paths" aria-live="polite" aria-atomic="false">
          {!activePage ? (
            <div className="cmc-galaxy-empty">
              <span className="cmc-galaxy-empty-badge" aria-hidden="true">
                <Navigation className="h-5 w-5" />
              </span>
              <h3>Explore the universe</h3>
              <p>
                Six galaxies, {SITE_PAGES.length} worlds. Every line is a real one-step path — pick a
                world to see what is next to it, or let CMC plot a route you would not have found.
              </p>
              <button type="button" className="cmc-galaxy-empty-cta" onClick={discover}>
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                Suggest a route
              </button>

              <ul className="cmc-galaxy-legend">
                {GALAXIES.map((galaxy) => (
                  <li key={galaxy.id} data-hue={galaxy.hue}>
                    <span className="cmc-galaxy-legend-dot" aria-hidden="true" />
                    <span className="cmc-galaxy-legend-name">{galaxy.name}</span>
                    {galaxy.revealAt > 0 && <span className="cmc-galaxy-legend-tag">zoom in</span>}
                  </li>
                ))}
              </ul>

              <div className="cmc-galaxy-signal-row">
                {signals.total > 0 && hottest ? (
                  <>
                    <Zap className="h-3 w-3" aria-hidden="true" />
                    <span>{signals.total} results on the public board</span>
                    <button
                      type="button"
                      className="cmc-galaxy-signal-hot"
                      onClick={() => {
                        const star = starById.get(hottest[0]);
                        if (!star) return;
                        setActiveId(star.page.id);
                        travelTo(star);
                      }}
                    >
                      hottest: {label(starById.get(hottest[0])!.page)}
                    </button>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>No live results yet — the map stays calm until there are</span>
                  </>
                )}
              </div>

              {progress && (
                <div className="cmc-galaxy-progress">
                  <div className="cmc-galaxy-progress-head">
                    <span>{progress.level.title}</span>
                    <span>{progress.state.xp} Energy</span>
                  </div>
                  <div
                    className="cmc-galaxy-progress-bar"
                    role="progressbar"
                    aria-label="Level progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(progress.level.progress * 100)}
                  >
                    <span style={{ width: `${Math.round(progress.level.progress * 100)}%` }} />
                  </div>
                  <p>
                    {progress.state.seen.length} of {SITE_PAGES.length} worlds visited
                    {progress.streak > 1 ? ` · ${progress.streak}-day streak` : ''}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="cmc-galaxy-body" id="cmc-galaxy-dossier">
              <div className="cmc-galaxy-body-head">
                <span className="cmc-galaxy-body-icon" data-hue={activeStar.galaxy.hue} aria-hidden="true">
                  {(() => { const Icon = PAGE_ICONS[activePage.icon]; return <Icon className="h-4 w-4" />; })()}
                </span>
                <div>
                  <p className="cmc-galaxy-body-galaxy">{activeStar.galaxy.name}</p>
                  <h3>{activePage.title}</h3>
                  <p>{activePage.blurb}</p>
                </div>
                <button
                  type="button"
                  className="cmc-galaxy-close"
                  onClick={() => { setActiveId(null); setRoute([]); }}
                  aria-label="Close the dossier"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="cmc-galaxy-metrics">
                <div>
                  <strong>{activeStar.degree}</strong>
                  <span>connections</span>
                </div>
                <div>
                  <strong>{traffic.get(activePage.id) ? `${Math.round((traffic.get(activePage.id) ?? 0) * 100)}%` : '—'}</strong>
                  <span>live heat</span>
                </div>
                <div>
                  <strong>{visited.has(activePage.id) ? 'Visited' : 'New'}</strong>
                  <span>for you</span>
                </div>
              </div>

              <div className="cmc-galaxy-actions">
                <a href={`#${activePage.id}`} className="cmc-galaxy-open">
                  Enter this world
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  className="cmc-galaxy-focus"
                  onClick={() => travelTo(activeStar)}
                  aria-label={`Zoom the map onto ${activePage.title}`}
                  title="Zoom to this world"
                >
                  <Crosshair className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {route.length > 1 && (
                <div className="cmc-galaxy-route">
                  <p className="cmc-galaxy-label">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    Suggested route — {route.length - 1} jumps
                  </p>
                  <ol>
                    {route.map((id, index) => {
                      const page = starById.get(id)?.page;
                      if (!page) return null;
                      return (
                        <li key={id} data-current={index === route.length - 1 ? 'true' : undefined}>
                          <button type="button" onClick={() => { setActiveId(id); setRoute([]); }} title={page.blurb}>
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
                One jump away — {activeNeighbours.length} world{activeNeighbours.length === 1 ? '' : 's'}
              </p>
              <ul className="cmc-galaxy-list">
                {activeNeighbours.map((near) => {
                  const nearStar = starById.get(near.id);
                  if (!nearStar) return null;
                  return (
                    <li key={near.id}>
                      <button
                        type="button"
                        title={near.blurb}
                        onClick={() => { setActiveId(near.id); setRoute([]); }}
                      >
                        <span className="cmc-galaxy-list-dot" data-hue={nearStar.galaxy.hue} aria-hidden="true" />
                        <span className="cmc-galaxy-list-name">{near.title}</span>
                        <span className="cmc-galaxy-list-galaxy">{GALAXY_LABEL[nearStar.galaxy.id]}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>

              {progress && progress.earned.length > 0 && (
                <div className="cmc-galaxy-beacons" aria-label="Your milestone beacons">
                  {progress.earned.map((achievement) => (
                    <span
                      key={achievement.id}
                      className="cmc-galaxy-beacon"
                      title={`${achievement.title} — ${achievement.hint}`}
                    >
                      <span aria-hidden="true" />
                      {achievement.title}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>

      <p className="sr-only" aria-live="polite">{note}</p>
    </div>
  );
}
