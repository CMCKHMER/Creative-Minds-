// Tells the directory that the galaxy map is on screen, so its CSS can retire
// the fallback card grid. Kept out of the component so React Fast Refresh
// stays happy and the rule is testable on its own.
//
// The attribute goes on the live <section class="cmc-directory">, and comes off
// on unmount: without the map, the grid is the only way to reach a page.
import { useEffect } from 'react';

export const MAP_ATTRIBUTE = 'data-map';

export function markDirectoryMapOwned(): () => void {
  if (typeof document === 'undefined') return () => {};
  const sections = Array.from(document.querySelectorAll('.cmc-directory'));
  for (const section of sections) section.setAttribute(MAP_ATTRIBUTE, 'live');
  return () => {
    for (const section of sections) {
      if (section.getAttribute(MAP_ATTRIBUTE) === 'live') section.removeAttribute(MAP_ATTRIBUTE);
    }
  };
}

export function useMapOwnership(enabled: boolean) {
  useEffect(() => (enabled ? markDirectoryMapOwned() : undefined), [enabled]);
}
