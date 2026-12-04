import { memo, useEffect, useRef, useState } from 'react';
import { Activity, ChevronRight, Pause, Play, X } from 'lucide-react';
import { TICKER_HIGHLIGHTS } from '../data/tickerHighlights';
import { fetchTeasers, type AnnouncementTeaser } from '../lib/announcementTeaser';
import { chartedSector, CLASSROOM_CREATED_SIGNAL, fetchUniverseSignal, SECTOR_CHARTED_SIGNAL, SIGNAL_FRESH_MS, type UniverseSignal } from '../lib/universeSignals';
import './universe-activity.css';

const REFRESH_MS = 5 * 60_000;
const SESSION_KEY = 'cmc-ticker-dismissed';
const fmt = new Intl.NumberFormat();
interface Signal { id: string; source: string; title: string; href: string }

export const TickerBanner = memo(function TickerBanner({ onOpenTeacherPass }: { onOpenTeacherPass?: () => void }) {
  const [createdClass, setCreatedClass] = useState(false);
  const [discovery, setDiscovery] = useState<ReturnType<typeof chartedSector>>(null);
  const [stats, setStats] = useState<UniverseSignal | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementTeaser[]>([]);
  const [index, setIndex] = useState(0);
  const tickerTrack = useRef<HTMLDivElement>(null);
  const tickerGroup = useRef<HTMLDivElement>(null);
  const [activityStatus, setActivityStatus] = useState<'loading' | 'available' | 'unavailable'>('loading');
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
      void fetchUniverseSignal(abort.signal).then((data) => {
        if (!abort.signal.aborted) { setStats(data); setActivityStatus(data ? 'available' : 'unavailable'); }
      }).catch(() => { if (!abort.signal.aborted) { setStats(null); setActivityStatus('unavailable'); } });
      void fetchTeasers(2, abort.signal).then((data) => { if (!abort.signal.aborted) setAnnouncements(data); }).catch(() => {});
    }
    const first = window.setTimeout(refresh, 750);
    const interval = window.setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => { abort.abort(); window.clearTimeout(first); window.clearInterval(interval); document.removeEventListener('visibilitychange', refresh); };
  }, [dismissed]);

  const signals: Signal[] = [];
  if (discovery) signals.push({ id: 'my-discovery', source: 'This session', title: `${discovery.name} charted in this session`, href: `#${discovery.route}` });
  if (createdClass) signals.push({ id: 'my-class', source: 'This session', title: 'A classroom was created in this session', href: '#live-results' });
  for (const post of announcements) {
    signals.push({ id: `post-${post.id}`, source: 'Public dispatch', title: post.title, href: `./?post=${encodeURIComponent(post.id)}#announcements` });
  }
  if (stats) {
    signals.push(
      { id: 'missions', source: 'Network activity', title: `${fmt.format(stats.drillsToday)} recorded practice ${stats.drillsToday === 1 ? 'submission' : 'submissions'} today`, href: '#toefl-junior-assessments' },
      { id: 'assignments', source: 'Network activity', title: `${fmt.format(stats.assignmentsWeek)} public assignment ${stats.assignmentsWeek === 1 ? 'submission' : 'submissions'} in the last 7 days`, href: '#live-results' },
    );
  }
  if (activityStatus === 'unavailable') signals.push({ id: 'activity-unavailable', source: 'Network activity', title: 'Activity totals temporarily unavailable', href: '#live-results' });
  // No public teacher leaderboard is inferred from student names or unverified class IDs.
  signals.push({ id: 'teacher-ranking-unavailable', source: 'Teacher activity', title: 'Teacher rankings not available yet', href: '#live-results' });
  for (const item of TICKER_HIGHLIGHTS) signals.push({ id: item.id, source: 'Featured dispatch', title: item.title, href: item.href });
  const rotationPaused = paused || hovered || focused || expanded || reduce;
  const count = signals.length;
  const ordered = signals.slice(index % count).concat(signals.slice(0, index % count));
  const signalKey = ordered.map((item) => item.id + ':' + item.title).join('|');
  useEffect(() => {
    const track = tickerTrack.current, group = tickerGroup.current;
    if (!track || !group) return;
    // Move one complete, duplicated group at a steady readable pace.
    const measure = () => track.style.setProperty('--signal-duration', `${Math.max(20, group.scrollWidth / 45)}s`);
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(group);
    window.addEventListener('resize', measure);
    return () => { observer?.disconnect(); window.removeEventListener('resize', measure); };
  }, [signalKey, dismissed]);

  if (dismissed) return null;
  return (
    <aside aria-label="Live activity ticker" className="cmc-universe-feed fixed inset-x-0 bottom-0 pb-[env(safe-area-inset-bottom)]"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      <details onKeyDown={(event) => { if (event.key === 'Escape' && event.currentTarget.open) { event.currentTarget.open = false; event.currentTarget.querySelector('summary')?.focus(); } }} onToggle={(event) => setExpanded(event.currentTarget.open)}>
        <summary aria-label="Universe Activity" title="Show all universe activity"><Activity size={15} aria-hidden="true" /><span>Universe<span className="cmc-universe-feed__long-label"> Activity</span></span></summary>
        <div className="cmc-universe-feed__tray">
          <h2>Universe Activity</h2>
          <p>Public dispatches and aggregate recorded activity. Private test results are not shown. Teacher rankings require verified sharing and classroom attribution.</p>
          <ul>{signals.map((item) => <li key={item.id}><a href={item.href}><small>{item.source}</small>{item.title}</a></li>)}</ul>
          {onOpenTeacherPass && <button type="button" onClick={onOpenTeacherPass}>Open teacher access</button>}
        </div>
      </details>
      <div className="cmc-universe-feed__viewport" data-paused={rotationPaused} aria-label="Activity messages">
        <div ref={tickerTrack} key={signalKey} className="cmc-universe-feed__scroll">
          <div ref={tickerGroup} className="cmc-universe-feed__group">
            {ordered.map((item) => <a className="cmc-universe-feed__signal" key={item.id} href={item.href}><small>{item.source}</small><span>{item.title}</span></a>)}
          </div>
          <div className="cmc-universe-feed__group cmc-universe-feed__group--duplicate" aria-hidden="true">
            {ordered.map((item) => <a className="cmc-universe-feed__signal" key={item.id} href={item.href} tabIndex={-1}><small>{item.source}</small><span>{item.title}</span></a>)}
          </div>
        </div>
      </div>
      <button type="button" aria-label="Next activity" onClick={() => setIndex((prev) => (prev + 1) % count)}><ChevronRight size={17} aria-hidden="true" /></button>
      {!reduce && <button type="button" aria-label={paused ? 'Resume activity rotation' : 'Pause activity rotation'} onClick={() => setPaused((prev) => !prev)}>{paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}</button>}
      <button type="button" aria-label="Dismiss Universe Activity" onClick={() => { try { sessionStorage.setItem(SESSION_KEY, '1'); } catch { /* in-memory dismissal */ } setDismissed(true); }}><X size={15} aria-hidden="true" /></button>
    </aside>
  );
});
