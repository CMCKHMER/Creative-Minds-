import { useLayoutEffect, type RefObject } from 'react';

/** Publish the actual visible bottom of the sticky header in viewport pixels.
 * Home's floating HUD shares the viewport, not the document flow. */
export function useHomeHeaderClearance(headerRef: RefObject<HTMLElement | null>, bannerVisible: boolean) {
  useLayoutEffect(() => {
    const header = headerRef.current;
    const app = header?.closest<HTMLElement>('.cmc-app');
    if (!header || !app) return;
    const update = () => {
      const bottom = Math.max(0, Math.ceil(header.getBoundingClientRect().bottom));
      app.style.setProperty('--cmc-home-header-bottom', `${bottom}px`);
    };
    update();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(header);
    const banner = app.querySelector('.cmc-topbar');
    if (banner) observer?.observe(banner);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update);
      app.style.removeProperty('--cmc-home-header-bottom');
    };
  }, [headerRef, bannerVisible]);
}
