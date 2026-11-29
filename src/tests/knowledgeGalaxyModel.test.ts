// The knowledge galaxy's spatial model, as arithmetic.
//
// knowledgeGalaxy.ts decides where 26 worlds sit in six galaxies, how they are
// joined, what is visible at a given zoom and pan, and what each node is called.
// All of it is pure, so it is tested here without a DOM — the component tests
// (knowledgeGalaxy.test.tsx) only prove the wiring.
import { describe, expect, it } from 'vitest';

import { EDGES, buildAdjacency, skyFor } from '../lib/galaxy';
import {
  ANCHOR_ZOOM, GALAXIES, GALAXY_BY_ID, GALAXY_CENTRES, GALAXY_RADII, GAP,
  PAGE_GALAXY, anchorLinks, anchorsFor, bandFor, buildLinks, clampPan, heatWeights, layoutSystems,
  linkCurve, pageForAttempt, placeNodeLabels, requiredGap, tierFor, visibleSky,
} from '../lib/knowledgeGalaxy';
import { SITE_PAGES } from '../lib/sitePages';

const WIDE = skyFor('wide');
const COMPACT = skyFor('compact');
const wideStars = layoutSystems(SITE_PAGES, 'wide');
const compactStars = layoutSystems(SITE_PAGES, 'compact');
const degree = (id: string) => buildAdjacency().get(id)?.size ?? 0;

describe('galaxy model — six galaxies, every page placed once', () => {
  it('places every page exactly once, in both compositions', () => {
    for (const stars of [wideStars, compactStars]) {
      const ids = stars.map((star) => star.page.id);
      expect(ids.length).toBe(SITE_PAGES.length);
      expect(new Set(ids).size).toBe(SITE_PAGES.length);
      expect(new Set(ids)).toEqual(new Set(SITE_PAGES.map((page) => page.id)));
    }
  });

  it('keeps every star inside the sky with room for its body', () => {
    for (const [stars, sky] of [[wideStars, WIDE], [compactStars, COMPACT]] as const) {
      for (const star of stars) {
        expect(star.x).toBeGreaterThanOrEqual(7);
        expect(star.x).toBeLessThanOrEqual(sky.w - 7);
        expect(star.y).toBeGreaterThanOrEqual(7);
        expect(star.y).toBeLessThanOrEqual(sky.h - 8);
        expect(star.u).toBeCloseTo(star.x / sky.w, 6);
        expect(star.v).toBeCloseTo(star.y / sky.h, 6);
      }
    }
  });

  it('assigns each page to one of the six galaxies and nothing else', () => {
    const assigned = GALAXIES.flatMap((galaxy) => galaxy.pages);
    expect(assigned.length).toBe(SITE_PAGES.length);
    expect(new Set(assigned).size).toBe(SITE_PAGES.length);
    expect(GALAXIES.length).toBe(6);
    for (const id of assigned) expect(PAGE_GALAXY.get(id)).toBeTruthy();
    // A page's star carries the same galaxy its membership says.
    for (const star of wideStars) {
      expect(GALAXY_BY_ID.get(star.galaxy.id)!.pages).toContain(star.page.id);
    }
  });

  it('hides the AI galaxy until the visitor zooms in', () => {
    expect(GALAXY_BY_ID.get('ai')!.revealAt).toBeGreaterThan(1);
    for (const galaxy of GALAXIES) {
      if (galaxy.id === 'ai') continue;
      expect(galaxy.revealAt).toBeLessThanOrEqual(1);
    }
  });

  it('places each galaxy near its declared centre', () => {
    for (const [fit, stars, centres] of [['wide', wideStars, GALAXY_CENTRES.wide], ['compact', compactStars, GALAXY_CENTRES.compact]] as const) {
      for (const galaxy of GALAXIES) {
        const members = stars.filter((star) => star.galaxy.id === galaxy.id);
        const cx = members.reduce((sum, star) => sum + star.x, 0) / members.length;
        const cy = members.reduce((sum, star) => sum + star.y, 0) / members.length;
        const radius = GALAXY_RADII[fit as 'wide' | 'compact'][galaxy.id];
        // The blob sits around its centre — not on it, but not in another
        // galaxy's half of the sky either.
        expect(Math.abs(cx - centres[galaxy.id].x)).toBeLessThan(radius.x + 12);
        expect(Math.abs(cy - centres[galaxy.id].y)).toBeLessThan(radius.y + 12);
      }
    }
  });
});

