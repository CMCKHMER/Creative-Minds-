import { useCallback, useEffect, useRef, useState } from 'react';

import { PORTAL_FLIGHT_MS, type PortalOrigin } from '../lib/portalFlight';

export interface GalaxyFlight {
  title: string;
  route: string;
  started: number;
  origin?: PortalOrigin;
}

/** One short, non-flashing jump. The actual route changes at the end, not on
 * a keyframe event (which needn't fire in a background tab). */
export function useGalaxyTransit() {
  const [flight, setFlight] = useState<GalaxyFlight | null>(null);
  const timer = useRef<number | null>(null);
  const cancelFlight = useCallback(() => {
    if (timer.current === null) return;
    window.clearTimeout(timer.current);
    timer.current = null;
    setFlight(null);
  }, []);
  const startFlight = useCallback((destination: Omit<GalaxyFlight, 'started'>, arrive: () => void) => {
    if (timer.current !== null) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce.matches || document.hidden) { arrive(); return; }
    const origin = window.location.href;
    setFlight({ ...destination, started: performance.now() });
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setFlight(null);
      if (window.location.href === origin) arrive();
    }, PORTAL_FLIGHT_MS);
  }, []);
  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') cancelFlight(); };
    window.addEventListener('keydown', onEscape);
    window.addEventListener('hashchange', cancelFlight);
    window.addEventListener('pagehide', cancelFlight);
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = null;
      window.removeEventListener('keydown', onEscape);
      window.removeEventListener('hashchange', cancelFlight);
      window.removeEventListener('pagehide', cancelFlight);
    };
  }, [cancelFlight]);
  return { flight, startFlight, cancelFlight };
}
