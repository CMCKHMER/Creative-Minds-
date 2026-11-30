// The knowledge galaxy — layout and graph maths.
//
// The home directory used to be a grid of cards. A learner does not read the
// site as five categories of twelve boxes; they follow a thread — "I am doing
// TOEFL, what helps with TOEFL?" This module turns the flat page map into a
// graph you can walk: pages are stars, and the lines between them are the
// paths a learner could actually take.
//
// Pure data + pure functions (no React, no DOM, no canvas) so the layout and
// the adjacency rules are testable without a browser.
//
// DESIGN DECISIONS
//   · The graph is authored, not inferred. Tags would produce plausible-looking
//     but meaningless edges ("pricing" and "faq" both say "free"); these edges
//     are the paths a teacher actually walks, so a line on the map is a
//     promise the site can keep.
//   · Positions are computed deterministically. A random scatter would move
//     under the user between visits; the same site must produce the same sky.
//   · Groups become clusters, so the sky reads as five constellations rather
//     than 27 unrelated dots.

import { SITE_PAGES, type PageGroupId, type SitePage } from './sitePages';

/** A star in the sky: one page, placed. */
export interface Star {
  page: SitePage;
  /** Position in sky space: x in 0…sky.w, y in 0…sky.h (see SKIES). */
  x: number;
  y: number;
}

export interface Edge {
  /** Page ids. */
  a: string;
  b: string;
}

/**
 * Authored paths. Each pair is a link a learner could plausibly follow in one
 * hop, so the map teaches the site instead of decorating it.
 *
 * Rules for adding an edge: both ends must be real pages, the hop must make
 * sense without explanation, and the graph must stay walkable (see the
 * connectivity test).
 */
export const EDGES: readonly Edge[] = [
  // The hub is the centre of the network: the sphere's CORE, and the page
  // that carries the introduction, journey and roadmap.
  { a: 'hub', b: 'features' },
  { a: 'hub', b: 'whats-live' },
  { a: 'hub', b: 'toolkit' },

  // Announcements is what is new — it points at the test cluster.
  { a: 'announcements', b: 'toefl-ibt-mock' },
  { a: 'announcements', b: 'news' },
  { a: 'announcements', b: 'whats-live' },

  // The TOEFL cluster: you learn the test, then practise, then drill.
  { a: 'toefl-ibt-mock', b: 'toefl-mini-test' },
  { a: 'toefl-ibt-mock', b: 'toefl-junior-assessments' },
  { a: 'toefl-ibt-mock', b: 'toefl-itp-planner' },
  { a: 'toefl-mini-test', b: 'daily-assessment' },
  { a: 'toefl-itp-planner', b: 'daily-assessment' },
  { a: 'toefl-junior-assessments', b: 'resources' },

  // Programs: the pathways, and what you read and play inside them.
  { a: 'kid-grades', b: 'library' },
  { a: 'kid-grades', b: 'resources' },
  { a: 'gep-isec', b: 'resources' },
  { a: 'library', b: 'games' },
  { a: 'games', b: 'brain-lounge' },
  { a: 'gep-isec', b: 'library' },

  // Classroom: the lesson loop the teacher actually runs.
  { a: 'teacher-tools', b: 'lms-workspace' },
  { a: 'lms-workspace', b: 'live-results' },
  { a: 'live-results', b: 'daily-assessment' },
  { a: 'teacher-tools', b: 'interactive-demo' },
  { a: 'interactive-demo', b: 'lms-workspace' },

  // Bridges between clusters — these are the "discover a new path" hops.
  { a: 'resources', b: 'teacher-tools' },
  { a: 'library', b: 'toefl-ibt-mock' },
  { a: 'live-results', b: 'toefl-mini-test' },
  { a: 'features', b: 'toolkit' },
  { a: 'whats-live', b: 'features' },

  // About: the commercial and support tail.
  { a: 'toolkit', b: 'practice-notes' },
  { a: 'practice-notes', b: 'roi-calc' },
  { a: 'roi-calc', b: 'pricing' },
  { a: 'pricing', b: 'faq' },
  { a: 'faq', b: 'get-started' },
  { a: 'get-started', b: 'features' },
  { a: 'features', b: 'users-admin' },

  // Second-pass bridges. Without these, five pages sat five hops from the
  // front door — a discovery map where the reward is that far away teaches
  // nothing (caught by the hop-count test in galaxy.test.ts).
  { a: 'announcements', b: 'pricing' },
  { a: 'toefl-ibt-mock', b: 'interactive-demo' },
  { a: 'games', b: 'teacher-tools' },
  { a: 'toefl-ibt-mock', b: 'teacher-tools' },
  { a: 'resources', b: 'pricing' },
];

