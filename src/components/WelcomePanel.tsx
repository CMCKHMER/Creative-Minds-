import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, Compass, X } from 'lucide-react';

function MissionInformation({ onClose, id, hidden = false }: { onClose?: () => void; id: string; hidden?: boolean }) {
  return (
    <div className="cmc-welcome-details" id={id} hidden={hidden}>
      {onClose && (
        <div className="cmc-welcome-details__top">
          <span>NETWORK BRIEFING · 01</span>
          <button type="button" onClick={onClose} aria-label="Close mission information"><X size={17} aria-hidden="true" /></button>
        </div>
      )}
      <section>
        <h3>Our mission</h3>
        <p>We believe learning should inspire curiosity, creativity, critical thinking, and discovery.</p>
      </section>
      <section>
        <h3>What you can explore</h3>
        <ul>
          <li>Interactive educational experiences</li>
          <li>Science laboratories and simulations</li>
          <li>Cambodian history and heritage</li>
          <li>Educational games and activities</li>
          <li>Digital archives and interactive books</li>
          <li>Research and learning resources</li>
        </ul>
      </section>
      <section>
        <h3>How to navigate</h3>
        <p>Use the main navigation menu to explore different educational sections. Select a subject or experience to begin.</p>
        <p>Teachers can access dedicated educational tools and classroom resources. Students can explore available learning activities and participate in teacher-assigned assessments.</p>
      </section>
      <section>
        <h3>Our vision</h3>
        <p>To build an engaging digital learning environment that encourages exploration, creativity, independent thinking, and lifelong learning.</p>
      </section>
    </div>
  );
}

