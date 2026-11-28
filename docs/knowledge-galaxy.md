# The knowledge galaxy

Owner request (Nov 2026): *"Create an interactive knowledge galaxy where
resources are connected visually as a learning ecosystem. Users should be able
to drag, zoom, click, and discover new content paths. Replace the card plain
look."*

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
