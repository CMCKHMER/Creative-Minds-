# The knowledge galaxy

Owner request, pass one (Nov 2026): *"Create an interactive knowledge galaxy
where resources are connected visually as a learning ecosystem. Users should be
able to drag, zoom, click, and discover new content paths. Replace the card
plain look."*

Owner request, pass two (Nov 2026): *"Redesign the star map into an advanced
futuristic knowledge galaxy interface … a living neural constellation where
every node feels like a discovered world, learning pathway, or intelligence
hub."* That pass added the six galaxies, the tiered planet/orbit/satellite
nodes, the volumetric fog, the photon flow, the zoom bands, the radar, and the
dossier. This document describes the result.

The home directory — the grid of page cards under the hero — is now a map.
Pages are stars; the lines between them are the one-hop paths a learner can
actually take; clicking a star opens what is one step away and offers to plot a
route across the site.

Files:

| Path | What it is |
| --- | --- |
| `src/lib/galaxy.ts` | The graph and the geometry, pure and testable: authored edges, deterministic layout, label placement, BFS hop counts, route suggestion, search. |
| `src/components/KnowledgeGalaxy.tsx` | The map: SVG stars and paths, pan/pinch/wheel zoom, keyboard navigation, the paths panel, the route trail. |
| `src/galaxy.css` | The sky, the stars, the panel — both themes. |
| `src/components/pageIcons.ts` | The page icon set, shared with the card grid (one map means one icon per page, always). |
| `src/hooks/useMapOwnership.ts` | Marks `.cmc-directory` as map-owned so the CSS can retire the fallback grid. |
| `src/lib/pointerEffects.ts` | `mapSupported()` (reduced-motion only) and `pointerEffectsSupported()` (hover parallax). |
| `src/tests/galaxy.test.ts` | 42 tests: edge honesty, hop depth, layout, labels, routes, search. |
| `src/tests/knowledgeGalaxy.test.tsx` | 16 component tests (jsdom): the gate, selection, keyboard, routes, search wiring, fallback. |

---

## Why a graph, not a prettier grid

A learner does not read the site as five categories of boxes; they follow a
thread — *"I am doing TOEFL, what helps with that?"* The edges here are
authored for that: `toefl-ibt-mock → teacher-tools → games` is a route a
teacher walks, and the map can say so before they click anything.

Two consequences that shaped the code:

1. **The graph is authored, not inferred.** Tag matching would draw plausible
   but meaningless lines ("pricing" and "faq" both say *free*). Each edge in
   `EDGES` is a promise the site can keep, and `galaxy.test.ts` checks every
   endpoint exists and every page is reachable in four hops or fewer.
2. **The panel matters more than the picture.** Clicking a star does not
   navigate; it names the one-hop neighbours and offers a route. Navigation
   stays a deliberate second click ("Open this page"), which is also the link
   that works in a new tab.

## Two skies, because a phone is not a desktop

The map pane is ~900×450 on a desktop and ~350×330 on a phone. One layout
cannot serve both: drawn 2:1 in a square pane the sky letterboxes into a band
of empty glass; drawn square in a wide pane it leaves the middle third blank.
So `SKIES` holds two authored compositions — same pages, same edges,
different constellation placement — and the component measures the stage with a
`ResizeObserver` and picks one. Ink sizes follow the same idea (`INK`): the
compact sky's units are ~2.5× larger, so labels stay ~11 screen px either way.

## Labels are the hard part

26 names of 6–14 units in a 200×100 sky will overprint if they are simply
centred above each dot. Three passes fix that, all in `galaxy.ts`:

1. **Relaxation** pushes any two stars closer than `MIN_STAR_GAP` apart, with
   the box clamp inside the loop (clamping only at the end hands the overlap
   straight back).
2. **`placeLabels`** offers each star four slots — above, below, left, right —
   and picks the cheapest: never cover a star, never cover a name already
   placed, never leave the stage. Above costs least, so it wins when free.
