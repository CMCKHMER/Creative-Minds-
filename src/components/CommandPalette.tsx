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
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowRight, Clock3, CornerDownLeft, Search, X } from 'lucide-react';
import { searchPages, type SearchHit } from '../lib/searchPages';
import { PAGE_GROUPS, type SitePage } from '../lib/sitePages';
import { useProgress } from '../hooks/useProgress';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onOpenPage: (id: string) => void;
}

/** Which group a page belongs to, for the little label on each row. */
function groupLabel(page: SitePage): string {
  return PAGE_GROUPS.find((g) => g.id === page.group)?.title ?? '';
}

export function CommandPalette({ open, onClose, onOpenPage }: CommandPaletteProps) {
  const progress = useProgress();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocusTo = useRef<HTMLElement | null>(null);
  const listId = useId();

  const hits = useMemo(() => searchPages(query), [query]);

  // What to show before typing: the pages this visitor opened recently.
  const recents = useMemo(() => {
    const rows = progress?.recents ?? [];
    return rows
      .map((r) => r.page)
      .filter((p): p is SitePage => Boolean(p))
      .slice(0, 4);
  }, [progress]);

  const rows: SitePage[] = query ? hits.map((h) => h.page) : recents;
  const highlightFor = (page: SitePage): [number, number] | undefined =>
    hits.find((h: SearchHit) => h.page.id === page.id)?.titleRange;

  useEffect(() => {
    if (!open) return;
    restoreFocusTo.current = document.activeElement as HTMLElement | null;
    setQuery('');
    setActive(0);
    // Wait a frame so the panel is mounted and the input can take focus.
    const t = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => {
      window.clearTimeout(t);
      restoreFocusTo.current?.focus?.();
    };
  }, [open]);

  useEffect(() => setActive(0), [query]);

  // Keep the highlighted row in view when arrow-keying past the fold.
  useEffect(() => {
    if (!open) return;
    const el = panelRef.current?.querySelector(`[data-row="${active}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const choose = useCallback((page: SitePage | undefined) => {
    if (!page) return;
    onOpenPage(page.id);
    onClose();
  }, [onOpenPage, onClose]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }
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
      'input, button, [href], [tabindex]:not([tabindex="-1"])',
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
      onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        ref={panelRef}
        className="cmc-palette"
        role="dialog"
        aria-modal="true"
        aria-label="Search pages"
        onKeyDown={onPanelKeyDown}
      >
        <div className="cmc-palette-input">
          <Search className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages, games, tests…"
            aria-label="Search pages"
            aria-controls={listId}
            aria-activedescendant={rows[active] ? `${listId}-${active}` : undefined}
            autoComplete="off"
            spellCheck={false}
          />
          {query ? (
            <button type="button" className="cmc-palette-clear" onClick={() => { setQuery(''); inputRef.current?.focus(); }} aria-label="Clear search">
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <kbd className="cmc-palette-kbd">Esc</kbd>
          )}
        </div>

        <div className="cmc-palette-list" id={listId} role="listbox" aria-label="Results">
          {!query && recents.length > 0 && (
            <p className="cmc-palette-heading"><Clock3 className="h-3 w-3" aria-hidden="true" /> Pick up where you left off</p>
          )}
          {!query && recents.length === 0 && (
            <p className="cmc-palette-heading">Type to search all 27 pages</p>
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
                <span className="cmc-palette-row-main">
                  <span className="cmc-palette-row-title">
                    {range
                      ? (<>{title.slice(0, range[0])}<mark>{title.slice(range[0], range[1])}</mark>{title.slice(range[1])}</>)
                      : title}
                  </span>
                  <span className="cmc-palette-row-sub">{groupLabel(page)}</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity" aria-hidden="true" />
              </button>
            );
          })}

          {query && rows.length === 0 && (
            <p className="cmc-palette-empty">
              Nothing matches “{query}”.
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
