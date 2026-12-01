// The knowledge galaxy — the spatial model of the site as a universe.
//
// This module is the "advanced" half of the map: six named galaxies, node
// importance derived from how connected a page really is, energy-link weights
// derived from real engagement, coarse anchors for the far zoom levels, and the
// projection maths the minimap needs.
//
// It sits on top of `src/lib/galaxy.ts`, which owns the truth about the
// *learning graph* — which page connects to which (`EDGES`), how far apart
// things are (`hopDistances`), what a good route is (`suggestRoute`). Nothing
// here invents a connection: a link exists only if galaxy.ts says it does.
//
// Design rules
//   · Pure functions and frozen data only — no DOM, no React, no clock. Every
//     layout is deterministic, so the same page produces the same universe on
//     every visit and the whole thing can be tested in node.
//   · Importance is *earned*, not assigned: `tier` comes from the node's degree
//     in the real graph, so the TOEFL hub is big because seven pages lead to
//     it, not because it was circled in a design review.
//   · Engagement is *observed*, not simulated: `heatByPage` only reports what
//     the public results feed actually returned. With no data it is empty and
//     the UI says so instead of inventing an activity level.

import { buildAdjacency, EDGES, type Edge, SKIES, type SkyFit } from './galaxy';
import { SITE_PAGES, type SitePage } from './sitePages';

/* ───────────────────────────── galaxies ───────────────────────────── */

export type GalaxyId = 'education' | 'assessment' | 'student' | 'classroom' | 'teacher' | 'ai';

export interface Galaxy {
  id: GalaxyId;
  /** Display name — "Assessment Galaxy". */
  name: string;
  /** One line, used in the HUD and the minimap tooltip. */
  hint: string;
  /**
   * Zoom at which the galaxy starts to fade in. The AI Systems galaxy is a
   * "hidden cluster": it only resolves once the learner has zoomed into the
   * sky, which rewards exploring with something new to find.
   */
  revealAt: number;
  /** Its own hue, so six galaxies read as six places rather than six blobs. */
  hue: 'cyan' | 'azure' | 'violet' | 'gold' | 'teal' | 'rose';
  /** Page ids in this galaxy. Every page belongs to exactly one. */
  pages: readonly string[];
}

/**
 * The six galaxies. The page assignment follows what each part of CMC actually
 * is: the tests live in Assessment, the kid/reading/games pathways in Student
 * Journey, the lesson loop in Classroom, the account and commercial tail with
 * the teacher-facing tools, and the two genuinely interactive/AI surfaces —
 * the Brain Lounge's generated games and the live demo — in AI Systems.
 */
export const GALAXIES: readonly Galaxy[] = [
  {
    id: 'education',
    name: 'Education Galaxy',
    hint: 'What is new, what CMC is, and how it works',
    revealAt: 0,
    hue: 'cyan',
    pages: ['announcements', 'news', 'features', 'whats-live', 'toolkit', 'faq', 'event-horizon'],
  },
  {
    id: 'assessment',
    name: 'Assessment Galaxy',
    hint: 'TOEFL mocks, planners and daily records',
    revealAt: 0,
    hue: 'azure',
    pages: ['toefl-ibt-mock', 'toefl-mini-test', 'toefl-junior-assessments', 'toefl-itp-planner', 'daily-assessment'],
  },
  {
    id: 'student',
    name: 'Student Journey Galaxy',
    hint: 'Pathways, reading, games and resources for learners',
    revealAt: 0,
    hue: 'violet',
    pages: ['kid-grades', 'gep-isec', 'library', 'games', 'resources'],
  },
  {
    id: 'classroom',
    name: 'Classroom Galaxy',
    hint: 'The live lesson loop and class results',
    revealAt: 0,
    hue: 'teal',
    pages: ['lms-workspace', 'live-results', 'practice-notes'],
  },
  {
    id: 'teacher',
    name: 'Teacher Tools Galaxy',
    hint: 'Teacher accounts, admin, pricing and planning tools',
    revealAt: 0,
    hue: 'gold',
    pages: ['teacher-tools', 'users-admin', 'get-started', 'pricing', 'roi-calc'],
  },
  {
    id: 'ai',
    name: 'AI Systems Galaxy',
    hint: 'Generated games and the live interactive demo — found by zooming in',
    revealAt: 1.5,
    hue: 'rose',
    pages: ['brain-lounge', 'interactive-demo'],
  },
];