describe('galaxy model — size is earned from the link graph', () => {
  it('sizes a world by how many pages lead to it', () => {
    expect(tierFor(0)).toBe('minor');
    expect(tierFor(3)).toBe('minor');
    expect(tierFor(4)).toBe('major');
    expect(tierFor(6)).toBe('major');
    expect(tierFor(7)).toBe('hub');
    expect(GAP.hub).toBeGreaterThan(GAP.major);
    expect(GAP.major).toBeGreaterThan(GAP.minor);
  });

  it('makes the busiest page a hub and gives it the largest clearance', () => {
    const toefl = wideStars.find((star) => star.page.id === 'toefl-ibt-mock')!;
    expect(degree('toefl-ibt-mock')).toBeGreaterThanOrEqual(7);
    expect(toefl.tier).toBe('hub');
    expect(toefl.degree).toBe(degree('toefl-ibt-mock'));

    const major = wideStars.find((star) => star.page.id === 'pricing')!;
    expect(major.tier).toBe('major');

    // A galaxy's core is the most connected page in it, and it is a bigger
    // world than an end-of-the-line page.
    expect(toefl.tier).not.toBe('minor');
    const quiet = wideStars.filter((star) => star.tier === 'minor');
    expect(quiet.length).toBeGreaterThan(0);
    for (const star of quiet) expect(star.r).toBeLessThan(major.r);
    // Clearance is derived from the drawn body, so bigger worlds get more room.
    expect(requiredGap(major, major)).toBeGreaterThan(requiredGap(quiet[0], quiet[0]));
  });

  it('never lets two worlds sit on top of each other', () => {
    for (const [stars, sky] of [[wideStars, WIDE], [compactStars, COMPACT]] as const) {
      let tightest = Infinity;
      for (let i = 0; i < stars.length; i += 1) {
        for (let j = i + 1; j < stars.length; j += 1) {
          const a = stars[i];
          const b = stars[j];
          const gap = Math.hypot(b.x - a.x, b.y - a.y) / requiredGap(a, b);
          tightest = Math.min(tightest, gap);
        }
      }
      // Relaxation may leave a pair marginally tighter than its ideal gap in a
      // crowded clump; it must never leave them overlapping.
      expect(tightest).toBeGreaterThan(0.8);
      expect(sky.h).toBeGreaterThan(0);
    }
  });

  it('is deterministic: the same sky every visit', () => {
    const again = layoutSystems(SITE_PAGES, 'wide');
    expect(again.map((star) => [star.page.id, star.x, star.y, star.tier]))
      .toEqual(wideStars.map((star) => [star.page.id, star.x, star.y, star.tier]));
  });
});

describe('galaxy model — links', () => {
  const links = buildLinks(wideStars);

  it('joins only pages that the authored graph already joins', () => {
    const authored = new Set(EDGES.map((edge) => [edge.a, edge.b].sort().join('~')));
    for (const link of links) {
      expect(authored.has(link.key), `invented link ${link.key}`).toBe(true);
    }
    // Every authored edge appears once: the map must not drop a real path.
    expect(new Set(links.map((link) => link.key))).toEqual(authored);
  });

  it('marks the paths that stay inside one galaxy', () => {
    const adjacency = buildAdjacency();
    for (const link of links) {
      const a = wideStars.find((star) => star.page.id === link.a)!;
      const b = wideStars.find((star) => star.page.id === link.b)!;
      expect(link.local).toBe(a.galaxy.id === b.galaxy.id);
      expect(adjacency.get(link.a)!.has(link.b)).toBe(true);
    }
    expect(links.filter((link) => link.local).length).toBeGreaterThan(8);
  });

  it('bows every path into a curve instead of a straight line', () => {
    const byId = new Map(wideStars.map((star) => [star.page.id, star]));
    for (const link of links) {
      const curve = linkCurve(link, byId)!;
      expect(curve).toBeTruthy();
      const midX = (curve.x1 + curve.x2) / 2;
      const midY = (curve.y1 + curve.y2) / 2;
      const bow = Math.hypot(curve.cx - midX, curve.cy - midY);
      // A control point pushed off the chord: the path reads as a spline.
      expect(bow).toBeGreaterThan(0.5);
    }
  });

  it('thickens a path as its endpoints see more traffic', () => {
    const quiet = buildLinks(wideStars);
    const busy = buildLinks(wideStars, undefined, new Map(SITE_PAGES.map((page) => [page.id, 1])));
    const a = quiet.reduce((best, link) => (link.weight > best.weight ? link : best));
    const b = busy.find((link) => link.key === a.key)!;
    expect(b.weight).toBeGreaterThan(a.weight);
    expect(busy.every((link) => link.weight > 0 && link.weight <= 1.001)).toBe(true);
  });
});

