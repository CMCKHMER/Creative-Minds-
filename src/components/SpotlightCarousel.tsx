import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, Sparkles, X } from 'lucide-react';
import { findPage } from '../lib/sitePages';
import './spotlight-carousel.css';

// Each feature is a real site route. Access remains the destination's responsibility.
export const SPOTLIGHT_ROUTES = ['teacher-tools', 'toefl-ibt-mock', 'library', 'brain-lounge'] as const;
const features = SPOTLIGHT_ROUTES.map(id => findPage(id)).filter((page): page is NonNullable<typeof page> => Boolean(page));
const presentations = [
  { label: 'CLASSROOM TOOLS', image: 'spotlight-teacher.webp' },
  { label: 'ASSESSMENT', image: 'spotlight-toefl.webp' },
  { label: 'READING ROOM', image: 'spotlight-reading.webp' },
  { label: 'BRAIN LOUNGE', image: 'spotlight-lounge.webp' },
];

/** The exhibit can be moved aside or minimized to keep the Sphere accessible. */
export function SpotlightCarousel({ onNavigate }: { onNavigate: (id: string) => void }) {
  const dockRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const positionRef = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(() => !(typeof window !== 'undefined' && window.matchMedia?.('(max-width: 620px)').matches));
  const [parked, setParked] = useState(true);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reduce, setReduce] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true);
  useEffect(() => {
    for (const item of presentations) {
      const image = new Image();
      image.src = `${import.meta.env.BASE_URL}assets/images/${item.image}`;
    }
  }, []);
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const change = () => setReduce(media?.matches === true);
    media?.addEventListener('change', change);
    return () => media?.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    if (paused || hovered || focused || reduce || features.length < 2) return;
    const timer = window.setInterval(() => { if (!document.hidden) setIndex(current => (current + 1) % features.length); }, 3000);
    return () => window.clearInterval(timer);
  }, [paused, hovered, focused, reduce]);
  if (!features.length) return null;
  const feature = features[index % features.length];
  const presentation = presentations[SPOTLIGHT_ROUTES.indexOf(feature.id as typeof SPOTLIGHT_ROUTES[number])];
  const move = (delta: number) => setIndex(current => (current + delta + features.length) % features.length);
  const returnToDock = () => {
    setParked(true);
    if (window.matchMedia?.('(max-width: 620px)').matches) {
      setExpanded(false);
      requestAnimationFrame(() => dockRef.current?.focus());
    } else {
      requestAnimationFrame(() => positionRef.current?.focus());
    }
  };
  return (
    <>
    <div className={`cmc-spotlight-veil ${expanded && !parked ? 'cmc-spotlight-veil--visible' : ''}`} aria-hidden="true" />
    <aside className={`cmc-spotlight ${expanded && !parked ? 'cmc-spotlight--centered' : 'cmc-spotlight--parked'}`} aria-label="CMC Spotlight" aria-roledescription="carousel"
      onKeyDown={event => { if (event.key === 'Escape' && !parked) { event.stopPropagation(); returnToDock(); } }}
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      {!expanded ? (
        <button ref={dockRef} className="cmc-spotlight__dock" type="button" onClick={() => { setExpanded(true); if (window.matchMedia?.('(max-width: 620px)').matches) setParked(false); requestAnimationFrame(() => closeRef.current?.focus()); }} aria-expanded="false">
          <span className="cmc-spotlight__spark"><Sparkles size={16} aria-hidden="true" /></span>
          <span className="cmc-spotlight__dock-copy"><small>CMC SPOTLIGHT</small><strong>{feature.title}</strong></span>
          <span className="cmc-spotlight__discover">Discover <ArrowUpRight size={14} aria-hidden="true" /></span>
        </button>
      ) : (
        <div id="cmc-spotlight-panel" className="cmc-spotlight__panel">
          <svg className="cmc-spotlight__frame" viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <defs><linearGradient id="spotlight-frame-gradient" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#a7f4ff" /><stop offset=".45" stopColor="#55bff4" /><stop offset=".72" stopColor="#b899ff" /><stop offset="1" stopColor="#8cecff" /></linearGradient></defs>
            <polygon points="25,1 975,1 999,25 999,95 985,115 985,285 999,305 999,375 975,399 25,399 1,375 1,305 15,285 15,115 1,95 1,25" fill="none" stroke="url(#spotlight-frame-gradient)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
          <img className="cmc-spotlight__art" src={`${import.meta.env.BASE_URL}assets/images/${presentation.image}`} alt="" aria-hidden="true" />
          <div className="cmc-spotlight__art-shade" aria-hidden="true" />
          <div className="cmc-spotlight__header"><span><i aria-hidden="true" /> CMC SPOTLIGHT</span><span>{String(index + 1).padStart(2, '0')} / {String(features.length).padStart(2, '0')}</span>
            <button ref={positionRef} className="cmc-spotlight__position" type="button" aria-pressed={!parked} onClick={() => { if (!parked && window.matchMedia?.('(max-width: 620px)').matches) returnToDock(); else setParked(value => !value); }}>{parked ? 'Center spotlight' : 'Move aside'}</button>
            <button ref={closeRef} type="button" aria-label={parked ? "Minimize Spotlight" : "Return Spotlight to dock"} onClick={() => { if (!parked) returnToDock(); else { setExpanded(false); requestAnimationFrame(() => dockRef.current?.focus()); } }}><X size={15} aria-hidden="true" /></button>
          </div>
          <div className="cmc-spotlight__slide" role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${features.length}`} aria-live={paused || hovered || focused || reduce ? 'polite' : 'off'}>
            <div className="cmc-spotlight__copy">
              <span className="cmc-spotlight__eyebrow"><i /> {presentation.label}</span>
              <h2>{feature.title}</h2><p>{feature.blurb}</p>
              <button className="cmc-spotlight__cta" type="button" onClick={() => onNavigate(feature.id)}>Explore <ArrowUpRight size={16} aria-hidden="true" /></button>
            </div>

          </div>
          <div className="cmc-spotlight__controls">
            <button type="button" aria-label="Previous spotlight" onClick={() => move(-1)}><ChevronLeft size={17} aria-hidden="true" /></button>
            <div className="cmc-spotlight__dots" role="group" aria-label="Choose spotlight">
              {features.map((item, i) => <button key={item.id} type="button" aria-label={`Show ${item.title}`} aria-pressed={i === index} onClick={() => setIndex(i)}><span /></button>)}
            </div>
            <button type="button" aria-label="Next spotlight" onClick={() => move(1)}><ChevronRight size={17} aria-hidden="true" /></button>
            {!reduce && <button type="button" aria-label={paused ? 'Resume spotlight rotation' : 'Pause spotlight rotation'} onClick={() => setPaused(value => !value)}>{paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}</button>}
          </div>
        </div>
      )}
    </aside>
    </>
  );
}
