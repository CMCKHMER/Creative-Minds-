/*
 * The home-page section sphere, connected knowledge galaxy, and section-page frame.
 * The sphere remains the primary navigator; the galaxy and accessible card
 * fallback below keep the newer page-discovery surfaces available as well.
 */
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Pin, Search, X } from 'lucide-react';
import {
  DIRECTORY_HASH, PAGE_GROUPS, SITE_PAGES, neighbours, pagesInGroup,
  type SitePage,
} from '../lib/sitePages';
import { fetchTeasers, teaserAge, type AnnouncementTeaser } from '../lib/announcementTeaser';
import { KnowledgeGalaxy } from './KnowledgeGalaxy';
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

function AnnouncementsCard({ page }: { page: SitePage }) {
  const [posts, setPosts] = useState<AnnouncementTeaser[] | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetchTeasers(3, controller.signal)
      .then(setPosts)
      .catch(() => { if (!controller.signal.aborted) setPosts([]); });
    return () => controller.abort();
  }, []);

  const Icon = PAGE_ICONS[page.icon];
  return (
    <a
      href={`#${page.id}`}
      className="cmc-page-card cmc-page-card--news group"
      data-page={page.id}
      onPointerMove={(event) => setDirectoryCardTilt(event)}
      onPointerLeave={(event) => setDirectoryCardTilt(event, true)}
    >
      <span className="cmc-page-card-top">
        <span className="cmc-page-card-icon" aria-hidden="true"><Icon className="h-4 w-4" /></span>
        <span className="cmc-page-card-title">
          {page.title}<span className="cmc-page-card-badge cmc-page-card-badge--live">Latest</span>
        </span>
      </span>
      {posts && posts.length > 0 ? (
        <span className="cmc-page-card-posts">
          {posts.map((post) => (
            <span key={post.id} className="cmc-page-card-post">
              {post.pinned && <Pin className="h-3 w-3 shrink-0" aria-label="Pinned" />}
              <span className="truncate">{post.title}</span>
              <span className="cmc-page-card-age">{post.pinned ? 'pinned' : teaserAge(post.createdAt)}</span>
            </span>
          ))}
        </span>
      ) : (
        <span className="cmc-page-card-blurb">{posts === null ? 'Loading the latest posts…' : page.blurb}</span>
      )}
      <ArrowUpRight className="cmc-page-card-arrow h-3.5 w-3.5" aria-hidden="true" />
    </a>
  );
}

function matches(page: SitePage, words: string[]): boolean {
  if (words.length === 0) return true;
  const group = PAGE_GROUPS.find((item) => item.id === page.group)?.title ?? '';
  const text = `${page.title} ${page.blurb} ${group} ${page.id.replace(/-/g, ' ')} ${page.badge ?? ''}`.toLowerCase();
  return words.every((word) => text.includes(word));
}

/** Searchable connected map and non-map fallback below the main sphere. */
function DirectoryExplorer() {
  const [query, setQuery] = useState('');
  const words = useMemo(() => query.toLowerCase().split(/\s+/).filter(Boolean), [query]);
  const shown = useMemo(() => SITE_PAGES.filter((page) => matches(page, words)), [words]);

  return (
    <div className="cmc-directory-explorer mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
      <div className="cmc-directory-head">
        <div>
          <p className="cmc-directory-eyebrow">Connected page map</p>
          <h2 className="cmc-directory-title">Explore the learning galaxy or find a page.</h2>
        </div>
        <label className="cmc-directory-search">
          <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="sr-only">Find a page</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a page…"
            autoComplete="off"
            spellCheck={false}
          />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear the search"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>}
        </label>
      </div>

      {shown.length === 0 && (
        <p className="cmc-directory-empty" role="status">
          Nothing matches “{query}”. <button type="button" onClick={() => setQuery('')}>Show every page</button>
        </p>
      )}

      <KnowledgeGalaxy query={query} />
      {PAGE_GROUPS.map((group) => {
        const pages = shown.filter((page) => page.group === group.id);
        if (pages.length === 0) return null;
        return (
          <div key={group.id} className="cmc-directory-group" data-group={group.id} data-fallback-group>
            <div className="cmc-directory-group-head">
              <h3>{group.title}</h3>
              <span className="cmc-directory-rule" aria-hidden="true" />
              <span className="cmc-directory-hint">{group.hint}</span>
            </div>
            <div className="cmc-directory-grid" data-fallback-grid>
              {pages.map((page) => page.id === 'announcements'
                ? <AnnouncementsCard key={page.id} page={page} />
                : <PageCard key={page.id} page={page} />)}
            </div>
          </div>
        );
      })}
    </div>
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
      if (!SITE_PAGES.some((page) => page.id === message.route)) return;
      window.location.hash = message.route;
    };
    window.addEventListener('message', handleSphereNavigation);
    return () => window.removeEventListener('message', handleSphereNavigation);
  }, []);

  return (
    <section id={DIRECTORY_HASH} className="cmc-directory cmc-directory--sphere" aria-label="Explore Creative Minds Network sections">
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
      <DirectoryExplorer />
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
