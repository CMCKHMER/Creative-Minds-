import { reportUniverse, selectUniverseRoute } from '../lib/universeInteractions';
import { coreMemory } from '../lib/coreMemory';
// The command palette — ⌘K / Ctrl-K from anywhere.
//
// Why a palette rather than a bigger search box: the site now has 27 pages in
// five groups, and the fastest way to reach any of them is to type three
// letters without leaving the keyboard. It doubles as the "live suggestions"
// surface — results narrow on every keystroke, arrow keys move, Enter opens.
//
// Accessibility is the hard part, so:
//   · role="dialog" + aria-modal, labelled by the input;
//   · focus is trapped in the panel and restored to whatever opened it;
//   · the list is a listbox with aria-activedescendant, so a screen reader
//     announces the highlighted row without moving focus off the input;
//   · Escape closes, and clicking the backdrop closes.
//
// The palette is lazy-mounted by the navbar: it costs nothing until first use.
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowRight, Clock3, CornerDownLeft, Search, Sparkles, X } from 'lucide-react';
import type { SearchHit } from '../lib/searchPages';
import { ATLAS_SECTORS, atlasDestinations, CORE_PROMPTS, CORE_RECOMMENDATION_SCORE, corePathLabel, searchCore } from '../lib/coreSearch';
import { PAGE_GROUPS, type SitePage } from '../lib/sitePages';
import { useProgress } from '../hooks/useProgress';

interface CommandPaletteProps {
  open: boolean;
  atlas?: boolean;
  admin?: boolean;
  onAtlas?: () => void;
  onClose: () => void;
  onOpenPage: (id: string) => void;
}

/** Which group a page belongs to, for the little label on each row. */
function groupLabel(page: SitePage): string {
  return PAGE_GROUPS.find((g) => g.id === page.group)?.title ?? '';
}

