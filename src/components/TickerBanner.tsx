import { memo, useEffect, useRef, useState } from 'react';
import { Activity, ChevronRight, Pause, Play, X } from 'lucide-react';
import { TICKER_HIGHLIGHTS } from '../data/tickerHighlights';
import { correctKnownTitleTypos } from '../lib/correctKnownTitleTypos';
import { fetchTeasers, type AnnouncementTeaser } from '../lib/announcementTeaser';
import { ANNOUNCEMENTS_SYNC_EVENT, UNIVERSE_STATS_SYNC_EVENT } from '../lib/spotlightFeed';
import { chartedSector, CLASSROOM_CREATED_SIGNAL, fetchUniverseSignal, SECTOR_CHARTED_SIGNAL, SIGNAL_FRESH_MS, type UniverseSignal } from '../lib/universeSignals';
import './universe-activity.css';

const REFRESH_MS = 5 * 60_000;
const RETRY_MS = 30_000;
const SUBMIT_THROTTLE_MS = 15_000;
const DRILL_SUBMITTED_SIGNAL = 'cmc-drill-submitted';
const SESSION_KEY = 'cmc-ticker-dismissed';
const fmt = new Intl.NumberFormat();

interface Signal {
  id: string;
  source: string;
  title: string;
  href: string;
  statValue?: string;
  statLabel?: string;
}

function statSignal(id: string, value: number, singular: string, plural: string, suffix: string, href: string): Signal {
  const statValue = fmt.format(value);
  const statLabel = `${value === 1 ? singular : plural} ${suffix}`.trim();
  return { id, source: 'Network activity', title: `${statValue} ${statLabel}`, href, statValue, statLabel };
}

function renderSignalTitle(item: Signal) {
  if (item.statValue !== undefined && item.statLabel !== undefined) {
    return <span><strong className="cmc-universe-feed__stat">{item.statValue}</strong> {correctKnownTitleTypos(item.statLabel)}</span>;
  }
  return <span>{correctKnownTitleTypos(item.title)}</span>;
}

function formatRollupAge(updatedAt: number, now: number): string {
  const mins = Math.max(0, Math.floor((now - updatedAt) / 60_000));
  if (mins < 1) return 'Rollup updated just now';
  return `Rollup updated ${mins} min ago`;
}

