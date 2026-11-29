/*
 * The home-page section sphere and the frame of a section page.
 *
 * The sphere is the visual directory. Its category nodes and orbiting module
 * links map to the route ids in src/lib/sitePages.ts; page bodies remain
 * separate async chunks.
 *
 *   <SectionDirectory />  — the 3D holographic navigation sphere
 *   <PageBar />           — the strip at the top of a section page (back, name,
 *                           previous / next)
 *   <MoreInGroup />       — neighbouring pages, at the foot of a section page
 */
import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import {
  BookOpen, Megaphone, Newspaper, GraduationCap, Timer, ClipboardCheck, CalendarDays, NotebookPen,
  Backpack, Languages, Library, Gamepad2, Brain, Dices, PenTool, Activity, Wand2,
  LayoutGrid, Package, ListChecks, Lightbulb, Calculator, Tag, CircleHelp, UserPlus,
  ArrowLeft, ArrowRight, ArrowUpRight,
} from 'lucide-react';
import {
  DIRECTORY_HASH, PAGE_GROUPS, SITE_PAGES, neighbours, pagesInGroup,
  type PageIcon, type SitePage,
} from '../lib/sitePages';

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

const ICONS: Record<PageIcon, typeof Megaphone> = {
  megaphone: Megaphone,
  newspaper: Newspaper,
  graduation: GraduationCap,
  timer: Timer,
  clipboard: ClipboardCheck,
  calendar: CalendarDays,
  notebook: NotebookPen,
  kids: Backpack,
  languages: Languages,
  library: Library,
  book: BookOpen,
  gamepad: Gamepad2,
  brain: Brain,
  dice: Dices,
  layout: PenTool,
  activity: Activity,
  wand: Wand2,
  grid: LayoutGrid,
  package: Package,
  list: ListChecks,
  lightbulb: Lightbulb,
  calculator: Calculator,
  tag: Tag,
  help: CircleHelp,
  mail: UserPlus,
};

/** One card = one page. A plain link to the page's hash, so it also works
 *  with "open in a new tab" and the browser's back button. */
function PageCard({ page }: { page: SitePage }) {
  const Icon = ICONS[page.icon];
  return (
    <a
      href={`#${page.id}`}
      className="cmc-page-card group"
      data-page={page.id}
      onPointerMove={(event) => setDirectoryCardTilt(event)}
      onPointerLeave={(event) => setDirectoryCardTilt(event, true)}
    >
      <span className="cmc-page-card-top">
        <span className="cmc-page-card-icon" aria-hidden="true">
          <Icon className="h-4 w-4" />
        </span>
        <span className="cmc-page-card-title">
          {page.title}
          {page.badge && <span className="cmc-page-card-badge">{page.badge}</span>}
        </span>
      </span>
      <span className="cmc-page-card-blurb">{page.blurb}</span>
      <ArrowUpRight className="cmc-page-card-arrow h-3.5 w-3.5" aria-hidden="true" />
    </a>
  );
}

export function SectionDirectory() {
  const sphereFrame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const handleSphereNavigation = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin || event.source !== sphereFrame.current?.contentWindow) return;
      if (!event.data || typeof event.data !== 'object') return;
      const message = event.data as { type?: unknown; route?: unknown };
      if (message.type !== 'cmc-holo-navigate' || typeof message.route !== 'string') return;
      // Whitelist known page ids; the iframe can request navigation but cannot
      // redirect the parent to an arbitrary URL.
      if (!SITE_PAGES.some((page) => page.id === message.route)) return;
      window.location.hash = message.route;
    };

    window.addEventListener('message', handleSphereNavigation);
    return () => window.removeEventListener('message', handleSphereNavigation);
  }, []);

  return (
    <section
      id={DIRECTORY_HASH}
      className="cmc-directory cmc-directory--sphere"
      aria-label="Explore Creative Minds Network sections"
    >
      <div className="cmc-sphere-frame-wrap">
        <iframe
          ref={sphereFrame}
          className="cmc-sphere-frame"
          src={`${import.meta.env.BASE_URL}hologram-navigation.html`}
          title="Holographic sphere navigation for Creative Minds Network"
          loading="lazy"
          allow="fullscreen"
        />
      </div>
      <p className="sr-only">Drag the sphere to rotate it, use search to find a section, or focus a category and choose a linked section.</p>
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
