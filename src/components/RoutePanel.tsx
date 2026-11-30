/*
 * The route panel: the glass the sphere shows *after* you have entered it.
 *
 * On the front door (`#home`) there are no panels — the sphere is the whole
 * interface, and it alone decides what the page displays. When the sphere
 * announces a selection, this shows that page in the same frame, with the way
 * back to the sphere in the page bar and the neighbouring pages at the bottom.
 */
import type { ReactNode } from 'react';
import { MoreInGroup, PageBar } from './SectionDirectory';
import { DIRECTORY_HASH } from '../lib/sitePages';
import { isFrontDoorRoute } from '../lib/sphereStage';
import type { SitePage } from '../lib/sitePages';

export interface RoutePanelProps {
  /** The open page's id, or `home` on the front door. */
  route: string;
  /** The open page, when the route resolves to one. */
  page?: SitePage;
  /** Leave the page and return to the sphere. */
  onLeave: () => void;
  children: ReactNode;
}

export function RoutePanel({ route, page, onLeave, children }: RoutePanelProps) {
  if (isFrontDoorRoute(route)) return null;
  return (
    <div
      className={`cmc-world-panel cmc-world-panel--${route === 'hub' ? 'home' : 'page'}`}
      data-route-panel={route}
    >
      {page && <PageBar page={page} />}
      {/* The page bar's back link points at the sphere anchor, which is now a
          state change rather than a scroll — so it is handled here as well. */}
      <a
        className="cmc-route-sphere-link"
        href={`#${DIRECTORY_HASH}`}
        onClick={(event) => { event.preventDefault(); onLeave(); }}
      >
        <span aria-hidden="true">←</span> Back to the sphere
      </a>
      <div className="cmc-page-body">{children}</div>
      {page && <MoreInGroup page={page} />}
    </div>
  );
}
