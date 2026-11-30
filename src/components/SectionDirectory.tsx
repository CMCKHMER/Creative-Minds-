/*
 * The home-page section sphere and the frame of a section page.
 * The sphere is the sole home-page directory; its routes map to the canonical
 * page ids in src/lib/sitePages.ts.
 *
 * The front door (`#home`) is the sphere and nothing else: no panels are on
 * screen until the visitor enters the sphere and chooses a section. When it
 * does, the sphere says so (see lib/sphereStage) and this component shows the
 * chosen route in the glass beside it — so the sphere, not a stack of panels
 * behind it, controls what the page displays.
 */
import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import {
  DIRECTORY_HASH, PAGE_GROUPS, SITE_PAGES, neighbours, pagesInGroup,
  type SitePage,
} from '../lib/sitePages';
import { readHoloCommand } from '../lib/sphereStage';
import { PAGE_ICONS } from './pageIcons';

function setDirectoryCardTilt(event: ReactPointerEvent<HTMLAnchorElement>, reset = false) {
  const card = event.currentTarget;
  if (reset || event.pointerType !== 'mouse') {
    card.style.setProperty('--card-tilt-x', '0deg');
    card.style.setProperty('--card-tilt-y', '0deg');
    return;
  }
  const bounds = card.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
  const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
  card.style.setProperty('--card-tilt-x', `${((0.5 - y) * 6).toFixed(2)}deg`);
  card.style.setProperty('--card-tilt-y', `${((x - 0.5) * 6).toFixed(2)}deg`);
}

/** One card = one page, used for neighbouring-page links on section pages. */
function PageCard({ page }: { page: SitePage }) {
  const Icon = PAGE_ICONS[page.icon];
  return (
    <a
      href={`#${page.id}`}
      className="cmc-page-card group"
      data-page={page.id}
      onPointerMove={(event) => setDirectoryCardTilt(event)}
      onPointerLeave={(event) => setDirectoryCardTilt(event, true)}
    >
      <span className="cmc-page-card-top">
        <span className="cmc-page-card-icon" aria-hidden="true"><Icon className="h-4 w-4" /></span>
        <span className="cmc-page-card-title">
          {page.title}{page.badge && <span className="cmc-page-card-badge">{page.badge}</span>}
        </span>
      </span>
      <span className="cmc-page-card-blurb">{page.blurb}</span>
      <ArrowUpRight className="cmc-page-card-arrow h-3.5 w-3.5" aria-hidden="true" />
    </a>
  );
}

export interface SectionDirectoryProps {
  /** Draw the sphere as the full-page environment rather than a framed card. */
  immersive?: boolean;
  /**
   * The route the page is showing. The sphere's own "explore" map only stands
   * in on the front door; once a route is open it steps aside for that page.
   */
  route?: string;
  /** Called when the sphere selects a section, or asks to return to it. */
  onSelectRoute?: (route: string | null) => void;
  /** The open route's panel. Rendered instead of the explore map. */
  children?: ReactNode;
}