/**
 * The sky's coordinate space, and it is not one shape.
 *
 * A phone's map pane is nearly square (a 350×320 card); a desktop's is about
 * 2:1. One layout cannot serve both: drawn 2:1 in a square pane the sky
 * letterboxes into a band of empty glass, and drawn square in a wide pane it
 * leaves the middle third of the stage blank. So there are two authored skies
 * — the same pages, the same edges, a different composition — and the
 * component picks one from the pane it is given.
 */
export type SkyFit = 'wide' | 'compact';

export const SKIES: Record<SkyFit, { w: number; h: number }> = {
  wide: { w: 200, h: 100 },
  compact: { w: 116, h: 100 },
};

export const skyFor = (fit: SkyFit) => SKIES[fit];

/** Cluster centres, per sky. News is the front door: top-left, where reading
 *  starts. The wide sky spreads horizontally; the compact one stacks the
 *  constellations so a nearly-square pane is filled top to bottom. */
export const CLUSTER_CENTRES: Record<SkyFit, Record<PageGroupId, { x: number; y: number }>> = {
  wide: {
    news: { x: 38, y: 25 },
    tests: { x: 126, y: 23 },
    programs: { x: 169, y: 50 },
    classroom: { x: 93, y: 73 },
    about: { x: 27, y: 60 },
  },
  compact: {
    news: { x: 31, y: 15 },
    tests: { x: 84, y: 21 },
    programs: { x: 85, y: 55 },
    classroom: { x: 45, y: 79 },
    about: { x: 22, y: 47 },
  },
};

/** Cluster radii, per sky. Wide skies use wide ellipses (they have the width);
 *  compact ones use rounder clusters so nothing is pressed against an edge. */
export const CLUSTER_RADII: Record<SkyFit, Record<PageGroupId, { x: number; y: number }>> = {
  wide: {
    news: { x: 16, y: 11 },
    tests: { x: 25, y: 15 },
    programs: { x: 23, y: 16 },
    classroom: { x: 21, y: 13 },
    about: { x: 19, y: 13 },
  },
  compact: {
    news: { x: 15, y: 7 },
    tests: { x: 17, y: 14 },
    programs: { x: 17, y: 13 },
    classroom: { x: 16, y: 8 },
    about: { x: 12, y: 26 },
  },
};

/** No two stars closer than this (map units). Clear of a ~13px label placed
 *  beside a star, and comfortably wider than a fingertip's hit area. */
export const MIN_STAR_GAP = 7;

/** Deterministic per-page jitter, so each star has its own place in its
 *  constellation without a random number generator (same sky every visit). */
function hash01(id: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // Map to 0…1
  return ((h >>> 0) % 100000) / 100000;
}

/**
 * Place every page in its cluster.
 *
 * Each star gets a slot on a sunflower spiral inside its ellipse (even spread,
 * no clumps), then a few relaxation passes push apart any pair that ended up
 * closer than MIN_STAR_GAP. Relaxation is what makes the labels readable: a
 * spiral alone guarantees angle, not distance, once jitter is added.
 *
 * Deterministic and clamped to the drawable box, so the same site produces the
 * same sky on every visit — and galaxy.test.ts can prove it.
 */