/** Galaxy by id, for lookups in render code. */
export const GALAXY_BY_ID: ReadonlyMap<GalaxyId, Galaxy> = new Map(
  GALAXIES.map((galaxy) => [galaxy.id, galaxy]),
);

/** Every page id with its galaxy. Built once; throws at module load if a page
 *  is missing or appears twice, because a page with no galaxy would silently
 *  vanish from the map — a bug that hides content, not a cosmetic one. */
export const PAGE_GALAXY: ReadonlyMap<string, Galaxy> = (() => {
  const map = new Map<string, Galaxy>();
  for (const galaxy of GALAXIES) {
    for (const id of galaxy.pages) {
      if (map.has(id)) throw new Error(`page "${id}" is in two galaxies`);
      map.set(id, galaxy);
    }
  }
  return map;
})();

/** Pages that the site lists but no galaxy claims — the test suite requires
 *  this to be empty, so adding a page without placing it fails fast. */
export function unplacedPages(pages: readonly SitePage[] = SITE_PAGES): string[] {
  return pages.map((p) => p.id).filter((id) => !PAGE_GALAXY.has(id));
}

/* ───────────────────────────── geometry ───────────────────────────── */

/** Where each galaxy sits, per sky. Deliberately not a grid: the AI Systems
 *  galaxy is tucked into the space between the others so that zooming in
 *  reveals a place that was not there before. */
export const GALAXY_CENTRES: Record<SkyFit, Record<GalaxyId, { x: number; y: number }>> = {
  wide: {
    education: { x: 34, y: 26 },
    assessment: { x: 120, y: 22 },
    student: { x: 168, y: 56 },
    classroom: { x: 92, y: 78 },
    teacher: { x: 22, y: 68 },
    ai: { x: 138, y: 62 },
  },
  compact: {
    education: { x: 30, y: 17 },
    assessment: { x: 86, y: 20 },
    student: { x: 88, y: 58 },
    classroom: { x: 44, y: 80 },
    teacher: { x: 24, y: 52 },
    ai: { x: 62, y: 38 },
  },
};

/** Radius per galaxy, per sky. Scaled roughly by how many pages it holds. */
export const GALAXY_RADII: Record<SkyFit, Record<GalaxyId, { x: number; y: number }>> = {
  wide: {
    education: { x: 20, y: 12 },
    assessment: { x: 24, y: 14 },
    student: { x: 22, y: 13 },
    classroom: { x: 14, y: 9 },
    teacher: { x: 22, y: 14 },
    ai: { x: 11, y: 9 },
  },
  compact: {
    education: { x: 16, y: 7 },
    assessment: { x: 20, y: 13 },
    student: { x: 16, y: 14 },
    classroom: { x: 13, y: 7 },
    teacher: { x: 12, y: 22 },
    ai: { x: 10, y: 7 },
  },
};

export type NodeTier = 'hub' | 'major' | 'minor';

/** Minimum separation between nodes, per tier pair. Hubs are big worlds and
 *  need more air around them. */
export const GAP: Record<NodeTier, number> = { hub: 12.5, major: 9, minor: 6.8 };

/* Radii per tier differ per sky (the wide sky's units are much finer), so the
   gap has to be measured from the stars themselves rather than from a single
   constant. These are the factors applied to a star's drawn radius. */
export const R_PAD: Record<NodeTier, number> = { hub: 2.7, major: 2.8, minor: 3.2 };

/** The minimum centre-to-centre distance two nodes need to read cleanly. */
export function requiredGap(a: SystemStar, b: SystemStar): number {
  return Math.max(a.r * R_PAD[a.tier], b.r * R_PAD[b.tier]);
}

export interface SystemStar {
  page: SitePage;
  x: number;
  y: number;
  /** Position on a 0…1 scale of the sky — what the HTML node layer uses. */
  u: number;
  v: number;
  galaxy: Galaxy;
  /** Earned importance: degree in the real graph. */
  degree: number;
  tier: NodeTier;
  /** Drawn radius, in sky units. */
  r: number;
}

/** Deterministic hash → the small jitter that keeps a galaxy from looking like
 *  a pinwheel. Same input, same sky, every visit. */