3. **`MAP_LABEL`** gives each page a map name ("Records", not "Daily
   assessment…"). A truncated title is noise; the full title lives in the panel
   and the accessible name.

On a narrow pane, only `ANCHOR_LABELS` (one landmark per constellation) shows at
rest; every other name arrives on hover, focus, search or selection.

## Interaction

| Gesture | Result |
| --- | --- |
| Drag the sky | Pan (one pointer; clamped to ±30% of the sky) |
| Wheel | Zoom, clamped 0.6×–2.6×, coalesced to one rAF |
| Two fingers | Pinch-zoom the map, not the page |
| Click / tap a star | Open the paths panel (`aria-pressed`) |
| Enter / Space on a star | Same, by keyboard |
| Arrow keys on a star | Move focus to the nearest star that way |
| `+` `−` `0` on the stage | Zoom in, out, recentre |
| Escape | Close the panel and the route |
| Discover a route | Plot a real shortest path of 2–3 hops, rotating on repeat presses |

`touch-action: pan-y pinch-zoom` is load-bearing: a vertical swipe still scrolls
the page (a phone is the main audience), a horizontal drag pans the sky, and
two fingers reach the map instead of zooming the browser. The map fits at 100%,
so panning is never needed to reach a page.

## Performance

- Pan and zoom write **one transform** on a single `<g>`; no per-star work, no
  re-render of the 37 paths on pointer move.
- Pointer parallax is two CSS custom properties written once per frame; the
  dust layers consume them through `transform`.
- No `blend-mode`, no `backdrop-filter`, no animated `filter` — the rules set by
  the hero scene work (`docs/button-motion.md`).
- Measured under software rasterisation in headless Chromium: **median 16.7 ms,
  p95 16.8 ms** per frame while dragging (60 fps).
- Reduced motion: the map does not mount at all; the card grid is the page.

## Why SVG and not canvas

27 stars is small, and SVG gives every star a real, focusable element for free
(`role="button"`, `tabIndex`, accessible name, hover). A canvas would need a hit
test and an invisible accessible twin. Paths are `<path>` elements with a
deterministic quadratic bend, so two edges between the same constellations never
lie on top of each other.

## The cascade rule this file must respect

The plain cards did not disappear — they are the fallback surface and the "More
in this group" strip. `iridescent.css` must keep winning `background` on
`.cmc-page-card(:hover)`; `iridescentDesign.test.ts` asserts it. So `galaxy.css`
never writes the `background` shorthand and never targets `.cmc-page-card`, and
it is imported after `iridescent.css` but **before** `gold.css`, which stays
last.

## Fallbacks

| Situation | What renders |
| --- | --- |
| No JavaScript / before hydration | The plain card grid (CSS hides the map until it claims the directory) |
| `prefers-reduced-motion: reduce` | The card grid; no map, no route trail |
| Narrow pane | The map, with the compact sky and landmark-only labels |
| Search | Shared box: stars dim, the grid filters, both from one `matchIds()` |

## Tests that pin the promises

- `galaxy.test.ts` — every edge real, no duplicates, connected, ≤4 hops from the
  front door, deterministic layout, stars far enough apart for their labels,
  labels inside the stage and mostly non-overlapping, real walkable routes,
  search semantics, both skies.
- `knowledgeGalaxy.test.tsx` — mounts on desktop and touch, not under reduced
  motion, claims and releases the directory, opens the panel with exactly the
  authored neighbours, walks to a neighbour, keyboard selection and arrow
  navigation, close on second click and Escape, routes render every step, the
  live region announces, search dims, and the grid survives as the fallback.

---

# Pass two: the universe

The first map was a constellation in two dimensions. This one has depth, and
almost every decision below exists to create the *feeling* of a universe
without paying for it in frame time.

## Files

| Path | What it is |
| --- | --- |
| `src/lib/knowledgeGalaxy.ts` | The spatial model: six galaxies, tiered layout with relaxation, curved links, far-zoom anchors, heat weights, zoom bands, pan clamping, label placement. Pure — 26 tests run without a DOM. |
| `src/lib/galaxySignals.ts` | Live heat from the public results feed (`fetchBiweeklyAttempts`). Cached five minutes, never throws, and **an empty feed means an empty heat map** — no invented hotspots. |
| `src/hooks/useGalaxyEngine.ts` | One rAF loop for both canvases: the parallax starfield behind, the energy photons on the links in front. Stops off-screen and in hidden tabs; draws one still frame under reduced motion. |
| `src/components/GalaxyNode.tsx` | One world, memoised: body, orbit, satellite, ping, heat corona, visited dot, name, hover card. |
| `src/components/KnowledgeGalaxy.tsx` | The map: four paint layers, pan/pinch/wheel-with-anchor, axis-locked drag, keyboard navigation, the HUD, the dossier, the route trail. |
| `src/galaxy.css` | The sky, the fog, the glow, the glass, both themes. |
| `src/tests/knowledgeGalaxyModel.test.ts` | 26 tests: galaxies, tiers, non-overlap, links, bands, panning, names, heat. |
| `src/tests/galaxySignals.test.ts` | 12 tests: the feed mapping, the cache, the empty path, photon geometry. |
| `src/tests/knowledgeGalaxy.test.tsx` | 18 component tests (jsdom): the gate, the dossier, keyboard, routes, zoom, search, fallback. |

## Four paint layers

```
canvas   depth starfield + parallax dust        (z 0)
SVG      fog, boundaries, spline links, anchors (z 1)
canvas   photons travelling the links           (z 2)
div      vignette                               (z 3)
HUD      radar + band chip                      (z 4)
HTML     the 26 worlds (real buttons)           (z 5)
```

Why the worlds are HTML and not SVG or canvas: a real `<button>` gives focus,
Enter/Space, an accessible name and a finger-sized hit area for free, and its
size can be a CSS value that scales with the zoom (`--scale`, `--label-scale`)
instead of being re-laid-out every frame. Canvas would need a hit test and an
invisible accessible twin. The dust and the photons have no semantics, so they
are cheaper as pixels.

Panning and zooming write **one** CSS transform to the node layer and one to
the SVG world group. No React render per frame, and every node is memoised, so
a pan does not touch 26 components.

## Size is earned, not decorative

`tierFor(degree)` maps a page's degree in the real authored graph to a body
size and a minimum clearance: seven connections is a hub planet with an orbit
and a satellite, four is a major world, fewer is a small dot that gains its
icon as you zoom in. `layoutSystems` places each galaxy with a sunflower
spiral, then relaxes overlaps with a radius-derived gap, so the big worlds get
bigger berths. The test suite asserts the tightest pair never overlaps in
either composition.

## Three zoom bands

| Band | Zoom | What is on screen |
| --- | --- | --- |
| `far` | < 0.62 | The worlds fade out; nine anchor lights and 16 anchor links stand in for them. The HUD says *Universe*. |
| `system` | 0.62 – 1.6 | Every world as a node, names for the landmarks. |
| `planet` | ≥ 1.6 | Orbits, satellites, every name that fits, and the AI galaxy (hidden below 1.5× as the "hidden cluster" the brief asked for). |

Zoom is anchored: a wheel zooms about the cursor, two fingers zoom about their
midpoint *and* pan as the midpoint travels. A one-finger gesture is
axis-locked after 6 px — mostly-horizontal pans the map, mostly-vertical
scrolls the page (`touch-action: pan-y`), so a thumb scrolling the page never
drags the universe sideways.

## Fog with no blur

Blur filters and blend modes are banned on anything that moves
(docs/button-motion.md); a filter on a zooming layer re-rasterises every frame.
The nebula is therefore four concentric ellipses per galaxy — halo, body, a
rotated dust lane, and a bright core — each filled with a radial-gradient paint
server generated once per hue in `<defs>`. On a compact stage the last two are
dropped. Light mode fades the clouds to a hint, because a dark nebula on paper
reads as a smudge.

Bloom on the links is the same trick: each spline is drawn twice, once three
times as wide at a tenth of the brightness, once at the line. Strokes use
`vector-effect: non-scaling-stroke`, so **all stroke widths in galaxy.css are
screen pixels** — a 0.2 is a fifth of a pixel, not a hairline in sky units.

## What is measured and what is claimed

| Element | Source |
| --- | --- |
| Node size, tier, orbit, satellite | Degree in the authored `EDGES` graph. |
| Link curvature, width, highways | Authored edges; the width rises with observed traffic. |
| Heat corona, "N results on the public board", hottest world | `fetchBiweeklyAttempts()` only. Empty feed ⇒ no corona, and the panel says so. |
| "Visited", XP bar, milestone beacons | The learner's own local record (`lib/progress.ts`). |
| Suggested route | A real BFS path (`suggestRoute`), drawn in gold on the map and numbered in the dossier. |

No invented engagement numbers, no synthetic learner position, no fake activity
pulses: where the brief asked for "real-time activity", the truthful version is
heat from the one public feed, and the map is calm when there is nothing to say.

## Names are a layout problem

Two family of names compete for the sky: 26 world names and 6 constellation
names. Both are placed greedily and deterministically.

* World names get six candidate slots (above, below, left, right, two
  diagonals), scored against the worlds, the sky's edge and — most heavily —
  names already placed. A name that still cannot be freed is returned with
  `clear: false`; the component leaves it off until the visitor looks at that
  world, so a crowded corner stays quiet instead of overprinting.
* Constellation names are placed after the world names and score against them
  too, with nine candidates. If none is free the name is dropped rather than
  printed over a world's name.

On the compact fit neither constellation name is drawn: a 350 px stage has no
room, and the HUD's "6 galaxies" chip and the dossier's galaxy line do that job.

## Budget

* one rAF loop for the whole map, stopped by IntersectionObserver and
  `visibilitychange`;
* reduced motion: no loop, one still frame, no CSS animations, no transitions;
* CSS animates transform/opacity only (orbit, ping, hover lift);
* no blur, no `mix-blend-mode`, no `backdrop-filter` in the sky;
* the light theme is a pale sky with the same geometry, not a dark panel on a
  white page, and it was checked by screenshot, not by assumption.