export function layoutStars(pages: readonly SitePage[] = SITE_PAGES, fit: SkyFit = 'wide'): Star[] {
  const sky = SKIES[fit];
  const centres = CLUSTER_CENTRES[fit];
  const allRadii = CLUSTER_RADII[fit];
  const byGroup = new Map<PageGroupId, SitePage[]>();
  for (const page of pages) {
    const list = byGroup.get(page.group) ?? [];
    list.push(page);
    byGroup.set(page.group, list);
  }

  const stars: Star[] = [];
  for (const [group, list] of byGroup) {
    const centre = centres[group];
    const radii = allRadii[group];
    // Announcements leads its cluster: put it nearest the centre.
    const ordered = [...list].sort((a, b) => {
      if (a.id === 'announcements') return -1;
      if (b.id === 'announcements') return 1;
      return a.id.localeCompare(b.id);
    });
    const count = ordered.length;
    const golden = Math.PI * (3 - Math.sqrt(5));
    ordered.forEach((page, index) => {
      if (index === 0) {
        stars.push({ page, x: centre.x, y: centre.y });
        return;
      }
      // Sunflower spiral: radius grows as sqrt(index) so every star gets the
      // same area; then squashed into the cluster's ellipse. `+ 0.5` keeps the
      // innermost star off the very centre in a small cluster.
      const radius = Math.sqrt((index + 0.5) / count);
      const angle = index * golden;
      const jitterX = (hash01(page.id, 1) - 0.5) * 2.4;
      const jitterY = (hash01(page.id, 2) - 0.5) * 2.4;
      stars.push({
        page,
        x: centre.x + Math.cos(angle) * radius * radii.x + jitterX,
        y: centre.y + Math.sin(angle) * radius * radii.y + jitterY,
      });
    });
  }

  relax(stars, sky);
  for (const star of stars) {
    star.x = clamp(star.x, 7, sky.w - 7);
    star.y = clamp(star.y, 7, sky.h - 8);
  }
  return stars;
}

/** Push apart any two stars closer than MIN_STAR_GAP. A handful of passes is
 *  enough at this size, and the result stays deterministic (no randomness, no
 *  clock, no dependence on iteration order beyond a sorted pair loop). */