export const TickerBanner = memo(function TickerBanner({ onOpenTeacherPass }: { onOpenTeacherPass?: () => void }) {
  const [createdClass, setCreatedClass] = useState(false);
  const [discovery, setDiscovery] = useState<ReturnType<typeof chartedSector>>(null);
  const [stats, setStats] = useState<UniverseSignal | null>(null);
  const [statsCheckedAt, setStatsCheckedAt] = useState<number>(0);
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
    if (!expanded) return;
    const timer = window.setInterval(() => setStatsCheckedAt(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [expanded]);

  useEffect(() => {
    if (dismissed) return;
    const abort = new AbortController();
    let timer: number | undefined;
    let nextStatsAt = 0;
    let lastStatsAt = 0;
    let nextTeasersAt = 0;
    let statsInFlight = false;

    function schedule(delay: number) {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(() => refreshStats(true, 0), delay);
    }

    function refreshTeasers(now: number) {
      if (now < nextTeasersAt) return;
      nextTeasersAt = now + REFRESH_MS;
      void fetchTeasers(2, abort.signal)
        .then((data) => {
          if (abort.signal.aborted) return;
          setAnnouncements(data);
          window.dispatchEvent(new CustomEvent(ANNOUNCEMENTS_SYNC_EVENT, { detail: data }));
        })
        .catch(() => { nextTeasersAt = Date.now() + RETRY_MS; });
    }

    function refreshStats(includeTeasers = false, minGapMs?: number) {
      if (abort.signal.aborted || document.hidden || statsInFlight) return;
      const now = Date.now();
      if (minGapMs !== undefined ? now - lastStatsAt < minGapMs : now < nextStatsAt) return;
      statsInFlight = true;
      lastStatsAt = now;
      setStats((current) => current && now - current.updatedAt <= SIGNAL_FRESH_MS ? current : null);
      if (includeTeasers) refreshTeasers(now);
      void fetchUniverseSignal(abort.signal)
        .then((data) => {
          if (abort.signal.aborted) return;
          setStats(data);
          setStatsCheckedAt(Date.now());
          setActivityStatus(data ? 'available' : 'unavailable');
          window.dispatchEvent(new CustomEvent(UNIVERSE_STATS_SYNC_EVENT, { detail: data }));
          const delay = data ? REFRESH_MS : RETRY_MS;
          nextStatsAt = Date.now() + delay;
          schedule(delay);
        })
        .catch(() => {
          if (abort.signal.aborted) return;
          setStats(null);
          setActivityStatus('unavailable');
          nextStatsAt = Date.now() + RETRY_MS;
          schedule(RETRY_MS);
        })
        .finally(() => { statsInFlight = false; });
    }

    const onVisibility = () => refreshStats(true);
    const onOnline = () => refreshStats(true, 0);
    const onSubmitted = () => refreshStats(false, SUBMIT_THROTTLE_MS);

    schedule(750);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);
    window.addEventListener(DRILL_SUBMITTED_SIGNAL, onSubmitted);
    return () => {
      abort.abort();
      if (timer !== undefined) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
      window.removeEventListener(DRILL_SUBMITTED_SIGNAL, onSubmitted);
    };
  }, [dismissed]);

  const signals: Signal[] = [];
  if (discovery) signals.push({ id: 'my-discovery', source: 'This session', title: `${discovery.name} charted in this session`, href: `#${discovery.route}` });
  if (createdClass) signals.push({ id: 'my-class', source: 'This session', title: 'A classroom was created in this session', href: '#live-results' });
  if (stats) {
    const todayItem = statSignal('missions', stats.drillsToday, 'recorded practice submission', 'recorded practice submissions', 'today', '#toefl-junior-assessments');
    const weekItem = stats.drillsThisWeek !== undefined
      ? statSignal('missions-week', stats.drillsThisWeek, 'recorded practice submission', 'recorded practice submissions', 'in the last 7 days', '#toefl-junior-assessments')
      : null;
    const totalItem = stats.totalDrills !== undefined
      ? statSignal('missions-total', stats.totalDrills, 'total recorded public submission', 'total recorded public submissions', '', '#live-results')
      : null;
    const assignmentsItem = statSignal('assignments', stats.assignmentsWeek, 'public assignment submission', 'public assignment submissions', 'in the last 7 days', '#live-results');
    if (stats.drillsToday > 0) {
      signals.push(todayItem);
      if (weekItem) signals.push(weekItem);
      if (totalItem) signals.push(totalItem);
    } else {
      if (weekItem) signals.push(weekItem);
      if (totalItem) signals.push(totalItem);
      signals.push(todayItem);
    }
    signals.push(assignmentsItem);
  }
  if (activityStatus === 'unavailable') signals.push({ id: 'activity-unavailable', source: 'Network activity', title: 'Activity totals temporarily unavailable', href: '#live-results' });
  for (const post of announcements) {
    signals.push({ id: `post-${post.id}`, source: 'Public dispatch', title: post.title, href: `./?post=${encodeURIComponent(post.id)}#announcements` });
  }
  for (const item of TICKER_HIGHLIGHTS) signals.push({ id: item.id, source: 'Featured dispatch', title: item.title, href: item.href });
  // No public teacher leaderboard is inferred from student names or unverified class IDs.
  signals.push({ id: 'teacher-ranking-unavailable', source: 'Teacher activity', title: 'Teacher rankings not available yet', href: '#live-results' });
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
      <details
        onKeyDown={(event) => { if (event.key === 'Escape' && event.currentTarget.open) { event.currentTarget.open = false; event.currentTarget.querySelector('summary')?.focus(); } }}
        onToggle={(event) => {
          const open = event.currentTarget.open;
          setExpanded(open);
          if (open) setStatsCheckedAt(Date.now());
        }}
      >
        <summary aria-label="Universe Activity" title="Show all universe activity"><Activity size={15} aria-hidden="true" /><span>Universe<span className="cmc-universe-feed__long-label"> Activity</span></span></summary>
        <div className="cmc-universe-feed__tray">
          <h2>Universe Activity</h2>
          <p>Public dispatches and aggregate recorded activity. Private test results are not shown. Teacher rankings require verified sharing and classroom attribution.</p>
          {stats && (
            <div className="cmc-universe-feed__summary" aria-label="Activity summary">
              {stats.drillsThisWeek !== undefined && (
                <div><strong>{fmt.format(stats.drillsThisWeek)}</strong><small>Practice (7d)</small></div>
              )}
              {stats.totalDrills !== undefined && (
                <div><strong>{fmt.format(stats.totalDrills)}</strong><small>All-time public</small></div>
              )}
              <div><strong>{fmt.format(stats.drillsToday)}</strong><small>Practice today</small></div>
              <div><strong>{fmt.format(stats.assignmentsWeek)}</strong><small>Assignments (7d)</small></div>
              <p className="cmc-universe-feed__freshness">{formatRollupAge(stats.updatedAt, statsCheckedAt || stats.updatedAt)}</p>
            </div>
          )}
          <ul>{signals.map((item) => <li key={item.id}><a href={item.href}><small>{item.source}</small>{renderSignalTitle(item)}</a></li>)}</ul>
          {onOpenTeacherPass && <button type="button" onClick={onOpenTeacherPass}>Open teacher access</button>}
        </div>
      </details>
      <div className="cmc-universe-feed__viewport" data-paused={rotationPaused} aria-label="Activity messages">
        <div ref={tickerTrack} key={signalKey} className="cmc-universe-feed__scroll">
          <div ref={tickerGroup} className="cmc-universe-feed__group">
            {ordered.map((item) => <a className="cmc-universe-feed__signal" key={item.id} href={item.href}><small>{item.source}</small>{renderSignalTitle(item)}</a>)}
          </div>
          <div className="cmc-universe-feed__group cmc-universe-feed__group--duplicate" aria-hidden="true">
            {ordered.map((item) => <a className="cmc-universe-feed__signal" key={item.id} href={item.href} tabIndex={-1}><small>{item.source}</small>{renderSignalTitle(item)}</a>)}
          </div>
        </div>
      </div>
      <button type="button" aria-label="Next activity" onClick={() => setIndex((prev) => (prev + 1) % count)}><ChevronRight size={17} aria-hidden="true" /></button>
      {!reduce && <button type="button" aria-label={paused ? 'Resume activity rotation' : 'Pause activity rotation'} onClick={() => setPaused((prev) => !prev)}>{paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}</button>}
      <button type="button" aria-label="Dismiss Universe Activity" onClick={() => { try { sessionStorage.setItem(SESSION_KEY, '1'); } catch { /* in-memory dismissal */ } setDismissed(true); }}><X size={15} aria-hidden="true" /></button>
    </aside>
  );
});