export function SectionDirectory({
  immersive = false, route = 'home', onSelectRoute, children,
}: SectionDirectoryProps) {
  const sphereFrame = useRef<HTMLIFrameElement>(null);
  const selected = route !== 'home';
  /* The message listener is registered once; this keeps the latest callback
     reachable without re-subscribing on every render. */
  const onSelectRef = useRef(onSelectRoute);
  useEffect(() => { onSelectRef.current = onSelectRoute; }, [onSelectRoute]);

  /* Tell the sphere which side of the door we are on. On the front door it
     shows its own chrome (brand, search, legend, focus card) and opens a route
     from its "Open section" button; once a route is open the page supplies the
     chrome and the sphere becomes the living background. */
  useEffect(() => {
    if (!immersive) return;
    const frame = sphereFrame.current?.contentWindow;
    if (!frame) return;
    frame.postMessage(
      { type: 'cmc-holo-mode', mode: selected ? 'page' : 'stage' },
      window.location.origin,
    );
  }, [immersive, selected]);

  /* The sphere boots after the first render, so repeat the mode when it says
     it is ready. */
  useEffect(() => {
    const onReady = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin || event.source !== sphereFrame.current?.contentWindow) return;
      const data = event.data as { type?: unknown } | null;
      if (data?.type !== 'cmc-holo-ready') return;
      sphereFrame.current?.contentWindow?.postMessage(
        { type: 'cmc-holo-mode', mode: selected ? 'page' : 'stage' },
        window.location.origin,
      );
    };
    window.addEventListener('message', onReady);
    return () => window.removeEventListener('message', onReady);
  }, [selected]);

  useEffect(() => {
    const isRoute = (id: string) => SITE_PAGES.some((page) => page.id === id);
    const handleSphereCommand = (event: MessageEvent<unknown>) => {
      // Only our own sphere, and only from our own origin.
      if (event.origin !== window.location.origin || event.source !== sphereFrame.current?.contentWindow) return;
      const command = readHoloCommand(event.data, isRoute);
      if (!command) return;
      onSelectRef.current?.(command.type === 'select' ? command.route : null);
    };
    window.addEventListener('message', handleSphereCommand);
    return () => window.removeEventListener('message', handleSphereCommand);
  }, []);

  return (
    <section
      id={DIRECTORY_HASH}
      className={immersive ? 'cmc-sphere-environment' : 'cmc-directory cmc-directory--sphere'}
      data-selected={selected ? 'true' : 'false'}
      aria-label="Explore Creative Minds Network sections"
    >
      <div className={immersive ? 'cmc-sphere-environment__frame' : 'cmc-sphere-frame-wrap'}>
        <iframe
          ref={sphereFrame}
          className={`cmc-sphere-frame${immersive ? ' cmc-sphere-frame--immersive' : ''}`}
          src={`${import.meta.env.BASE_URL}hologram-navigation.html${immersive ? '?embedded=1' : ''}`}
          title="Holographic sphere navigation for Creative Minds Network"
          loading={immersive ? 'eager' : 'lazy'}
          allow="fullscreen"
        />
      </div>
      {/* No site panels on the front door. The sphere's own focus card is the
          selector; the host only supplies the glass once a route is open. */}
      {selected && <div className={immersive ? 'cmc-sphere-stage' : undefined}>{children}</div>}
      <p className="sr-only">Drag the sphere to rotate, use the zoom buttons, and choose a sphere node to open that area of the site inside the environment.</p>
    </section>
  );
}

/** The strip at the top of a section page: back to the cards, where you are,
 *  and the page before / after. */
export function PageBar({ page }: { page: SitePage }) {
  const group = PAGE_GROUPS.find((g) => g.id === page.group);
  const around = neighbours(page.id);
  return (
    <nav className="cmc-page-bar" aria-label="This page">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-5 sm:px-8 lg:px-12">
        <a href={`#${DIRECTORY_HASH}`} className="cmc-page-bar-back">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> All pages
        </a>
        <p className="cmc-page-bar-crumb">
          {group && <span>{group.title}</span>}
          <span aria-hidden="true">/</span>
          <strong aria-current="page">{page.title}</strong>
        </p>
        {around && (
          <span className="cmc-page-bar-steps">
            <a href={`#${around.previous.id}`} title={`Previous: ${around.previous.title}`} aria-label={`Previous page: ${around.previous.title}`}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <a href={`#${around.next.id}`} title={`Next: ${around.next.title}`} aria-label={`Next page: ${around.next.title}`}>
              <span className="hidden sm:inline">{around.next.title}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </span>
        )}
      </div>
    </nav>
  );
}

/** The other pages of the same group, at the foot of a section page. */
export function MoreInGroup({ page }: { page: SitePage }) {
  const group = PAGE_GROUPS.find((g) => g.id === page.group);
  const others = pagesInGroup(page.group).filter((other) => other.id !== page.id);
  if (!group || others.length === 0) return null;
  return (
    <aside className="cmc-page-more" aria-label={`More in ${group.title}`}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="cmc-directory-group-head">
          <h3>More in {group.title}</h3>
          <span className="cmc-directory-rule" aria-hidden="true" />
          <a href={`#${DIRECTORY_HASH}`} className="cmc-page-more-all">All pages <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></a>
        </div>
        <div className="cmc-directory-grid">
          {others.map((other) => <PageCard key={other.id} page={other} />)}
        </div>
      </div>
    </aside>
  );
}