function relax(stars: Star[], sky: { w: number; h: number }, passes = 80) {
  for (let pass = 0; pass < passes; pass += 1) {
    let moved = false;
    for (let i = 0; i < stars.length; i += 1) {
      for (let j = i + 1; j < stars.length; j += 1) {
        const a = stars[i];
        const b = stars[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d >= MIN_STAR_GAP) continue;
        if (d === 0) {
          // Exactly coincident: nudge along a deterministic direction.
          dx = 1;
          dy = 0.35;
          d = Math.hypot(dx, dy);
        }
        const push = (MIN_STAR_GAP - d) / 2 + 0.05;
        const ux = dx / d;
        const uy = dy / d;
        // Clamp inside the loop: an edge must not absorb the push and hand the
        // overlap straight back at the end.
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

/**
 * Where each name sits relative to its star.
 *
 * Labels are the reason this is a real layout problem: 26 names of about 6–14
 * user units in a 200×100 sky will overprint each other if they are simply
 * centred above every dot. So each star is offered four candidate positions —
 * above, below, left, right — and the best free one wins, in order of how
 * readable it is (above reads first; side labels tuck between neighbours).
 *
 * Cost model: a candidate is penalised for overlapping any star (including its
 * own dot), and for overlapping a name already placed. Placement is greedy and
 * in a fixed order, so the sky is identical on every visit.
 */
export interface LabelPlacement {
  /** Anchor offset from the star, in user units. */
  dx: number;
  dy: number;
  anchor: 'middle' | 'end' | 'start';
}

const LABEL_BOX = { halfWidth: 5.2, above: 5.2, below: 2.2, side: 1.5 };

export function placeLabels(
  stars: readonly Star[],
  sky: { w: number; h: number } = SKIES.wide,
): Map<string, LabelPlacement> {
  const placed: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const out = new Map<string, LabelPlacement>();

  // Bigger constellations first: they have fewer free slots, so they choose
  // before the busy little ones fill the gaps.
  const order = [...stars].sort((a, b) => a.page.title.length - b.page.title.length);

  for (const star of order) {
    const label = star.page.title;
    const half = Math.min(LABEL_BOX.halfWidth * 2, Math.max(2.4, label.length * 0.62));
    const candidates: Array<{ p: LabelPlacement; box: { x1: number; y1: number; x2: number; y2: number } }> = [
      { p: { dx: 0, dy: -4.1, anchor: 'middle' }, box: { x1: star.x - half, y1: star.y - LABEL_BOX.above - 2.6, x2: star.x + half, y2: star.y - 1.4 } },
      { p: { dx: 0, dy: 6.1, anchor: 'middle' }, box: { x1: star.x - half, y1: star.y + 1.4, x2: star.x + half, y2: star.y + LABEL_BOX.below + 4.6 } },
      { p: { dx: 3.4, dy: 0.9, anchor: 'start' }, box: { x1: star.x + 2.6, y1: star.y - 1.6, x2: star.x + 3.4 + half * 2, y2: star.y + LABEL_BOX.side + 1.6 } },
      { p: { dx: -3.4, dy: 0.9, anchor: 'end' }, box: { x1: star.x - 3.4 - half * 2, y1: star.y - 1.6, x2: star.x - 2.6, y2: star.y + LABEL_BOX.side + 1.6 } },
    ];

    let best = candidates[0];
    let bestCost = Infinity;
    for (const candidate of candidates) {
      const { box } = candidate;
      let cost = 0;
      // Outside the stage is unreadable.
      if (box.x1 < 1 || box.x2 > sky.w - 1 || box.y1 < 1 || box.y2 > sky.h - 1) cost += 100;
      // Never cover a star.
      for (const other of stars) {
        if (other === star) continue;
        if (other.x > box.x1 - 1.2 && other.x < box.x2 + 1.2 && other.y > box.y1 - 1.2 && other.y < box.y2 + 1.2) cost += 12;
      }
      // Never cover an already-placed name.
      for (const other of placed) {
        const overlapX = Math.min(box.x2, other.x2) - Math.max(box.x1, other.x1);
        const overlapY = Math.min(box.y2, other.y2) - Math.max(box.y1, other.y1);
        if (overlapX > -0.4 && overlapY > -0.4) cost += 20 + Math.max(0, overlapX) * 2 + Math.max(0, overlapY) * 2;
      }
      if (cost < bestCost) { bestCost = cost; best = candidate; }
    }
    placed.push(best.box);
    out.set(star.page.id, best.p);
  }
  return out;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

/** Adjacency index: page id → its neighbours. Built once. */
export function buildAdjacency(edges: readonly Edge[] = EDGES): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  const add = (from: string, to: string) => {
    const set = map.get(from) ?? new Set<string>();
    set.add(to);
    map.set(from, set);
  };
  for (const { a, b } of edges) {
    add(a, b);
    add(b, a);
  }
  return map;
}

/** Every edge whose two ends are both known pages — drops stale entries so a
 *  renamed page cannot leave a line pointing at nothing. */
export function liveEdges(edges: readonly Edge[] = EDGES, pages: readonly SitePage[] = SITE_PAGES): Edge[] {
  const ids = new Set(pages.map((p) => p.id));
  return edges.filter((e) => ids.has(e.a) && ids.has(e.b));
}

/** The pages one hop from `id`, in site order. */
export function neighboursOf(id: string, pages: readonly SitePage[] = SITE_PAGES): SitePage[] {
  const adjacency = buildAdjacency(liveEdges(EDGES, pages));
  const near = adjacency.get(id);
  if (!near) return [];
  return pages.filter((p) => near.has(p.id));
}

/**
 * How many hops from `start` to every other page (breadth-first). Used by the
 * "you are here" panel to show what is one step away, and by the tests to
 * prove the map is actually walkable.
 */
export function hopDistances(start: string, pages: readonly SitePage[] = SITE_PAGES): Map<string, number> {
  const adjacency = buildAdjacency(liveEdges(EDGES, pages));
  const dist = new Map<string, number>([[start, 0]]);
  const queue = [start];
  while (queue.length) {
    const current = queue.shift() as string;
    const d = dist.get(current) as number;
    for (const next of adjacency.get(current) ?? []) {
      if (dist.has(next)) continue;
      dist.set(next, d + 1);
      queue.push(next);
    }
  }
  return dist;
}

/** True when every page can be reached from every other page. */
export function isConnected(pages: readonly SitePage[] = SITE_PAGES): boolean {
  if (pages.length === 0) return true;
  const reachable = hopDistances(pages[0].id, pages);
  return pages.every((p) => reachable.has(p.id));
}

/** The shortest path between two pages, for the "how are these related?"
 *  tooltip. Empty when there is no path. */
export function pathBetween(from: string, to: string, pages: readonly SitePage[] = SITE_PAGES): string[] {
  if (from === to) return [from];
  const adjacency = buildAdjacency(liveEdges(EDGES, pages));
  const prev = new Map<string, string>([[from, from]]);
  const queue = [from];
  while (queue.length) {
    const current = queue.shift() as string;
    if (current === to) break;
    for (const next of adjacency.get(current) ?? []) {
      if (prev.has(next)) continue;
      prev.set(next, current);
      queue.push(next);
    }
  }
  if (!prev.has(to)) return [];
  const out: string[] = [];
  for (let at: string | undefined = to; at && at !== from; at = prev.get(at)) {
    if (at !== to) out.push(at);
  }
  return [from, ...out.reverse(), to];
}

/**
 * "Discover a route": pick a page a learner would not have found by accident,
 * and return the shortest walk to it.
 *
 * The point is distance. A direct neighbour is already listed in the paths
 * panel, so suggesting one teaches nothing; two or three hops away is the
 * sweet spot — far enough to be a discovery, short enough to follow. Targets
 * in a different group are preferred, because the most useful thing the map
 * can say is "these unrelated-looking parts of CMC belong together".
 *
 * `offset` makes the suggestion rotate on repeated presses while staying
 * deterministic (same offset, same route) — a pure function with no clock and
 * no randomness, so it is testable and never differs between server and client.
 */
export function suggestRoute(
  from: string,
  offset = 0,
  pages: readonly SitePage[] = SITE_PAGES,
): string[] {
  const start = pages.find((p) => p.id === from);
  if (!start) return [];
  const dist = hopDistances(from, pages);

  const elsewhere = (page: SitePage) => page.group !== start.group;
  // 3 hops first (the real discovery), then 2, then anything reachable.
  const tiers: string[][] = [
    pages.filter((p) => dist.get(p.id) === 3 && elsewhere(p)).map((p) => p.id),
    pages.filter((p) => dist.get(p.id) === 2 && elsewhere(p)).map((p) => p.id),
    pages.filter((p) => dist.get(p.id) === 3).map((p) => p.id),
    pages.filter((p) => dist.get(p.id) === 2).map((p) => p.id),
  ];
  const candidates = tiers.find((tier) => tier.length > 0);
  if (!candidates) return [];
  const sorted = [...candidates].sort();
  const target = sorted[((offset % sorted.length) + sorted.length) % sorted.length];
  return pathBetween(from, target, pages);
}

/** Filter the sky by a search query; returns the ids that survive. Matching is
 *  the same shape as the old directory's filter so muscle memory still works. */
export function matchIds(pages: readonly SitePage[], query: string): Set<string> {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return new Set(pages.map((p) => p.id));
  return new Set(
    pages
      .filter((page) => {
        const group = page.group.replace(/-/g, ' ');
        const text = `${page.title} ${page.blurb} ${group} ${page.id.replace(/-/g, ' ')} ${page.badge ?? ''}`.toLowerCase();
        return words.every((w) => text.includes(w));
      })
      .map((p) => p.id),
  );
}

/** Map labels must fit between stars, so a long page title is shortened at a
 *  word boundary. The full title is always available in the paths panel and
 *  the accessible name — this is a visual alias only. */
export function shortLabel(title: string, max = 18): string {
  if (title.length <= max) return title;
  const cut = title.slice(0, max);
  const space = cut.lastIndexOf(' ');
  const head = space >= 8 ? cut.slice(0, space) : cut;
  return `${head.replace(/[\s,]+$/, '')}…`;
}
