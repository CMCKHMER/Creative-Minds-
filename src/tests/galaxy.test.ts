import { describe, expect, it } from 'vitest';
import {
  CLUSTER_CENTRES, EDGES, buildAdjacency, hopDistances, isConnected, layoutStars,
  liveEdges, matchIds, MIN_STAR_GAP, neighboursOf, pathBetween, placeLabels, SKIES, shortLabel,
  suggestRoute,
} from '../lib/galaxy';

const SKY = SKIES.wide;
import { PAGE_GROUPS, SITE_PAGES } from '../lib/sitePages';

describe('the graph is honest', () => {
  it('every edge points at two real pages', () => {
    const ids = new Set(SITE_PAGES.map((p) => p.id));
    for (const e of EDGES) {
      expect(ids.has(e.a), `unknown page "${e.a}" in an edge`).toBe(true);
      expect(ids.has(e.b), `unknown page "${e.b}" in an edge`).toBe(true);
      expect(e.a).not.toBe(e.b);
    }
  });

  it('has no duplicate edges (in either direction)', () => {
    const seen = new Set<string>();
    for (const { a, b } of EDGES) {
      const key = [a, b].sort().join('~');
      expect(seen.has(key), `duplicate edge ${key}`).toBe(false);
      seen.add(key);
    }
  });

  it('leaves no page isolated — the whole site is one walkable galaxy', () => {
    expect(isConnected()).toBe(true);
  });

  it('drops a stale edge rather than drawing a line to nowhere', () => {
    const partial = SITE_PAGES.filter((p) => p.id !== 'pricing');
    const edges = liveEdges(EDGES, partial);
    expect(edges.some((e) => e.a === 'pricing' || e.b === 'pricing')).toBe(false);
  });

  it('reaches every page from the front door in a short hop count', () => {
    const dist = hopDistances('announcements');
    expect(dist.size).toBe(SITE_PAGES.length);
    // A map where half the site is five clicks deep does not teach discovery.
    const deepest = Math.max(...dist.values());
    expect(deepest).toBeLessThanOrEqual(4);
  });
});

describe('layout', () => {
  const stars = layoutStars();

  it('places every page exactly once', () => {
    expect(stars).toHaveLength(SITE_PAGES.length);
    expect(new Set(stars.map((s) => s.page.id)).size).toBe(SITE_PAGES.length);
  });

  it('is deterministic — the same site gives the same sky', () => {
    const again = layoutStars();
    expect(again).toEqual(stars);
  });

  it('keeps every star inside the canvas', () => {
    for (const s of stars) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThanOrEqual(SKY.w);
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThanOrEqual(SKY.h);
    }
  });

  it('puts announcements at its cluster centre (it leads the map)', () => {
    const a = stars.find((s) => s.page.id === 'announcements');
    expect(a).toBeDefined();
    expect(a!.x).toBeCloseTo(CLUSTER_CENTRES.wide.news.x, 0);
    expect(a!.y).toBeCloseTo(CLUSTER_CENTRES.wide.news.y, 0);
  });

  // Labels are drawn beside stars, so "not exactly on top of each other" is
  // not enough: two stars 4 units apart print two names over each other. The
  // relaxation pass in layoutStars exists for this number.
  it('keeps every pair of stars far enough apart for their labels', () => {
    for (let i = 0; i < stars.length; i++) {
      for (let j = i + 1; j < stars.length; j++) {
        const d = Math.hypot(stars[i].x - stars[j].x, stars[i].y - stars[j].y);
        expect(d, `${stars[i].page.id} and ${stars[j].page.id} are ${d.toFixed(1)} apart`).toBeGreaterThan(MIN_STAR_GAP - 0.6);
      }
    }
  });

  it('spreads across a 2:1 sky, matching the pane it is drawn in', () => {
    // The map pane is about twice as wide as it is tall. A square layout would
    // letterbox into a square of empty glass, which is exactly what the first
    // screenshot showed.
    expect(SKY.w).toBe(SKY.h * 2);
    const xs = stars.map((s) => s.x);
    const ys = stars.map((s) => s.y);
    expect(Math.min(...xs)).toBeLessThan(SKY.w * 0.1);
    expect(Math.max(...xs)).toBeGreaterThan(SKY.w * 0.9);
    expect(Math.min(...ys)).toBeLessThan(SKY.h * 0.2);
    expect(Math.max(...ys)).toBeGreaterThan(SKY.h * 0.75);
  });

  it('has a centre for every group', () => {
    for (const g of PAGE_GROUPS) {
      expect(CLUSTER_CENTRES.wide[g.id]).toBeDefined();
      expect(CLUSTER_CENTRES.compact[g.id]).toBeDefined();
    }
  });
});

