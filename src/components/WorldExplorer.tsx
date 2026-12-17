import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Search, X } from 'lucide-react';
import './WorldExplorer.css';
import { EDUCATIONAL_WORLDS, getWorldDestinations, type EducationalWorld, type WorldDestination } from '../lib/educationalWorlds';

function matchesDestination(destination: WorldDestination, query: string) {
  if (!query) return true;
  return [destination.title, destination.description, ...destination.aliases].join(' ').toLocaleLowerCase().includes(query.toLocaleLowerCase());
}

function matchesWorld(world: EducationalWorld, destinations: readonly WorldDestination[], query: string) {
  if (!query) return true;
  return [world.title, world.summary, ...world.aliases].join(' ').toLocaleLowerCase().includes(query.toLocaleLowerCase())
    || destinations.some((destination) => matchesDestination(destination, query));
}

export default function WorldExplorer() {
  const [open, setOpen] = useState(false);
  const [selectedWorldId, setSelectedWorldId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const launchRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const selectedWorld = EDUCATIONAL_WORLDS.find(({ id }) => id === selectedWorldId) ?? null;
  const visibleWorlds = useMemo(() => EDUCATIONAL_WORLDS
    .map((world) => ({ world, destinations: getWorldDestinations(world) }))
    .filter(({ world, destinations }) => matchesWorld(world, destinations, query.trim())), [query]);

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setSelectedWorldId(null);
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), h2[tabindex="-1"]');
      if (!focusable?.length) { event.preventDefault(); return; }
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) return;
    returnFocusRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (selectedWorldId) titleRef.current?.focus();
  }, [selectedWorldId]);

  const showExplorer = () => {
    returnFocusRef.current = document.activeElement instanceof HTMLElement && document.activeElement !== document.body
      ? document.activeElement : launchRef.current;
    setQuery('');
    setSelectedWorldId(null);
    setOpen(true);
  };
  const closeExplorer = () => { setOpen(false); setSelectedWorldId(null); };

  useEffect(() => {
    const openFromCockpit = () => {
      returnFocusRef.current = launchRef.current;
      setQuery('');
      setSelectedWorldId(null);
      setOpen(true);
    };
    window.addEventListener('cmc-open-world-explorer', openFromCockpit);
    return () => window.removeEventListener('cmc-open-world-explorer', openFromCockpit);
  }, []);

  return (
    <>
      <button
        ref={launchRef}
        type="button"
        onClick={showExplorer}
        className="cmc-world-explorer-launch nexus-touch-target"
        aria-haspopup="dialog"
        aria-label="Open World Explorer"
        title="World Explorer"
      >
        <span className="cmc-world-explorer-launch__hole" aria-hidden="true">
          <span className="cmc-world-explorer-launch__disk" />
          <span className="cmc-world-explorer-launch__horizon" />
          <span className="cmc-world-explorer-launch__core" />
        </span>
        <span className="cmc-world-explorer-launch__caption" aria-hidden="true">WORLDS</span>
      </button>
      {open && (
        <div className="cmc-world-explorer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeExplorer(); }}>
          <section ref={dialogRef} className="cmc-world-explorer" role="dialog" aria-modal="true" aria-labelledby="cmc-world-explorer-title">
            <header className="cmc-world-explorer__header">
              {selectedWorld && <button type="button" className="cmc-world-explorer__back" onClick={() => setSelectedWorldId(null)} aria-label="Back to worlds"><ArrowLeft size={16} aria-hidden="true" /> Worlds</button>}
              <div>
                <p className="cmc-world-explorer__eyebrow">CMC NEXUS · LEARNING WORLDS</p>
                <h2 ref={selectedWorld ? titleRef : undefined} tabIndex={selectedWorld ? -1 : undefined} id="cmc-world-explorer-title">{selectedWorld?.title ?? 'Explore educational worlds'}</h2>
              </div>
              <button type="button" className="cmc-world-explorer__close" onClick={closeExplorer} aria-label="Close World Explorer"><X size={19} aria-hidden="true" /></button>
            </header>
            {!selectedWorld && (
              <label className="cmc-world-explorer__search">
                <Search size={17} aria-hidden="true" />
                <span className="sr-only">Search worlds and destinations</span>
                <input ref={searchRef} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search worlds and destinations" />
              </label>
            )}
            <div className="cmc-world-explorer__content">
              {selectedWorld ? (
                <>
                  <p className="cmc-world-explorer__summary">{selectedWorld.summary}</p>
                  {(() => {
                    const allDestinations = getWorldDestinations(selectedWorld);
                    const destinations = allDestinations.filter((destination) => matchesDestination(destination, query.trim()));
                    const primary = destinations.find(({ id }) => id === selectedWorld.primaryDestinationId);
                    const related = destinations.filter(({ id }) => id !== selectedWorld.primaryDestinationId);
                    if (!destinations.length) return <p className="cmc-world-explorer__empty" role="status">No destinations in this world match “{query}”. Go back to edit the search.</p>;
                    return <>
                      {query.trim() && <p className="cmc-world-explorer__match-note">Destinations matching “{query}”</p>}
                      {primary && <a className="cmc-world-explorer__primary" href={primary.href} target={primary.targetBlank ? '_blank' : undefined} rel={primary.targetBlank ? 'noopener noreferrer' : undefined} onClick={closeExplorer}>
                        <span><small>START HERE</small><strong>{primary.title}</strong><span>{primary.description}</span></span><ArrowUpRight size={18} aria-hidden="true" />
                      </a>}
                      {related.length > 0 && <h3 className="cmc-world-explorer__list-title">Related destinations</h3>}
                      {related.length ? <div className="cmc-world-explorer__destinations">
                        {related.map((destination) => (
                      <a className="cmc-world-explorer__destination" href={destination.href} target={destination.targetBlank ? '_blank' : undefined} rel={destination.targetBlank ? 'noopener noreferrer' : undefined} key={destination.id} onClick={closeExplorer}>
                        <span><strong>{destination.title}</strong><small>{destination.description}</small></span>
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </a>
                      ))}
                      </div> : <p className="cmc-world-explorer__related">This world currently has one verified destination. Its linked collection may contain additional resources.</p>}
                    </>;
                  })()}
                </>
              ) : visibleWorlds.length ? (
                <div className="cmc-world-explorer__worlds">
                  {visibleWorlds.map(({ world, destinations }) => (
                    <button className="cmc-world-explorer__world" type="button" key={world.id} onClick={() => setSelectedWorldId(world.id)}>
                      <span className="cmc-world-explorer__world-copy"><strong>{world.title}</strong><small>{world.summary}</small></span>
                      <span className="cmc-world-explorer__count">{destinations.length} {destinations.length === 1 ? 'destination' : 'destinations'}</span>
                      <ArrowUpRight className="cmc-world-explorer__arrow" size={17} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="cmc-world-explorer__empty" role="status">No worlds or destinations match “{query}”. Try a subject or destination name.</div>
              )}
            </div>
            <footer className="cmc-world-explorer__footer">The holographic globe and all existing direct links remain available.</footer>
          </section>
        </div>
      )}
    </>
  );
}
