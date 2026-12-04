import { memo, useEffect, useRef, useState } from 'react';
import { Activity, ChevronRight, Pause, Play, X } from 'lucide-react';
import { TICKER_HIGHLIGHTS } from '../data/tickerHighlights';
import { fetchTeasers, type AnnouncementTeaser } from '../lib/announcementTeaser';
import { chartedSector, CLASSROOM_CREATED_SIGNAL, fetchUniverseSignal, SECTOR_CHARTED_SIGNAL, SIGNAL_FRESH_MS, type UniverseSignal } from '../lib/universeSignals';
import { useProgress } from '../hooks/useProgress';
import './universe-activity.css';

const REFRESH_MS = 5 * 60_000;
const SESSION_KEY = 'cmc-ticker-dismissed';
const fmt = new Intl.NumberFormat();
interface Signal { id: string; source: string; title: string; href: string }

export const TickerBanner = memo(function TickerBanner({ onOpenTeacherPass }: { onOpenTeacherPass?: () => void }) {
  const progress = useProgress();
  const [createdClass, setCreatedClass] = useState(false);
  const [discovery, setDiscovery] = useState<ReturnType<typeof chartedSector>>(null);
  const [stats, setStats] = useState<UniverseSignal | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementTeaser[]>([]);
  const [index, setIndex] = useState(0);
  const signalText = useRef<HTMLSpanElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reduce, setReduce] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const [dismissed, setDismissed] = useState(() => {
    try { return sessionStorage.getItem(SESSION_KEY) === '1'; } catch { return false; }
  });

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const change = () => setReduce(media?.matches === true);
    media?.addEventListener('change', change);
    return () => media?.removeEventListener('change', change);
  }, []);

  useEffect(() => {
    const created = () => { setCreatedClass(true); setIndex(0); };
    const charted = (event: Event) => {
      const sector = chartedSector((event as CustomEvent<unknown>).detail);
      if (sector) { setDiscovery(sector); setIndex(0); }
    };
    window.addEventListener(CLASSROOM_CREATED_SIGNAL, created);
    window.addEventListener(SECTOR_CHARTED_SIGNAL, charted);
    return () => {
      window.removeEventListener(CLASSROOM_CREATED_SIGNAL, created);
      window.removeEventListener(SECTOR_CHARTED_SIGNAL, charted);
    };
  }, []);

  useEffect(() => {
    if (dismissed) return;
    const abort = new AbortController();
    let nextFetch = 0;
    function refresh() {
      if (document.hidden || Date.now() < nextFetch) return;
      const now = Date.now();
      nextFetch = now + REFRESH_MS;
      setStats((current) => current && now - current.updatedAt <= SIGNAL_FRESH_MS ? current : null);
      void fetchUniverseSignal(abort.signal).then((data) => { if (!abort.signal.aborted) setStats(data); })
        .catch(() => { if (!abort.signal.aborted) setStats(null); });
      void fetchTeasers(2, abort.signal).then((data) => { if (!abort.signal.aborted) setAnnouncements(data); }).catch(() => {});
    }
    const first = window.setTimeout(refresh, 750);
    const interval = window.setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => { abort.abort(); window.clearTimeout(first); window.clearInterval(interval); document.removeEventListener('visibilitychange', refresh); };
  }, [dismissed]);

  const signals: Signal[] = [];
  if (discovery) signals.push({ id: 'my-discovery', source: 'Your flight log', title: `You charted ${discovery.name}`, href: `#${discovery.route}` });
  if (createdClass) signals.push({ id: 'my-class', source: 'This session', title: 'You created a classroom', href: '#live-results' });
  for (const post of announcements) {
    signals.push({ id: `post-${post.id}`, source: 'Public dispatch', title: post.title, href: `./?post=${encodeURIComponent(post.id)}#announcements` });
  }
  if (stats) {
    signals.push(
      { id: 'missions', source: 'Network activity', title: `${fmt.format(stats.drillsToday)} practice ${stats.drillsToday === 1 ? 'mission' : 'missions'} completed today`, href: '#toefl-junior-assessments' },
      { id: 'learners', source: 'Network activity', title: `${fmt.format(stats.activeStudents)} ${stats.activeStudents === 1 ? 'learner' : 'learners'} active in the last 7 days`, href: '#kid-grades' },
      { id: 'class-activity', source: 'Network activity', title: `${fmt.format(stats.assignmentsWeek)} classroom ${stats.assignmentsWeek === 1 ? 'submission' : 'submissions'} in the last 7 days`, href: '#live-results' },
    );
  }
  const completed = progress?.state.completed.length ?? 0;
  if (completed) signals.push({ id: 'my-missions', source: 'Your flight log', title: `You completed ${completed} ${completed === 1 ? 'mission' : 'missions'} on this device`, href: '#sections' });
  for (const item of TICKER_HIGHLIGHTS) signals.push({ id: item.id, source: 'Featured dispatch', title: item.title, href: item.href });
  const rotationPaused = paused || hovered || focused || expanded || reduce;
  const count = signals.length;
  const current = signals[index % count];
  useEffect(() => {
    const text = signalText.current;
    if (!text) return;
    // Keep a roughly constant reading speed for short and long dispatches.
    const measure = () => text.style.setProperty('--signal-duration', `${Math.max(10, text.scrollWidth / 36)}s`);
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(text);
    window.addEventListener('resize', measure);
    return () => { observer?.disconnect(); window.removeEventListener('resize', measure); };
  }, [current.id, dismissed, reduce]);

  if (dismissed) return null;
  return (
    <aside aria-label="Live activity ticker" className="cmc-universe-feed fixed inset-x-0 bottom-0 pb-[env(safe-area-inset-bottom)]"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      <details onKeyDown={(event) => { if (event.key === 'Escape' && event.currentTarget.open) { event.currentTarget.open = false; event.currentTarget.querySelector('summary')?.focus(); } }} onToggle={(event) => setExpanded(event.currentTarget.open)}>
        <summary aria-label="Universe Activity" title="Show all universe activity"><Activity size={15} aria-hidden="true" /><span>Universe<span className="cmc-universe-feed__long-label"> Activity</span></span></summary>
        <div className="cmc-universe-feed__tray">
          <h2>Universe Activity</h2>
          <p>Public dispatches, recent network totals, and your own missions. Activity totals are not an online presence list.</p>
          <ul>{signals.map((item) => <li key={item.id}><a href={item.href}><small>{item.source}</small>{item.title}</a></li>)}</ul>
          {onOpenTeacherPass && <button type="button" onClick={onOpenTeacherPass}>Open teacher access</button>}
        </div>
      </details>
      <a className="cmc-universe-feed__signal" href={current.href} aria-label={`${current.source}: ${current.title}`} data-paused={rotationPaused} data-single={count === 1}>
        <span className="cmc-universe-feed__viewport">
          <span ref={signalText} key={current.id} className="cmc-universe-feed__scroll" aria-hidden="true"
            onAnimationEnd={(event) => { if (event.animationName === 'cmc-feed-scroll' && !rotationPaused && count > 1) setIndex((prev) => (prev + 1) % count); }}>
            <small>{current.source}</small><span>{current.title}</span>
          </span>
        </span>
      </a>
      <button type="button" aria-label="Next activity" onClick={() => setIndex((prev) => (prev + 1) % count)}><ChevronRight size={17} aria-hidden="true" /></button>
      {!reduce && <button type="button" aria-label={paused ? 'Resume activity rotation' : 'Pause activity rotation'} onClick={() => setPaused((prev) => !prev)}>{paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}</button>}
      <button type="button" aria-label="Dismiss Universe Activity" onClick={() => { try { sessionStorage.setItem(SESSION_KEY, '1'); } catch { /* in-memory dismissal */ } setDismissed(true); }}><X size={15} aria-hidden="true" /></button>
    </aside>
  );
});
