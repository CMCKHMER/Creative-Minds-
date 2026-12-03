import { useEffect, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, Sparkles, X } from 'lucide-react';
import { findPage } from '../lib/sitePages';
import './spotlight-carousel.css';

// Each feature is a real site route. Access remains the destination's responsibility.
export const SPOTLIGHT_ROUTES = ['teacher-tools', 'toefl-ibt-mock', 'library', 'brain-lounge'] as const;
const features = SPOTLIGHT_ROUTES.map(id => findPage(id)).filter((page): page is NonNullable<typeof page> => Boolean(page));
const labels = ['CLASSROOM TOOLS', 'ASSESSMENT', 'READING ROOM', 'BRAIN LOUNGE'];

/** A compact dock keeps the Sphere clear until someone chooses to expand it. */
export function SpotlightCarousel({ onNavigate }: { onNavigate: (id: string) => void }) {
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reduce, setReduce] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true);
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const change = () => setReduce(media?.matches === true);
    media?.addEventListener('change', change);
    return () => media?.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    if (paused || hovered || focused || reduce || features.length < 2) return;
    const timer = window.setInterval(() => { if (!document.hidden) setIndex(current => (current + 1) % features.length); }, 10000);
    return () => window.clearInterval(timer);
  }, [paused, hovered, focused, reduce]);
  if (!features.length) return null;
  const feature = features[index % features.length];
  const move = (delta: number) => setIndex(current => (current + delta + features.length) % features.length);
  return (
    <aside className="cmc-spotlight" aria-label="CMC Spotlight" aria-roledescription="carousel"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      {!expanded ? (
        <button className="cmc-spotlight__dock" type="button" onClick={() => setExpanded(true)} aria-expanded="false">
          <span className="cmc-spotlight__spark"><Sparkles size={16} aria-hidden="true" /></span>
          <span className="cmc-spotlight__dock-copy"><small>CMC SPOTLIGHT</small><strong>{feature.title}</strong></span>
          <span className="cmc-spotlight__discover">Discover <ArrowUpRight size={14} aria-hidden="true" /></span>
        </button>
      ) : (
        <div id="cmc-spotlight-panel" className="cmc-spotlight__panel" style={{ '--spotlight-art': `url("${import.meta.env.BASE_URL}assets/images/spotlight-cosmos.webp.png")` } as React.CSSProperties}>
          <div className="cmc-spotlight__header"><span><i aria-hidden="true" /> CMC SPOTLIGHT</span><span>{String(index + 1).padStart(2, '0')} / {String(features.length).padStart(2, '0')}</span>
            <button type="button" aria-label="Minimize Spotlight" onClick={() => setExpanded(false)}><X size={15} aria-hidden="true" /></button>
          </div>
          <div className="cmc-spotlight__slide" role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${features.length}`} aria-live={paused || hovered || focused || reduce ? 'polite' : 'off'}>
            <span className="cmc-spotlight__eyebrow">{labels[index]}</span>
            <h2>{feature.title}</h2><p>{feature.blurb}</p>
            <button className="cmc-spotlight__cta" type="button" onClick={() => onNavigate(feature.id)}>Explore <ArrowUpRight size={14} aria-hidden="true" /></button>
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
  );
}
