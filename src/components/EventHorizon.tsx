import { reportUniverse, selectUniverseRoute } from '../lib/universeInteractions';
import { useEffect, useRef, type CSSProperties } from 'react';
import { ArrowUpRight, BookOpen, Check, LockKeyhole, Telescope, Trophy } from 'lucide-react';
import { useProgress } from '../hooks/useProgress';
import { HORIZON_GATES, type HorizonGateId } from '../lib/eventHorizon';
import type { GalaxyFlight } from '../hooks/useGalaxyTransit';
import './event-horizon.css';

const briefing = [
  ['days', 'Days since first check-in'], ['active', 'Check-in days'], ['missions', 'Different completed missions'], ['destinations', 'Destinations visited'],
] as const;

const archive = [
  ['01 · The first transmission', 'At Umbra Drift, the crew caught a fragment of someone teaching a child to read. There were no coordinates in it, only the line, “Try that word one more time.” We marked the signal as human.'],
  ['02 · What Echo Well kept', 'Every attempted answer returned with a second voice beside it: a teacher offering a clue, a classmate trying a new explanation. The well had saved the corrections, not the scores.'],
  ['03 · The station beyond the dark', 'The final receiver was built to answer one question: what survives a long journey? Its log held no ranking. It held the names of things people had taken the time to learn. Your next entry is unwritten.'],
] as const;

interface Props {
  admin: boolean;
  inTransit: boolean;
  startFlight: (destination: Omit<GalaxyFlight, 'started'>, arrive: () => void) => void;
  flyToPage: (route: string) => void;
}

export function EventHorizon({ admin, inTransit, startFlight, flyToPage }: Props) {
  const progress = useProgress();
  const status = progress?.horizon;
  const finalGate = HORIZON_GATES[HORIZON_GATES.length - 1];
  const nextGate = status?.gate ?? finalGate;
  const focusAfterCrossing = useRef(false);
  const outcome = useRef<HTMLParagraphElement>(null);
  const archiveTitle = useRef<HTMLHeadingElement>(null);
  const crossings = status?.crossings.length ?? 0;
  useEffect(() => {
    if (!focusAfterCrossing.current) return;
    focusAfterCrossing.current = false;
    (archiveTitle.current ?? outcome.current)?.focus();
  }, [crossings]);
  function cross(id: HorizonGateId, name: string) {
    if (!status?.ready || status.gate?.id !== id) return;
    reportUniverse('destination_selected', `horizon-${id}`, 'expedition');
    startFlight({ route: `horizon-${id}`, title: name }, () => {
      focusAfterCrossing.current = true;
      progress?.crossGate(id);
    });
  }

  function selectRoute(route: string) {
    selectUniverseRoute(route, 'expedition');
    flyToPage(route);
  }

  return <section className="cmc-horizon" aria-labelledby="horizon-title">
    <header className="cmc-horizon__hero">
      <div className="cmc-horizon__black-hole" aria-hidden="true" />
      <div>
        <p className="cmc-horizon__kicker"><Telescope size={16} aria-hidden="true" /> DEEP SPACE EXPEDITION</p>
        <h1 id="horizon-title">The Event Horizon</h1>
        <p>Three black holes stand between the Sphere Hub and the Last Light archive. Plot a course over 90 days of exploration and learning.</p>
        <p className="cmc-horizon__note">Progress is saved in this browser. Days don’t have to be consecutive. Crossings never grant teacher or admin access.</p>
      </div>
    </header>

    <div className="cmc-horizon__checklist" aria-label={status?.unlocked ? 'Final expedition totals' : `Clearance for ${nextGate.name}`}>
      {briefing.map(([key, name]) => {
        const current = status?.totals[key] ?? 0, target = nextGate[key];
        return <div key={key}>
          <span>{name}</span><strong>{current} / {target}</strong>
          <progress aria-label={name} value={Math.min(current, target)} max={target} />
        </div>;
      })}
    </div>

    <ol className="cmc-horizon__gates" aria-label="Black-hole crossings">
      {HORIZON_GATES.map((gate, index) => {
        const crossed = status?.crossings.includes(gate.id);
        const ready = status?.ready && status.gate?.id === gate.id;
        return <li key={gate.id} style={{ '--gate-hue': gate.color } as CSSProperties}>
          <span className="cmc-horizon__gate-orb" aria-hidden="true" />
          <small>BLACK HOLE {String(index + 1).padStart(2, '0')}</small>
          <h2>{gate.name}</h2>
          <p>{gate.days} days elapsed · {gate.active} check-ins · {gate.missions} missions · {gate.destinations} destinations</p>
          {ready ? <button type="button" disabled={inTransit} onClick={() => cross(gate.id, gate.name)}>Cross {gate.name} <ArrowUpRight size={16} aria-hidden="true" /></button>
            : <span className="cmc-horizon__gate-status">{crossed ? <Check size={16} aria-hidden="true" /> : <LockKeyhole size={16} aria-hidden="true" />}{crossed ? 'Crossed' : 'Awaiting clearance'}</span>}
        </li>;
      })}
    </ol>
    <p role="status" ref={outcome} tabIndex={-1} className="cmc-horizon__outcome">{status?.unlocked ? 'Archive unlocked. Beyond the Event Horizon achievement earned.' : `${status?.crossings.length ?? 0} of 3 crossings logged. ${status?.ready ? `${nextGate.name} is ready to cross.` : 'Keep exploring and completing missions.'}`}</p>

    {status?.unlocked ? <div className="cmc-horizon__archive">
      <p className="cmc-horizon__kicker"><Trophy size={16} aria-hidden="true" /> LEGENDARY ACHIEVEMENT · BEYOND THE EVENT HORIZON</p>
      <h2 ref={archiveTitle} tabIndex={-1}>Last Light archive</h2>
      <p>Three recovered transmissions and a capstone brief, reserved for crews that completed this expedition.</p>
      {archive.map(([title, passage]) => <details key={title}><summary>{title}</summary><p>{passage}</p></details>)}
      <h3><BookOpen size={18} aria-hidden="true" /> Teacher’s capstone brief</h3>
      <p>Give groups one transmission to annotate. Have them infer what the crew valued and cite two details. Ask them to write a fourth transmission about a moment when feedback helped them improve, then run a short peer review.</p>
      <div className="cmc-horizon__actions">
        <button type="button" onClick={() => selectRoute('resources')}>Teacher resource library</button>
        <button type="button" onClick={() => selectRoute('teacher-command-center')}>Teacher Command Center</button>
        {admin && <button type="button" onClick={() => selectRoute('users-admin')}>Admin tools</button>}
      </div>
      <p className="cmc-horizon__note">Linked workspaces keep their existing access rules.</p>
    </div> : <div className="cmc-horizon__archive">
      <h2><LockKeyhole size={18} aria-hidden="true" /> Last Light archive sealed</h2>
      <p>Complete Learning Games, successful Reader Workbook submissions, or an answered Mini Mock. Some missions require sign-in. Repeating the same mission doesn’t count twice.</p>
      <div className="cmc-horizon__actions"><button type="button" onClick={() => selectRoute('games')}>Open Learning Games</button><button type="button" onClick={() => selectRoute('library')}>Open Reading Room</button></div>
    </div>}
  </section>;
}
