import { useEffect } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';

/**
 * `#teacher-command-center` is a real page now, not an in-app world.
 *
 * The sphere sends visitors here (`cmc-holo-navigate` → this route) and old
 * bookmarks still land on the hash, so the route stays resolvable and hands
 * off instead of rendering a deck inside the hologram. The hand-off renders a
 * plain, crawlable card first and navigates a beat later, which keeps the
 * route working with JavaScript throttled and gives instant feedback instead
 * of a blank frame. A manual link is always on screen in case navigation is
 * blocked (back/forward cache, reduced-data mode, a paused timer).
 */
export function TeacherCommandCenterHandoff({ pageHref }: { pageHref: string }) {
  useEffect(() => {
    if (!pageHref) return;
    const timer = window.setTimeout(() => {
      window.location.assign(pageHref);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [pageHref]);

  return (
    <main className="cmc-page cmc-world-content cmc-world-content--page flex-1">
      <div className="cmc-world-panel cmc-world-panel--page">
        <div className="cmc-tcc-handoff" role="status" aria-live="polite">
          <p className="cmc-tcc-handoff__kicker">TEACHER COMMAND CENTER</p>
          <h1>Opening the command deck…</h1>
          <p className="cmc-tcc-handoff__copy">
            The command center is its own page now, so the sphere stays free and the deck can use the whole
            screen.
          </p>
          <div className="cmc-tcc-handoff__actions">
            <a className="cmc-btn-primary" href={pageHref}>
              Open Teacher Command Center <ExternalLink aria-hidden="true" />
            </a>
            <a className="cmc-btn-ghost" href="#sections">
              <ArrowLeft aria-hidden="true" /> Back to CMC Network Hub
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