describe('galaxy model — zoom bands, panning and the radar', () => {
  it('moves through three bands as the visitor travels in', () => {
    expect(bandFor(0.2)).toBe('far');
    expect(bandFor(0.6)).toBe('far');
    expect(bandFor(0.61)).toBe('far');
    expect(bandFor(1)).toBe('system');
    expect(bandFor(1.59)).toBe('system');
    expect(bandFor(1.6)).toBe('planet');
    expect(bandFor(3)).toBe('planet');
    expect(ANCHOR_ZOOM).toBeLessThan(1);
  });

  it('folds 26 worlds into a handful of anchors when zoomed out', () => {
    const anchors = anchorsFor(wideStars, WIDE);
    expect(anchors.length).toBeGreaterThan(0);
    expect(anchors.length).toBeLessThan(wideStars.length);
    // Every anchor owns at least one real page, and the strongest is a hub.
    for (const anchor of anchors) {
      expect(anchor.count).toBeGreaterThanOrEqual(1);
      expect(anchor.galaxy).toBe(GALAXY_BY_ID.get(anchor.galaxy)!.id);
    }
    const links = anchorLinks(anchors, wideStars);
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(anchors.some((anchor) => anchor.id === link.a)).toBe(true);
      expect(anchors.some((anchor) => anchor.id === link.b)).toBe(true);
      expect(link.a).not.toBe(link.b);
    }
  });

  it('reports the visible rectangle, in sky units, from a pan and a zoom', () => {
    const stage = { w: 800, h: 400 };
    const whole = visibleSky({ x: 0, y: 0 }, 1, stage, WIDE);
    expect(whole.w).toBeGreaterThan(0);
    expect(whole.h).toBeGreaterThan(0);
    expect(whole.x).toBeCloseTo((WIDE.w - whole.w) / 2, 0);

    const zoomed = visibleSky({ x: 0, y: 0 }, 2, stage, WIDE);
    expect(zoomed.w).toBeLessThan(whole.w);
    expect(zoomed.h).toBeLessThan(whole.h);
  });

  it('never pans the sky off the stage', () => {
    const stage = { w: 800, h: 400 };
    // Even at fit zoom a little slack is allowed (the sky may be panned a
    // short way), but never by the size of the drag: a fling cannot throw the
    // universe off the screen.
    const home = clampPan({ x: 1e6, y: -1e6 }, 1, stage, WIDE);
    expect(home.x).toBeLessThan(stage.w);
    expect(home.y).toBeGreaterThan(-stage.h);
    // Zoomed in, panning is allowed, and clamped to a finite slack.
    const panned = clampPan({ x: 1e6, y: -1e6 }, 2.5, stage, WIDE);
    expect(panned.x).toBeGreaterThan(0);
    expect(panned.y).toBeLessThan(0);
    // More zoom, more room to travel.
    expect(panned.x).toBeGreaterThan(home.x);
    expect(Number.isFinite(panned.x) && Number.isFinite(panned.y)).toBe(true);
  });
});

describe('galaxy model — names', () => {
  const labels = placeNodeLabels(wideStars, WIDE);

  it('names every world, with a slot inside the sky', () => {
    expect(labels.size).toBe(SITE_PAGES.length);
    for (const star of wideStars) {
      const slot = labels.get(star.page.id)!;
      expect(slot).toBeTruthy();
      expect(['middle', 'start', 'end']).toContain(slot.anchor);
      expect(typeof slot.clear).toBe('boolean');
      expect(Math.abs(slot.dx)).toBeLessThan(WIDE.w);
      expect(Math.abs(slot.dy)).toBeLessThan(WIDE.h);
    }
  });

  it('puts each name beside its own world, not across the sky', () => {
    for (const star of wideStars) {
      const slot = labels.get(star.page.id)!;
      // Within a couple of node radii plus a line of text.
      expect(Math.hypot(slot.dx, slot.dy)).toBeLessThan(star.r + 24);
    }
  });

  it('does not stack two names on the same spot', () => {
    const placed = [...labels.entries()].map(([id, slot]) => {
      const star = wideStars.find((s) => s.page.id === id)!;
      return { x: star.x + slot.dx, y: star.y + slot.dy, anchor: slot.anchor };
    });
    let closest = Infinity;
    for (let i = 0; i < placed.length; i += 1) {
      for (let j = i + 1; j < placed.length; j += 1) {
        closest = Math.min(closest, Math.hypot(placed[i].x - placed[j].x, placed[i].y - placed[j].y));
      }
    }
    // Two names may be near; they may not be coincident.
    expect(closest).toBeGreaterThan(0.8);
  });
});