export function CommandPalette({ open, atlas = false, admin = false, onAtlas, onClose, onOpenPage }: CommandPaletteProps) {
  const progress = useProgress();
  const memory = useSyncExternalStore(coreMemory.subscribe, coreMemory.getSnapshot, coreMemory.getSnapshot);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [sector, setSector] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocusTo = useRef<HTMLElement | null>(null);
  const listId = useId();

  const hits = useMemo(() => searchCore(query), [query]);

  const destinations = useMemo(() => atlasDestinations(admin), [admin]);
  // This list belongs to the current tab and account, not the browser-wide Flight Log.
  const recents = memory.session.recentDestinations
    .filter((id) => id !== memory.session.currentDestination)
    .map((id) => destinations.find((destination) => destination.id === id))
    .filter((page): page is SitePage => Boolean(page)).slice(0, 4);
  const charted = useMemo(() => new Set(progress?.state.seen ?? []), [progress?.state.seen]);
  const rows: SitePage[] = query ? hits.map((h) => h.page).filter((page) => admin || page.id !== 'users-admin')
    : atlas ? destinations.filter((page) => !sector || corePathLabel(page.id) === sector) : recents.filter((page) => admin || page.id !== 'users-admin');
  const highlightFor = (page: SitePage): [number, number] | undefined =>
    hits.find((h: SearchHit) => h.page.id === page.id)?.titleRange;

  useEffect(() => {
    if (!open) return;
    restoreFocusTo.current = document.activeElement as HTMLElement | null;
    setQuery('');
    setActive(0);
    setSector('');
    // Wait a frame so the panel is mounted and the input can take focus.
    const t = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => {
      window.clearTimeout(t);
      restoreFocusTo.current?.focus?.();
    };
  }, [open]);


  // Keep the highlighted row in view when arrow-keying past the fold.
  useEffect(() => {
    if (!open) return;
    const el = panelRef.current?.querySelector(`[data-row="${active}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const recommendations = useMemo(() => atlas ? [] : hits
    .filter(({ page, score }) => score === CORE_RECOMMENDATION_SCORE && (admin || page.id !== 'users-admin'))
    .map(({ page }) => page.id), [admin, atlas, hits]);
  const searchTopic = rows[0]?.id ?? null;
  const rememberSearch = useCallback((selected?: string) => {
    if (query.trim()) coreMemory.recordSearch(selected ?? searchTopic);
  }, [query, searchTopic]);
  const dismiss = () => {
    rememberSearch();
    recommendations.forEach((id) => reportUniverse('recommendation_dismissed', id, 'core'));
    onClose();
  };

  const choose = useCallback((page: SitePage | undefined) => {
    rememberSearch(page?.id);
    if (!page) return;
    if (recommendations.includes(page.id)) reportUniverse('recommendation_accepted', page.id, 'core');
    selectUniverseRoute(page.id, atlas ? 'atlas' : 'core');
    onOpenPage(page.id);
    onClose();
  }, [atlas, onOpenPage, onClose, recommendations, rememberSearch]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      dismiss();
      return;
    }
    if (event.target !== inputRef.current) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((i) => (rows.length ? (i + 1) % rows.length : 0));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((i) => (rows.length ? (i - 1 + rows.length) % rows.length : 0));
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      choose(rows[active]);
    }
  };

  // Simple focus trap: Tab cycles inside the panel.
  const onPanelKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== 'Tab') {
      onKeyDown(event);
      return;
    }
    const focusables = panelRef.current?.querySelectorAll<HTMLElement>(
      'input, select, button, [href], [tabindex]:not([tabindex="-1"])',
    );
    if (!focusables || focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    }
  };

  if (!open) return null;

  return (
    <div
      className="cmc-palette-backdrop"
      onPointerDown={(e) => { if (e.target === e.currentTarget) dismiss(); }}
    >
      <div
        ref={panelRef}
        className="cmc-palette"
        role="dialog"
        aria-modal="true"
        aria-label={atlas ? "Star Atlas" : "CMC AI Core"}
        onKeyDown={onPanelKeyDown}
      >
        <div className="cmc-core-guide">
          <span className="cmc-core-guide__orb" aria-hidden="true"><Sparkles size={20} /></span>
          <div><strong>{atlas ? 'STAR ATLAS' : 'CMC AI CORE'}</strong><p>{atlas ? `${destinations.filter((page) => charted.has(page.id)).length} of ${destinations.length} destinations charted in this browser.` : 'Ask a question or search for a destination. This guide searches the CMC catalog.'}</p></div>
          <button type="button" onClick={dismiss} aria-label={atlas ? "Close Star Atlas" : "Close CMC AI Core"}><X size={18} aria-hidden="true" /></button>
        </div>
        <div className="cmc-palette-input">
          <Search className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            placeholder={atlas ? "Find a destination…" : "Show me TOEFL speaking resources…"}
            aria-label={atlas ? "Search the Star Atlas" : "Ask the CMC AI Core"}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={rows[active] ? `${listId}-${active}` : undefined}
            autoComplete="off"
            spellCheck={false}
            maxLength={180}
          />
          {query ? (
            <button type="button" className="cmc-palette-clear" onClick={() => { setQuery(''); setActive(0); inputRef.current?.focus(); }} aria-label="Clear search">
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <kbd className="cmc-palette-kbd">Esc</kbd>
          )}
        </div>

        {atlas && !query && <label className="cmc-atlas-filter">
          Sector
          <select value={sector} onChange={(event) => { setSector(event.target.value); setActive(0); }}>
            <option value="">All sectors</option>
            {ATLAS_SECTORS.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>}
        {!atlas && !query && <div className="cmc-core-prompts" aria-label="Suggested questions">
          {onAtlas && <button type="button" onClick={() => { setActive(0); onAtlas(); inputRef.current?.focus(); }}>Browse Star Atlas</button>}
          {CORE_PROMPTS.map((prompt) => <button key={prompt} type="button" onClick={() => { setQuery(prompt); setActive(0); inputRef.current?.focus(); }}>{prompt}</button>)}
        </div>}
        <div className="cmc-palette-list" id={listId} role="listbox" aria-label="Results">
          {!atlas && !query && recents.length > 0 && (
            <p className="cmc-palette-heading"><Clock3 className="h-3 w-3" aria-hidden="true" /> Pick up where you left off</p>
          )}
          {!atlas && !query && recents.length === 0 && (
            <p className="cmc-palette-heading">Choose a suggestion or type to find a pathway</p>
          )}

          {rows.map((page, index) => {
            const range = highlightFor(page);
            const title = page.title;
            return (
              <button
                key={page.id}
                type="button"
                role="option"
                id={`${listId}-${index}`}
                data-row={index}
                aria-selected={index === active}
                className={`cmc-palette-row ${index === active ? 'is-active' : ''}`}
                onPointerEnter={() => setActive(index)}
                onClick={() => choose(page)}
              >
                {atlas && <span className="cmc-atlas-dot" aria-hidden="true" data-charted={charted.has(page.id)} data-sector={corePathLabel(page.id)} />}
                <span className="cmc-palette-row-main">
                  <span className="cmc-palette-row-title">
                    {range
                      ? (<>{title.slice(0, range[0])}<mark>{title.slice(range[0], range[1])}</mark>{title.slice(range[1])}</>)
                      : title}
                  </span>
                  <span className="cmc-palette-row-sub">{atlas ? `${corePathLabel(page.id) ?? groupLabel(page)} · ${charted.has(page.id) ? 'Charted' : 'Uncharted'}` : corePathLabel(page.id) ? `CMC AI Core → ${corePathLabel(page.id)}` : groupLabel(page)}</span>
                  {query && <span className="cmc-core-result-detail">{page.blurb}</span>}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity" aria-hidden="true" />
              </button>
            );
          })}

          {query && rows.length === 0 && (
            <p className="cmc-palette-empty">
              No catalog match for “{query}”. Try a subject, skill, or tool name.
            </p>
          )}
        </div>

        <div className="cmc-palette-foot" aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd> move</span>
          <span><CornerDownLeft className="h-3 w-3" /> open</span>
          <span><kbd>esc</kbd> close</span>
        </div>
      </div>
    </div>
  );
}