function hash01(id: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

export function tierFor(degree: number): NodeTier {
  if (degree >= 7) return 'hub';
  if (degree >= 4) return 'major';
  return 'minor';
}

/** Drawn radius by tier, in sky units. */
const RADIUS: Record<SkyFit, Record<NodeTier, number>> = {
  wide: { hub: 4.6, major: 3.2, minor: 2.1 },
  compact: { hub: 7.2, major: 5, minor: 3.3 },
};

/**
 * Place every page as a node inside its galaxy.
 *
 * Sunflower spiral per galaxy (even area), squashed into the galaxy's ellipse,
 * then a relaxation pass that respects *tier-aware* spacing — a hub keeps a
 * hub-sized gap from everything, which is what makes the big nodes read as
 * worlds instead of merely larger dots.
 */
export function layoutSystems(
  pages: readonly SitePage[] = SITE_PAGES,
  fit: SkyFit = 'wide',
  edges: readonly Edge[] = EDGES,
): SystemStar[] {
  const sky = SKIES[fit];
  const adjacency = buildAdjacency(edges);
  const degree = new Map<string, number>();
  for (const page of pages) degree.set(page.id, adjacency.get(page.id)?.size ?? 0);

  const stars: SystemStar[] = [];
  for (const galaxy of GALAXIES) {
    const members = galaxy.pages
      .map((id) => pages.find((page) => page.id === id))
      .filter((page): page is SitePage => Boolean(page));
    if (!members.length) continue;
    const centre = GALAXY_CENTRES[fit][galaxy.id];
    const radii = GALAXY_RADII[fit][galaxy.id];
    // Hubs go first so the relaxation pass gives them room instead of pushing
    // them into whatever gap is left at the end.
    const ordered = [...members].sort((a, b) => (degree.get(b.id) ?? 0) - (degree.get(a.id) ?? 0));
    const golden = Math.PI * (3 - Math.sqrt(5));
    ordered.forEach((page, index) => {
      const d = degree.get(page.id) ?? 0;
      const tier = tierFor(d);
      const shared = { page, galaxy, degree: d, tier, r: RADIUS[fit][tier] };
      if (ordered.length === 1) {
        stars.push({ ...shared, x: centre.x, y: centre.y, u: centre.x / sky.w, v: centre.y / sky.h });
        return;
      }
      // The first node sits at the galaxy's core: a galaxy needs a centre of
      // mass, and the most connected page is the honest one.
      const t = index === 0 ? 0 : Math.sqrt((index + 0.35) / ordered.length);
      const angle = index * golden;
      const jitterX = (hash01(page.id, 1) - 0.5) * 2.2;
      const jitterY = (hash01(page.id, 2) - 0.5) * 2.2;
      stars.push({
        ...shared,
        x: centre.x + Math.cos(angle) * t * radii.x + jitterX,
        y: centre.y + Math.sin(angle) * t * radii.y + jitterY,
        u: 0,
        v: 0,
      });
    });
  }

  relaxTiered(stars, sky);
  for (const star of stars) {
    star.x = clamp(star.x, 7, sky.w - 7);
    star.y = clamp(star.y, 7, sky.h - 8);
    star.u = star.x / sky.w;
    star.v = star.y / sky.h;
  }
  return stars;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

/** Push apart overlapping nodes, with the larger of the two tiers' gaps. */
function relaxTiered(stars: SystemStar[], sky: { w: number; h: number }, passes = 240) {
  for (let pass = 0; pass < passes; pass += 1) {
    let moved = false;
    for (let i = 0; i < stars.length; i += 1) {
      for (let j = i + 1; j < stars.length; j += 1) {
        const a = stars[i];
        const b = stars[j];
        const gap = requiredGap(a, b);
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d >= gap) continue;
        if (d === 0) { dx = 1; dy = 0.4; d = Math.hypot(dx, dy); }
        const push = (gap - d) / 2 + 0.1;
        const ux = dx / d;
        const uy = dy / d;
        a.x = clamp(a.x - ux * push, 7, sky.w - 7);
        a.y = clamp(a.y - uy * push, 7, sky.h - 8);
        b.x = clamp(b.x + ux * push, 7, sky.w - 7);
        b.y = clamp(b.y + uy * push, 7, sky.h - 8);
        moved = true;
      }
    }
    if (!moved) break;
  }
}

/* ───────────────────────────── links ───────────────────────────── */

export interface SystemLink {
  key: string;
  a: string;
  b: string;
  /** 0…1 — how much traffic this path carries (see heatByPage). */
  weight: number;
  /** True when both ends sit in the same galaxy: these are the star highways
   *  inside a constellation; cross-galaxy links are the long-range jumps. */
  local: boolean;
  /** Control point for the spline, offset from the chord midpoint. */
  bend: number;
}

/**
 * Build the drawn links. `heat` is optional: with no real engagement data
 * every link is drawn at the same weight, which is the honest thing to do.
 */
export function buildLinks(
  stars: readonly SystemStar[],
  edges: readonly Edge[] = EDGES,
  heat: ReadonlyMap<string, number> = new Map(),
): SystemLink[] {
  const byId = new Map(stars.map((star) => [star.page.id, star]));
  const out: SystemLink[] = [];
  for (const { a, b } of edges) {
    const from = byId.get(a);
    const to = byId.get(b);
    if (!from || !to) continue;
    const key = [a, b].sort().join('~');
    const local = from.galaxy.id === to.galaxy.id;
    const traffic = ((heat.get(a) ?? 0) + (heat.get(b) ?? 0)) / 2;
    // Importance: local links are the highways, cross-galaxy links the
    // long-range jumps. Traffic bends both up, never below a legible floor.
    const base = local ? 0.45 : 0.28;
    const weight = Math.min(1, base + traffic * 0.55 + (from.tier === 'hub' || to.tier === 'hub' ? 0.12 : 0));
    // Deterministic bend, sign chosen by the pair so two paths between the
    // same galaxies never lie on top of each other.
    const span = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const dir = (key.charCodeAt(0) + key.charCodeAt(1)) % 2 === 0 ? 1 : -1;
    out.push({ key, a, b, weight, local, bend: dir * Math.min(16, span * 0.18) });
  }
  return out;
}

/** Quadratic control point for a link — shared by the SVG path, the particle
 *  dots and the minimap so all three draw the same curve. */
export function linkCurve(link: SystemLink, stars: ReadonlyMap<string, SystemStar>) {
  const from = stars.get(link.a);
  const to = stars.get(link.b);
  if (!from || !to) return null;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const span = Math.hypot(dx, dy) || 1;
  return {
    x1: from.x, y1: from.y,
    x2: to.x, y2: to.y,
    cx: (from.x + to.x) / 2 - (dy / span) * link.bend,
    cy: (from.y + to.y) / 2 + (dx / span) * link.bend,
    span,
  };
}

/* ─────────────────────── far zoom: anchors and clouds ─────────────────────── */

/** Below this zoom the individual nodes stop being legible, so the map shows
 *  coarse "anchor" clusters instead: one light per galaxy region. */
export const ANCHOR_ZOOM = 0.62;

export interface Anchor {
  id: string;
  x: number;
  y: number;
  /** Nodes folded into this anchor. */
  count: number;
  galaxy: GalaxyId;
  /** Mean importance of its nodes, so a busy anchor glows brighter. */
  weight: number;
}

/**
 * Fold the nodes into a coarse grid for the far zoom level. A cell is labelled
 * by its dominant galaxy (more members wins), and consecutive cells of the
 * same galaxy are what the eye reads as one distant constellation.
 */
export function anchorsFor(stars: readonly SystemStar[], sky: { w: number; h: number }, cols = 5, rows = 3): Anchor[] {
  const cells = new Map<string, { x: number; y: number; count: number; sum: number; galaxies: Map<GalaxyId, number> }>();
  for (const star of stars) {
    const cx = clamp(Math.floor((star.x / sky.w) * cols), 0, cols - 1);
    const cy = clamp(Math.floor((star.y / sky.h) * rows), 0, rows - 1);
    const key = `${cx}:${cy}`;
    const cell = cells.get(key) ?? { x: 0, y: 0, count: 0, sum: 0, galaxies: new Map<GalaxyId, number>() };
    cell.x += star.x;
    cell.y += star.y;
    cell.count += 1;
    cell.sum += star.tier === 'hub' ? 3 : star.tier === 'major' ? 2 : 1;
    cell.galaxies.set(star.galaxy.id, (cell.galaxies.get(star.galaxy.id) ?? 0) + 1);
    cells.set(key, cell);
  }
  const out: Anchor[] = [];
  for (const [key, cell] of cells) {
    let best: GalaxyId = 'education';
    let bestCount = -1;
    for (const [galaxy, count] of cell.galaxies) {
      if (count > bestCount) { best = galaxy; bestCount = count; }
    }
    out.push({
      id: key,
      x: cell.x / cell.count,
      y: cell.y / cell.count,
      count: cell.count,
      galaxy: best,
      weight: Math.min(1, cell.sum / (cell.count * 2)),
    });
  }
  return out;
}

/** Links between anchors, folded from the real links, so the far view is the
 *  same universe seen from further away rather than a different picture. */
export function anchorLinks(
  anchors: readonly Anchor[],
  stars: readonly SystemStar[],
  edges: readonly Edge[] = EDGES,
  sky: { w: number; h: number } = SKIES.wide,
  cols = 5,
  rows = 3,
): Array<{ key: string; a: string; b: string; weight: number }> {
  const cellOf = new Map<string, string>();
  for (const star of stars) {
    const cx = clamp(Math.floor((star.x / sky.w) * cols), 0, cols - 1);
    const cy = clamp(Math.floor((star.y / sky.h) * rows), 0, rows - 1);
    cellOf.set(star.page.id, `${cx}:${cy}`);
  }
  const anchorsById = new Map(anchors.map((anchor) => [anchor.id, anchor]));
  const out = new Map<string, { key: string; a: string; b: string; weight: number }>();
  for (const { a, b } of edges) {
    const ca = cellOf.get(a);
    const cb = cellOf.get(b);
    if (!ca || !cb || ca === cb) continue;
    if (!anchorsById.has(ca) || !anchorsById.has(cb)) continue;
    const key = [ca, cb].sort().join('~');
    const existing = out.get(key);
    if (existing) existing.weight = Math.min(1, existing.weight + 0.12);
    else out.set(key, { key, a: ca, b: cb, weight: 0.3 });
  }
  return [...out.values()];
}

/* ───────────────────────────── engagement ───────────────────────────── */

export interface HeatEntry {
  /** How many recorded results touched this page. */
  count: number;
  /** Mean score 0…100 where the feed provides one. */
  avgScore: number | null;
}

/** One result from the public results feed (`fetchBiweeklyAttempts`). */
export interface AttemptLike {
  drillTitle?: string;
  drillSlug?: string;
  scorePct?: number;
}

/**
 * Which page does a recorded result belong to?
 *
 * The results feed is written by the quiz pages and names its tests in prose
 * ("Unit 3 – TOEFL vocabulary"), so this maps the words to the page a learner
 * would actually open next. Anything unrecognised returns null, and the heat
 * map simply has no entry for it — better no data than a guess that paints a
 * false hotspot.
 */
export function pageForAttempt(attempt: AttemptLike): string | null {
  const text = `${attempt.drillSlug ?? ''} ${attempt.drillTitle ?? ''}`.toLowerCase();
  if (!text.trim()) return null;
  if (/toefl[\s-]*(ibt|full)/.test(text)) return 'toefl-ibt-mock';
  if (/toefl[\s-]*junior/.test(text)) return 'toefl-junior-assessments';
  if (/toefl[\s-]*(itp|planner)/.test(text)) return 'toefl-itp-planner';
  if (/toefl[\s-]*mini|mini[\s-]*mock/.test(text)) return 'toefl-mini-test';
  if (/toefl/.test(text)) return 'toefl-ibt-mock';
  if (/dictation|spell/.test(text)) return 'daily-assessment';
  if (/reading|library|book/.test(text)) return 'library';
  if (/vocab|word/.test(text)) return 'games';
  return null;
}

/**
 * Turn the public results feed into a per-page heat map.
 *
 * Traffic is relative, not absolute: the busiest page is 1.0 and everything
 * else is a fraction of it, because the map needs a scale-free "hottest thing
 * here" signal. With no results the map is empty — the UI then shows no
 * hotspot at all rather than a decorative one.
 */
export function heatByPage(attempts: readonly AttemptLike[]): Map<string, HeatEntry> {
  const acc = new Map<string, { count: number; scoreSum: number; scoreN: number }>();
  for (const attempt of attempts) {
    const page = pageForAttempt(attempt);
    if (!page) continue;
    const entry = acc.get(page) ?? { count: 0, scoreSum: 0, scoreN: 0 };
    entry.count += 1;
    if (typeof attempt.scorePct === 'number' && Number.isFinite(attempt.scorePct)) {
      entry.scoreSum += clamp(attempt.scorePct, 0, 100);
      entry.scoreN += 1;
    }
    acc.set(page, entry);
  }
  const out = new Map<string, HeatEntry>();
  for (const [page, entry] of acc) {
    out.set(page, {
      count: entry.count,
      avgScore: entry.scoreN ? Math.round(entry.scoreSum / entry.scoreN) : null,
    });
  }
  return out;
}

/** Normalise a heat map to 0…1, with the busiest page at 1. */
export function heatWeights(heat: ReadonlyMap<string, HeatEntry>): Map<string, number> {
  let max = 0;
  for (const entry of heat.values()) max = Math.max(max, entry.count);
  const out = new Map<string, number>();
  if (max === 0) return out;
  for (const [page, entry] of heat) out.set(page, entry.count / max);
  return out;
}

/* ───────────────────────────── minimap ───────────────────────────── */

export interface Rect { x: number; y: number; w: number; h: number }

/**
 * The part of the sky currently on screen, in sky units — the box the minimap
 * draws. `pan` is the world translation in pixels, `k` the zoom, and the
 * viewport its on-screen size.
 */
export function visibleSky(
  pan: { x: number; y: number },
  k: number,
  viewport: { w: number; h: number },
  sky: { w: number; h: number },
): Rect {
  if (!(k > 0) || !viewport.w || !viewport.h) return { x: 0, y: 0, w: sky.w, h: sky.h };
  // The world is drawn into a box of ratio sky.w:sky.h fitted inside the
  // viewport, then scaled by k around its centre and translated by pan.
  const scale = Math.max(viewport.w / sky.w, viewport.h / sky.h);
  const unitsW = viewport.w / (scale * k);
  const unitsH = viewport.h / (scale * k);
  const cx = sky.w / 2 - pan.x / (scale * k);
  const cy = sky.h / 2 - pan.y / (scale * k);
  return {
    x: cx - unitsW / 2,
    y: cy - unitsH / 2,
    w: unitsW,
    h: unitsH,
  };
}

/** Clamp a pan so the sky cannot be dragged out of reach. */
export function clampPan(
  pan: { x: number; y: number },
  k: number,
  viewport: { w: number; h: number },
  sky: { w: number; h: number },
): { x: number; y: number } {
  const scale = Math.max(viewport.w / sky.w, viewport.h / sky.h) * k;
  // At 1× the whole sky is visible, so lock the pan; zoomed in, allow half a
  // viewport of slack on each axis.
  const slackX = Math.max(0, (sky.w * scale - viewport.w) / 2 + viewport.w * 0.15);
  const slackY = Math.max(0, (sky.h * scale - viewport.h) / 2 + viewport.h * 0.15);
  return {
    x: clamp(pan.x, -slackX, slackX),
    y: clamp(pan.y, -slackY, slackY),
  };
}

/* ───────────────────────────── zoom bands ───────────────────────────── */

export type ZoomBand = 'far' | 'system' | 'planet';

/** What the map shows at a given zoom. Three bands, one job each:
 *  far  → anchors and galaxies (the universe);
 *  system → every page as a node (the constellation);
 *  planet → orbits, satellites and live detail (the world). */
export function bandFor(k: number): ZoomBand {
  if (k < ANCHOR_ZOOM) return 'far';
  if (k < 1.6) return 'system';
  return 'planet';
}

/* ───────────────────────────── labels ───────────────────────────── */

export interface LabelSlot {
  /** Anchor offset from the node centre, in sky units. */
  dx: number;
  dy: number;
  anchor: 'middle' | 'end' | 'start';
  /** False when this name could not be placed without covering another one
   *  and should stay hidden until the visitor looks at its world. */
  clear: boolean;
}

/**
 * Where each node's name sits.
 *
 * Names are the reason this is a layout problem and not a paint job: 26 labels
 * of 6–16 units in a 200×100 sky overprint each other if they are all centred
 * above their dot. Each node is offered four slots — above, below, right, left
 * — and the cheapest free one wins, in reading order of preference. A slot is
 * penalised for covering any node, for covering a name already placed, and for
 * leaving the sky; overlap is penalised harder than proximity, because a name
 * that is merely close still reads.
 *
 * Greedy and in a fixed order (larger, more important nodes choose first), so
 * the sky is identical on every visit.
 */
export function placeNodeLabels(
  stars: readonly SystemStar[],
  sky: { w: number; h: number },
  maxWidth = 17,
  /** How wide this world's drawn name is, in about-characters. Defaults to the
   *  page title; the map passes the short name it renders. */
  widthOf: (star: SystemStar) => number = (star) => star.page.title.length,
): Map<string, LabelSlot> {
  const out = new Map<string, LabelSlot>();
  const placed: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const rank: Record<NodeTier, number> = { hub: 0, major: 1, minor: 2 };
  const order = [...stars].sort((a, b) => rank[a.tier] - rank[b.tier] || a.page.title.length - b.page.title.length);

  for (const star of order) {
    const half = Math.min(maxWidth, Math.max(3, widthOf(star) * 0.52));
    const r = star.r;
    const candidates: Array<{ slot: Omit<LabelSlot, 'clear'>; box: { x1: number; y1: number; x2: number; y2: number } }> = [
      {
        slot: { dx: 0, dy: -(r + 3.1), anchor: 'middle' },
        box: { x1: star.x - half, y1: star.y - r - 3.6, x2: star.x + half, y2: star.y - r - 0.9 },
      },
      {
        slot: { dx: 0, dy: r + 5.4, anchor: 'middle' },
        box: { x1: star.x - half, y1: star.y + r + 0.9, x2: star.x + half, y2: star.y + r + 4.9 },
      },
      {
        slot: { dx: r + 2.4, dy: 1.1, anchor: 'start' },
        box: { x1: star.x + r + 1.6, y1: star.y - 1.9, x2: star.x + r + 2.4 + half * 2, y2: star.y + 1.9 },
      },
      {
        slot: { dx: -(r + 2.4), dy: 1.1, anchor: 'end' },
        box: { x1: star.x - r - 2.4 - half * 2, y1: star.y - 1.9, x2: star.x - r - 1.6, y2: star.y + 1.9 },
      },
      // Two diagonal escapes, for the crowded corners where above/below/side
      // are all taken.
      {
        slot: { dx: r + 1.9, dy: -(r + 2.2), anchor: 'start' },
        box: { x1: star.x + r + 1.2, y1: star.y - r - 4.4, x2: star.x + r + 1.2 + half * 2, y2: star.y - r - 1.4 },
      },
      {
        slot: { dx: -(r + 1.9), dy: r + 4.2, anchor: 'end' },
        box: { x1: star.x - r - 1.9 - half * 2, y1: star.y + r + 1.4, x2: star.x - r - 1.2, y2: star.y + r + 4.4 },
      },
    ];

    let best = candidates[0];
    let bestCost = Infinity;
    for (const candidate of candidates) {
      const { box } = candidate;
      let cost = 0;
      if (box.x1 < 1 || box.x2 > sky.w - 1 || box.y1 < 1 || box.y2 > sky.h - 1) cost += 60;
      for (const other of stars) {
        if (other === star) continue;
        const pad = other.r + 0.8;
        if (other.x > box.x1 - pad && other.x < box.x2 + pad && other.y > box.y1 - pad && other.y < box.y2 + pad) cost += 9;
      }
      for (const box2 of placed) {
        const ox = Math.min(box.x2, box2.x2) - Math.max(box.x1, box2.x1);
        const oy = Math.min(box.y2, box2.y2) - Math.max(box.y1, box2.y1);
        // Name over name is the one thing a reader cannot resolve, so it is
        // priced far above merely brushing a node or the sky's edge. A name
        // that still cannot be freed is reported as not clear (see below) and
        // the component leaves it off until the visitor looks at that world.
        if (ox > -0.5 && oy > -0.5) cost += 400 + Math.max(0, ox) * 4 + Math.max(0, oy) * 4;
      }
      if (cost < bestCost) { bestCost = cost; best = candidate; }
    }
    placed.push(best.box);
    out.set(star.page.id, { ...best.slot, clear: bestCost < 400 });
  }
  return out;
}
