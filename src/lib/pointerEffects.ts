// Whether the pointer/parallax layers should run at all (docs/button-motion.md).
//
// One rule for the whole site, so a new surface does not invent its own:
//
//   · no fine pointer  → a phone or tablet, where the page owns the scroll and
//     a hover-following effect has nothing to follow;
//   · reduced motion   → the visitor asked for stillness; honour it;
//   · no window        → the server or a first paint, where matchMedia cannot
//     be read and the output must stay deterministic.
//
// Mirrors HeroSceneV2.sceneSupported() and useMagneticTilt.tiltSupported();
// this module exists so tests can import the rule without pulling in a
// component (and so React Fast Refresh keeps working on those components).
export function pointerEffectsSupported(
  win: Window | undefined = typeof window === 'undefined' ? undefined : window,
): boolean {
  if (!win || typeof win.matchMedia !== 'function') return false;
  if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  return win.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

/**
 * Whether the knowledge galaxy map should own the home directory.
 *
 * Deliberately looser than pointerEffectsSupported(): a phone is this site's
 * main audience (mobile-first, Cambodian classrooms), so the map renders on
 * touch too. Touch is handled rather than refused — see the pinch/pan rules in
 * galaxy.css and onPointerDown in KnowledgeGalaxy:
 *
 *   · touch-action: pan-y  → a vertical swipe still scrolls the page, a
 *     horizontal drag pans the sky, a two-finger gesture zooms the map and
 *     does not zoom the page;
 *   · the whole sky already fits at 100%, so nothing requires panning to be
 *     reachable — panning only matters after a deliberate zoom.
 *
 * Only reduced motion opts out, because every affordance here is motion.
 */
export function mapSupported(
  win: Window | undefined = typeof window === 'undefined' ? undefined : window,
): boolean {
  if (!win || typeof win.matchMedia !== 'function') return false;
  return !win.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