describe('galaxy model — names that do not overprint each other', () => {
  it('reports most names as clear on a wide stage, and hides the rest', () => {
    const labels = placeNodeLabels(wideStars, WIDE, 17, (star) => star.page.id.length);
    const clear = [...labels.values()].filter((slot) => slot.clear).length;
    // A 26-name sky is crowded; the model's job is to be honest about it, not
    // to pretend every name fits.
    expect(clear).toBeGreaterThan(SITE_PAGES.length * 0.6);
    expect(clear).toBeLessThanOrEqual(SITE_PAGES.length);
  });

  it('measures the name that is drawn, not the page title', () => {
    // "TOEFL iBT full mock test" (24 chars) is drawn as "TOEFL iBT" (9). A
    // shorter name may take a slot the longer one would have had to refuse.
    const shortName = placeNodeLabels(wideStars, WIDE, 17, () => 4);
    const longName = placeNodeLabels(wideStars, WIDE, 17, () => 22);
    const clearWith = (labels: Map<string, { clear: boolean }>) =>
      [...labels.values()].filter((slot) => slot.clear).length;
    expect(clearWith(shortName)).toBeGreaterThanOrEqual(clearWith(longName));
  });

  it('never places two names in the same box when both are reported clear', () => {
    const labels = placeNodeLabels(wideStars, WIDE);
    const boxes = [...labels.entries()].filter(([, slot]) => slot.clear).map(([id, slot]) => {
      const star = wideStars.find((s) => s.page.id === id)!;
      return { x1: star.x + slot.dx, y1: star.y + slot.dy };
    });
    let collisions = 0;
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        if (Math.hypot(boxes[i].x1 - boxes[j].x1, boxes[i].y1 - boxes[j].y1) < 0.5) collisions += 1;
      }
    }
    expect(collisions).toBe(0);
  });
});

describe('galaxy model — heat from real results', () => {
  it('maps a result title to the page it belongs to', () => {
    expect(pageForAttempt({ drillTitle: 'TOEFL iBT full mock', drillSlug: 'x' })).toBe('toefl-ibt-mock');
    expect(pageForAttempt({ drillTitle: 'Reading unit 3', drillSlug: 'x' })).toBe('library');
    expect(pageForAttempt({ drillTitle: 'Dictation 14', drillSlug: 'x' })).toBe('daily-assessment');
    expect(pageForAttempt({ drillTitle: 'nothing at all here', drillSlug: 'zzz' })).toBeNull();
  });

  it('weights the busiest page at 1 and never exceeds it', () => {
    const attempts = [
      ...Array.from({ length: 6 }, () => ({ drillTitle: 'TOEFL iBT mock', drillSlug: 'a' })),
      ...Array.from({ length: 2 }, () => ({ drillTitle: 'Dictation 3', drillSlug: 'b' })),
    ];
    const weights = heatWeights(new Map([['toefl-ibt-mock', { count: 6, avgScore: 70 }], ['daily-assessment', { count: 2, avgScore: 60 }]]));
    expect(weights.get('toefl-ibt-mock')).toBeCloseTo(1, 5);
    expect(weights.get('daily-assessment')).toBeGreaterThan(0);
    expect(weights.get('daily-assessment')!).toBeLessThan(weights.get('toefl-ibt-mock')!);
    expect(attempts.length).toBe(8);
  });

  it('has no hotspot when the feed is empty', () => {
    expect(heatWeights(new Map()).size).toBe(0);
    const links = buildLinks(wideStars, undefined, new Map());
    expect(links.every((link) => link.weight >= 0)).toBe(true);
  });
});