/** A lightweight welcome terminal positioned in the clear right wing of the home sphere. */
export function WelcomePanel({ onStartExploring }: { onStartExploring: () => void }) {
  const [missionOpen, setMissionOpen] = useState(false);
  const [compactMissionOpen, setCompactMissionOpen] = useState(false);
  const [compactOpen, setCompactOpen] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const missionToggleRef = useRef<HTMLButtonElement>(null);
  const compactMissionToggleRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  const openCompact = () => {
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setCompactOpen(true);
  };
  const closeCompact = () => {
    setCompactOpen(false);
    setCompactMissionOpen(false);
    window.setTimeout(() => (previousFocus.current || launcherRef.current)?.focus(), 0);
  };
  const startFromCompact = () => {
    setCompactOpen(false);
    (previousFocus.current || launcherRef.current)?.focus();
    onStartExploring();
  };
  const closeDesktopMission = () => {
    setMissionOpen(false);
    window.setTimeout(() => missionToggleRef.current?.focus(), 0);
  };
  const closeCompactMission = () => {
    setCompactMissionOpen(false);
    window.setTimeout(() => compactMissionToggleRef.current?.focus(), 0);
  };

  useEffect(() => {
    if (!compactOpen) return;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeCompact();
      }
      if (event.key !== 'Tab') return;
      const dialog = dialogRef.current;
      const focusable = dialog ? Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')).filter((item) => !item.closest('[hidden], [aria-hidden="true"]')) : [];
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
    // closeCompact is stable for this component's lifetime; keep the listener scoped to dialog visibility.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compactOpen]);

  return (
    <>
      <aside className="cmc-welcome-terminal" aria-label="Creative Minds welcome panel">
        <div className="cmc-welcome-terminal__scroll">
          <div className="cmc-welcome-terminal__header">
            <span className="cmc-welcome-terminal__status" aria-hidden="true"><i /> NETWORK ONLINE</span>
            <span className="cmc-welcome-terminal__index" aria-hidden="true">CMC / 01</span>
          </div>
          <p className="cmc-welcome-terminal__eyebrow">CREATIVE MINDS NETWORK</p>
          <h2>Welcome to <span>Creative Minds</span></h2>
          <p className="cmc-welcome-terminal__tagline">Explore. Discover. Learn. Create.</p>
          <div className="cmc-welcome-terminal__copy">
            <p>Creative Minds is an interactive educational platform where curiosity meets innovation.</p>
            <p>Explore immersive learning experiences, interactive science, Cambodian history, educational games, digital archives, and creative discoveries.</p>
            <p>Our mission is to make learning engaging, accessible, and meaningful for everyone.</p>
          </div>
          <div className="cmc-welcome-terminal__actions">
            <button type="button" className="cmc-welcome-primary" onClick={onStartExploring}>
              Start exploring <ArrowUpRight size={15} aria-hidden="true" />
            </button>
            <button
              ref={missionToggleRef}
              type="button"
              className="cmc-welcome-secondary"
              aria-expanded={missionOpen}
              aria-controls="cmc-welcome-mission-desktop"
              onClick={() => setMissionOpen((open) => !open)}
            >
              {missionOpen ? 'Close mission' : 'Discover our mission +'}
              {missionOpen ? <X size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
            </button>
          </div>
          <MissionInformation id="cmc-welcome-mission-desktop" hidden={!missionOpen} onClose={closeDesktopMission} />
        </div>
        <span className="cmc-welcome-corner cmc-welcome-corner--tl" aria-hidden="true" />
        <span className="cmc-welcome-corner cmc-welcome-corner--br" aria-hidden="true" />
      </aside>

      <button ref={launcherRef} type="button" className="cmc-welcome-compact-trigger" onClick={openCompact} aria-haspopup="dialog" aria-expanded={compactOpen}>
        <Compass size={15} aria-hidden="true" />
        <span>Welcome to Creative Minds</span>
        <ArrowUpRight size={14} aria-hidden="true" />
      </button>

      {compactOpen && (
        <div className="cmc-welcome-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeCompact(); }}>
          <section ref={dialogRef} className="cmc-welcome-dialog" role="dialog" aria-modal="true" aria-labelledby="cmc-welcome-dialog-title" aria-describedby="cmc-welcome-dialog-summary">
            <div className="cmc-welcome-terminal__header">
              <span className="cmc-welcome-terminal__status" aria-hidden="true"><i /> NETWORK ONLINE</span>
              <span className="cmc-welcome-terminal__index" aria-hidden="true">CMC / 01</span>
            </div>
            <p className="cmc-welcome-terminal__eyebrow">CREATIVE MINDS NETWORK</p>
            <h2 id="cmc-welcome-dialog-title">Welcome to <span>Creative Minds</span></h2>
            <p className="cmc-welcome-terminal__tagline">Explore. Discover. Learn. Create.</p>
            <p id="cmc-welcome-dialog-summary" className="cmc-welcome-terminal__copy">Creative Minds is an interactive educational platform where curiosity meets innovation. Explore immersive learning experiences, interactive science, Cambodian history, educational games, digital archives, and creative discoveries. Our mission is to make learning engaging, accessible, and meaningful for everyone.</p>
            <div className="cmc-welcome-dialog__actions">
              <button type="button" className="cmc-welcome-primary" onClick={startFromCompact}>Start exploring <ArrowUpRight size={15} aria-hidden="true" /></button>
              <button ref={compactMissionToggleRef} type="button" className="cmc-welcome-secondary" aria-expanded={compactMissionOpen} aria-controls="cmc-welcome-mission-dialog" onClick={() => setCompactMissionOpen((open) => !open)}>
                {compactMissionOpen ? 'Close mission details' : 'Discover our mission +'}
                {compactMissionOpen ? <X size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
              </button>
            </div>
            <MissionInformation id="cmc-welcome-mission-dialog" hidden={!compactMissionOpen} onClose={closeCompactMission} />
            <button ref={closeRef} type="button" className="cmc-welcome-dialog__close" onClick={closeCompact} aria-label="Close welcome panel"><X size={18} aria-hidden="true" /></button>
          </section>
        </div>
      )}
    </>
  );
}