describe('adjacency', () => {
  it('is symmetric — a path works both ways', () => {
    const adjacency = buildAdjacency();
    for (const [from, set] of adjacency) {
      for (const to of set) {
        expect(adjacency.get(to)?.has(from), `${from} → ${to} is one-way`).toBe(true);
      }
    }
  });

  it('lists neighbours in site order', () => {
    const near = neighboursOf('toefl-ibt-mock');
    const order = SITE_PAGES.map((p) => p.id);
    const positions = near.map((p) => order.indexOf(p.id));
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it('returns nothing for an unknown page instead of throwing', () => {
    expect(neighboursOf('not-a-page')).toEqual([]);
  });

  it('finds a real path between two distant pages', () => {
    const path = pathBetween('news', 'users-admin');
    expect(path[0]).toBe('news');
    expect(path[path.length - 1]).toBe('users-admin');
    expect(path.length).toBeGreaterThan(2);
    // every hop must be a real edge
    const adjacency = buildAdjacency();
    for (let i = 0; i < path.length - 1; i++) {
      expect(adjacency.get(path[i])?.has(path[i + 1]), `no edge ${path[i]} → ${path[i + 1]}`).toBe(true);
    }
  });

  it('is empty for a page that is not in the graph', () => {
    expect(pathBetween('news', 'not-a-page')).toEqual([]);
  });
});

describe('search', () => {
  it('returns everything for an empty query', () => {
    expect(matchIds(SITE_PAGES, '').size).toBe(SITE_PAGES.length);
  });

  it('matches a title word', () => {
    expect(matchIds(SITE_PAGES, 'pricing').has('pricing')).toBe(true);
  });

  it('matches the group name, so "tests" finds the test cluster', () => {
    const hits = matchIds(SITE_PAGES, 'tests');
    expect(hits.has('toefl-ibt-mock')).toBe(true);
  });

  it('requires every word of a multi-word query', () => {
    const hits = matchIds(SITE_PAGES, 'toefl mock');
    expect(hits.has('toefl-ibt-mock')).toBe(true);
    expect(hits.has('pricing')).toBe(false);
  });

  it('returns nothing for a miss', () => {
    expect(matchIds(SITE_PAGES, 'zzzqqq').size).toBe(0);
  });
});

describe('discover a route', () => {
  it('returns a real, walkable path of two or three steps', () => {
    for (const from of ['announcements', 'toefl-ibt-mock', 'games', 'pricing']) {
      const path = suggestRoute(from, 1);
      expect(path[0], `route from ${from} must start there`).toBe(from);
      expect(path.length - 1).toBeGreaterThanOrEqual(2);
      expect(path.length - 1).toBeLessThanOrEqual(3);
      const adjacency = buildAdjacency();
      for (let i = 0; i < path.length - 1; i += 1) {
        expect(adjacency.get(path[i])?.has(path[i + 1]), `no edge ${path[i]} → ${path[i + 1]}`).toBe(true);
      }
    }
  });

  it('prefers a different constellation, which is the point of the feature', () => {
    const from = SITE_PAGES.find((p) => p.id === 'toefl-ibt-mock')!;
    const end = SITE_PAGES.find((p) => p.id === suggestRoute(from.id, 1).at(-1))!;
    expect(end.group).not.toBe(from.group);
  });

  it('is deterministic, and rotates when asked', () => {
    expect(suggestRoute('games', 1)).toEqual(suggestRoute('games', 1));
    const seen = new Set<string>();
    for (let offset = 0; offset < 6; offset += 1) seen.add(suggestRoute('games', offset).join('>'));
    expect(seen.size).toBeGreaterThan(1);
  });

  it('never suggests the page you are already on', () => {
    const path = suggestRoute('pricing', 2);
    expect(path.length).toBeGreaterThan(1);
    expect(path.at(-1)).not.toBe('pricing');
  });

  it('is empty for an unknown start', () => {
    expect(suggestRoute('nope')).toEqual([]);
  });
});

describe('labels', () => {
  const stars = layoutStars();
  const labels = placeLabels(stars);

  it('places a label for every star, inside the stage', () => {
    expect(labels.size).toBe(stars.length);
    for (const star of stars) {
      const p = labels.get(star.page.id)!;
      expect(p).toBeDefined();
      const x = star.x + p.dx;
      const y = star.y + p.dy;
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(SKY.w);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(SKY.h);
    }
  });

  it('keeps most names clear of each other', () => {
    // Not a guarantee of zero collisions — a 26-label map has tight corners —
    // but the placement pass must actually be placing, not stacking. Counting
    // same-side, same-column labels is the cheap proxy for overprinting.
    let clashes = 0;
    const list = [...labels.entries()];
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        const a = stars.find((s) => s.page.id === list[i][0])!;
        const b = stars.find((s) => s.page.id === list[j][0])!;
        const pa = list[i][1];
        const pb = list[j][1];
        const ax = a.x + pa.dx; const ay = a.y + pa.dy;
        const bx = b.x + pb.dx; const by = b.y + pb.dy;
        if (Math.abs(ax - bx) < 5 && Math.abs(ay - by) < 2.4) clashes += 1;
      }
    }
    expect(clashes, `${clashes} pairs of names sit on each other`).toBeLessThanOrEqual(4);
  });

  it('is deterministic', () => {
    const again = placeLabels(layoutStars());
    for (const [id, p] of labels) expect(again.get(id)).toEqual(p);
  });

  it('shortens long titles only at a word boundary', () => {
    const short = shortLabel('Daily assessment records', 18);
    expect(short.endsWith('…')).toBe(true);
    expect(short).not.toMatch(/\s…$/);
    expect(shortLabel('Games')).toBe('Games');
  });
});

