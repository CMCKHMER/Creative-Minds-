/*
 * Entertainment-stage notes for the sphere-driven front door (see
 * SectionDirectory.tsx + hologram-navigation.html).
 *
 * THE CONTRACT
 *   · `#home` is the front door: the sphere is the interface and nothing else
 *     is on screen. No marketing panels sit behind it waiting to be found.
 *   · The sphere is the only surface that selects what the page shows. Its
 *     `cmc-holo-select` message sets the route (a real URL) and `cmc-holo-clear`
 *     returns to the front door.
 *   · Once a route is chosen the sphere steps back into the frame of the page,
 *     dimmed but still alive, and the page renders on the glass in front of it.
 */

export interface HoloMessage {
  type?: unknown;
  route?: unknown;
}

/** What the sphere can say to the page. Anything else is ignored. */
export type HoloCommand =
  | { type: 'select'; route: string }
  | { type: 'clear' };

/**
 * Read a message from the sphere. The caller must already have checked the
 * origin and the source window; this only decides whether the *content* is a
 * command the page understands.
 */
export function readHoloCommand(data: unknown, isRoute: (route: string) => boolean): HoloCommand | null {
  if (!data || typeof data !== 'object') return null;
  const message = data as HoloMessage;
  if (message.type === 'cmc-holo-clear') return { type: 'clear' };
  if (message.type === 'cmc-holo-navigate' || message.type === 'cmc-holo-select') {
    if (typeof message.route !== 'string') return null;
    // A route the site does not have is not a selection — ignore it rather
    // than pushing a dead hash the router would then have to reject.
    if (!isRoute(message.route)) return null;
    return { type: 'select', route: message.route };
  }
  return null;
}

/** The front door is the hash-less page, `#top` and `#home`. Mirrors the
 *  router's own notion of home (lib/sitePages) without importing the arrays. */
export function isFrontDoorRoute(route: string | undefined | null): boolean {
  return route === undefined || route === null || route === 'home';
}