describe('two skies', () => {
  it('composes the compact sky inside its own bounds', () => {
    const compact = SKIES.compact;
    const stars = layoutStars(SITE_PAGES, 'compact');
    expect(stars.length).toBe(SITE_PAGES.length);
    for (const star of stars) {
      expect(star.x).toBeGreaterThanOrEqual(0);
      expect(star.x).toBeLessThanOrEqual(compact.w);
      expect(star.y).toBeGreaterThanOrEqual(0);
      expect(star.y).toBeLessThanOrEqual(compact.h);
    }
  });

  it('keeps the compact sky as spread out as the pane it fills', () => {
    const stars = layoutStars(SITE_PAGES, 'compact');
    const ys = stars.map((s) => s.y);
    // A phone pane is nearly square, so a compact sky has to use its height:
    // a horizontal band of stars in a square pane is the bug this prevents.
    expect(Math.min(...ys)).toBeLessThan(SKIES.compact.h * 0.25);
    expect(Math.max(...ys)).toBeGreaterThan(SKIES.compact.h * 0.75);
  });

  it('gives the compact sky the same place to stand for labels', () => {
    const stars = layoutStars(SITE_PAGES, 'compact');
    const labels = placeLabels(stars, SKIES.compact);
    expect(labels.size).toBe(stars.length);
    for (const [id, p] of labels) {
      const star = stars.find((s) => s.page.id === id)!;
      expect(star.x + p.dx).toBeGreaterThan(0);
      expect(star.x + p.dx).toBeLessThan(SKIES.compact.w);
    }
  });
});
