import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, Sparkles, X } from 'lucide-react';
import { COMPLETE_EVENT, useProgress } from '../hooks/useProgress';
import { fetchTeasers, type AnnouncementTeaser } from '../lib/announcementTeaser';
import {
  ANNOUNCEMENTS_SYNC_EVENT,
  buildSpotlightDeck,
  bumpSpotlightVisit,
  DRILL_SUBMITTED_SIGNAL,
  isLiveAccomplishmentKind,
  markSpotlightSeen,
  SPOTLIGHT_ROUTES,
  UNIVERSE_STATS_SYNC_EVENT,
  type SessionAccomplishments,
  type SpotlightSlide,
} from '../lib/spotlightFeed';
import {
  chartedSector,
  CLASSROOM_CREATED_SIGNAL,
  fetchUniverseSignal,
  SECTOR_CHARTED_SIGNAL,
  SIGNAL_FRESH_MS,
  type UniverseSignal,
} from '../lib/universeSignals';
import './spotlight-carousel.css';

export { SPOTLIGHT_ROUTES };

const ROTATE_MS = 3000;
const FALLBACK_SYNC_DELAY_MS = 1800;
const REFRESH_MS = 5 * 60_000;
const RETRY_MS = 30_000;
const SUBMIT_THROTTLE_MS = 15_000;

function openSlideTarget(slide: SpotlightSlide, onNavigate: (id: string) => void) {
  if (slide.target.type === 'route') {
    onNavigate(slide.target.id);
    return;
  }
  const href = slide.target.href;
  if (href.startsWith('#')) {
    window.location.hash = href;
    return;
  }
  window.location.assign(href);
}

/** The exhibit syncs live accomplishments, rotates across visits, and can be
 *  moved aside or minimized to keep the Sphere accessible. */
export function SpotlightCarousel({ onNavigate }: { onNavigate: (id: string) => void }) {
  const progress = useProgress();
  const dockRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const positionRef = useRef<HTMLButtonElement>(null);
  // Capture visit & seen snapshot once per mount so the slide list does not
  // reshuffle while a visitor is stepping through dots during this session.
  const [visitHistory] = useState(() => bumpSpotlightVisit());
  const [session, setSession] = useState<SessionAccomplishments>({});
  const [announcements, setAnnouncements] = useState<AnnouncementTeaser[]>([]);
  const [stats, setStats] = useState<UniverseSignal | null>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [seenFreshAch, setSeenFreshAch] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [parked, setParked] = useState(true);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reduce, setReduce] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true,
  );

  const holdFocusRef = useRef(false);
  useEffect(() => {
    holdFocusRef.current = paused || hovered || focused;
  }, [paused, hovered, focused]);

  const seenLiveKeysRef = useRef<Set<string>>(new Set(visitHistory.seenKeys));
  const lastStatsSyncRef = useRef(0);
  const lastTeasersSyncRef = useRef(0);

  const slides = useMemo(
    () =>
      buildSpotlightDeck({
        freshAchievements: progress?.fresh,
        earnedAchievements: progress?.earned,
        streak: progress?.streak,
        horizonCrossings: progress?.horizon.crossings.length,
        session,
        announcements,
        stats,
        history: visitHistory,
      }),
    [progress?.fresh, progress?.earned, progress?.streak, progress?.horizon.crossings.length, session, announcements, stats, visitHistory],
  );

  // Pull attention to a newly unlocked achievement immediately unless the user
  // is currently holding Spotlight (paused, hovered, or focused on a control).
  const newestFreshAch = progress?.fresh?.length ? `ach:${progress.fresh[progress.fresh.length - 1].id}` : null;
  const pullToFreshAch = Boolean(newestFreshAch && newestFreshAch !== seenFreshAch && !paused && !hovered && !focused);

  const resolvedIndex = useMemo(() => {
    if (!slides.length) return 0;
    if (pullToFreshAch && newestFreshAch) {
      const idx = slides.findIndex((item) => item.key === newestFreshAch);
      if (idx >= 0) return idx;
    }
    if (activeKey) {
      const idx = slides.findIndex((item) => item.key === activeKey);
      if (idx >= 0) return idx;
    }
    return 0;
  }, [slides, pullToFreshAch, newestFreshAch, activeKey]);

  const activeSlide = slides[resolvedIndex] ?? slides[0];

  // Preload distinct slide art relative to BASE_URL.
  const imageListKey = useMemo(() => [...new Set(slides.map((s) => s.image))].join('|'), [slides]);
  useEffect(() => {
    if (!imageListKey) return;
    for (const file of imageListKey.split('|')) {
      const image = new Image();
      image.src = `${import.meta.env.BASE_URL}assets/images/${file}`;
    }
  }, [imageListKey]);

  // Persist which slide was displayed so the next visit rotates onto new work.
  useEffect(() => {
    if (!activeSlide) return;
    markSpotlightSeen(activeSlide.key);
    seenLiveKeysRef.current.add(activeSlide.key);
  }, [activeSlide]);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const change = () => setReduce(media?.matches === true);
    media?.addEventListener('change', change);
    return () => media?.removeEventListener('change', change);
  }, []);

  // Listen to live session accomplishment events (charted sectors, created
  // classrooms, completed games/lessons, submitted practice drills) and live
  // feed updates broadcast by TickerBanner.
  useEffect(() => {
    const jumpIfFree = (key: string | null) => {
      if (!holdFocusRef.current) setActiveKey(key);
    };

    const onClassroomCreated = () => {
      setSession((prev) => ({ ...prev, createdClass: true }));
      jumpIfFree('session:classroom-created');
    };

    const onSectorCharted = (event: Event) => {
      const sector = chartedSector((event as CustomEvent<unknown>).detail);
      if (!sector) return;
      setSession((prev) => ({ ...prev, chartedSector: sector }));
      jumpIfFree(`sector:${sector.route}`);
    };

    const onCompleted = (event: Event) => {
      const raw = (event as CustomEvent<{ id?: unknown } | undefined>).detail?.id;
      if (typeof raw !== 'string' || !raw.trim()) return;
      const cleanId = raw.trim().slice(0, 64);
      setSession((prev) => ({ ...prev, completedActivity: cleanId }));
      jumpIfFree(`complete:${cleanId}`);
    };

    const onDrillSubmitted = () => {
      const stamp = Date.now();
      setSession((prev) => ({ ...prev, drillSubmittedAt: stamp }));
      jumpIfFree(`drill:${stamp}`);
    };

    const onStatsSynced = (event: Event) => {
      const detail = (event as CustomEvent<UniverseSignal | null>).detail ?? null;
      lastStatsSyncRef.current = Date.now();
      setStats(detail);
      if (detail && !holdFocusRef.current) {
        const candidateKey = detail.drillsToday > 0
          ? `stats:today:${detail.drillsToday}:${detail.totalDrills ?? ''}`
          : detail.drillsThisWeek && detail.drillsThisWeek > 0
            ? `stats:week:${detail.drillsThisWeek}:${detail.totalDrills ?? ''}`
            : detail.totalDrills && detail.totalDrills > 0
              ? `stats:total:${detail.totalDrills}`
              : null;
        if (candidateKey && !seenLiveKeysRef.current.has(candidateKey)) {
          setActiveKey(candidateKey);
        }
      }
    };

    const onAnnouncementsSynced = (event: Event) => {
      const detail = (event as CustomEvent<AnnouncementTeaser[]>).detail;
      if (!Array.isArray(detail)) return;
      lastTeasersSyncRef.current = Date.now();
      setAnnouncements(detail);
      const newest = detail[0];
      if (newest && !holdFocusRef.current && !seenLiveKeysRef.current.has(`post:${newest.id}`)) {
        setActiveKey(`post:${newest.id}`);
      }
    };

    window.addEventListener(CLASSROOM_CREATED_SIGNAL, onClassroomCreated);
    window.addEventListener(SECTOR_CHARTED_SIGNAL, onSectorCharted);
    window.addEventListener(COMPLETE_EVENT, onCompleted);
    window.addEventListener(DRILL_SUBMITTED_SIGNAL, onDrillSubmitted);
    window.addEventListener(UNIVERSE_STATS_SYNC_EVENT, onStatsSynced);
    window.addEventListener(ANNOUNCEMENTS_SYNC_EVENT, onAnnouncementsSynced);
    return () => {
      window.removeEventListener(CLASSROOM_CREATED_SIGNAL, onClassroomCreated);
      window.removeEventListener(SECTOR_CHARTED_SIGNAL, onSectorCharted);
      window.removeEventListener(COMPLETE_EVENT, onCompleted);
      window.removeEventListener(DRILL_SUBMITTED_SIGNAL, onDrillSubmitted);
      window.removeEventListener(UNIVERSE_STATS_SYNC_EVENT, onStatsSynced);
      window.removeEventListener(ANNOUNCEMENTS_SYNC_EVENT, onAnnouncementsSynced);
    };
  }, []);

  // Fallback periodic sync when TickerBanner is dismissed or mounted separately,
  // avoiding duplicate Firestore requests whenever TickerBanner already synced.
  useEffect(() => {
    if (typeof fetch !== 'function') return;
    const abort = new AbortController();
    let timer: number | undefined;
    let inFlight = false;
    let lastAttemptAt = 0;

    function schedule(delay: number) {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(() => syncIfStale(true, 0), delay);
    }

    function syncIfStale(includeTeasers = false, minGapMs = REFRESH_MS) {
      if (abort.signal.aborted || document.hidden || inFlight) return;
      const now = Date.now();
      if (now - lastAttemptAt < minGapMs) return;
      const needStats = now - lastStatsSyncRef.current >= REFRESH_MS - 10_000;
      const needTeasers = includeTeasers && now - lastTeasersSyncRef.current >= REFRESH_MS - 10_000;
      if (!needStats && !needTeasers) {
        schedule(REFRESH_MS);
        return;
      }
      inFlight = true;
      lastAttemptAt = now;
      setStats((current) => (current && now - current.updatedAt <= SIGNAL_FRESH_MS ? current : null));

      const tasks: Promise<void>[] = [];
      let hadError = false;
      if (needTeasers) {
        tasks.push(
          Promise.resolve(fetchTeasers(2, abort.signal))
            .then((data) => {
              if (abort.signal.aborted || !Array.isArray(data)) return;
              lastTeasersSyncRef.current = Date.now();
              setAnnouncements(data);
              const newest = data[0];
              if (newest && !holdFocusRef.current && !seenLiveKeysRef.current.has(`post:${newest.id}`)) {
                setActiveKey(`post:${newest.id}`);
              }
            })
            .catch(() => { hadError = true; }),
        );
      }
      if (needStats) {
        tasks.push(
          Promise.resolve(fetchUniverseSignal(abort.signal))
            .then((data) => {
              if (abort.signal.aborted) return;
              lastStatsSyncRef.current = Date.now();
              setStats(data ?? null);
              if (data && !holdFocusRef.current) {
                const candidateKey = data.drillsToday > 0
                  ? `stats:today:${data.drillsToday}:${data.totalDrills ?? ''}`
                  : data.drillsThisWeek && data.drillsThisWeek > 0
                    ? `stats:week:${data.drillsThisWeek}:${data.totalDrills ?? ''}`
                    : data.totalDrills && data.totalDrills > 0
                      ? `stats:total:${data.totalDrills}`
                      : null;
                if (candidateKey && !seenLiveKeysRef.current.has(candidateKey)) {
                  setActiveKey(candidateKey);
                }
              }
            })
            .catch(() => { hadError = true; }),
        );
      }
      void Promise.all(tasks).finally(() => {
        inFlight = false;
        if (!abort.signal.aborted) schedule(hadError ? RETRY_MS : REFRESH_MS);
      });
    }

    const onVisibility = () => syncIfStale(true, SUBMIT_THROTTLE_MS);
    const onOnline = () => syncIfStale(true, 0);
    const onDrill = () => syncIfStale(false, SUBMIT_THROTTLE_MS);

    schedule(FALLBACK_SYNC_DELAY_MS);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);
    window.addEventListener(DRILL_SUBMITTED_SIGNAL, onDrill);
    return () => {
      abort.abort();
      if (timer !== undefined) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
      window.removeEventListener(DRILL_SUBMITTED_SIGNAL, onDrill);
    };
  }, []);

  // Auto-advance rotation across the dynamic deck.
  useEffect(() => {
    if (paused || hovered || focused || reduce || slides.length < 2) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      if (newestFreshAch) setSeenFreshAch(newestFreshAch);
      setActiveKey((currentKey) => {
        const currentIdx = currentKey ? slides.findIndex((item) => item.key === currentKey) : 0;
        const safeIdx = currentIdx >= 0 ? currentIdx : 0;
        return slides[(safeIdx + 1) % slides.length].key;
      });
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [paused, hovered, focused, reduce, slides, newestFreshAch]);

  if (!slides.length || !activeSlide) return null;

  const selectIndex = (nextIndex: number) => {
    if (newestFreshAch) setSeenFreshAch(newestFreshAch);
    const normalized = ((nextIndex % slides.length) + slides.length) % slides.length;
    setActiveKey(slides[normalized].key);
  };
  const move = (delta: number) => selectIndex(resolvedIndex + delta);
  const returnToDock = () => {
    setParked(true);
    if (window.matchMedia?.('(max-width: 620px)').matches) {
      setExpanded(false);
      requestAnimationFrame(() => dockRef.current?.focus());
    } else {
      requestAnimationFrame(() => positionRef.current?.focus());
    }
  };
  const hasLiveAccent = activeSlide.fresh && (isLiveAccomplishmentKind(activeSlide.kind) || activeSlide.kind === 'release');

  return (
    <>
      <div className={`cmc-spotlight-veil ${expanded && !parked ? 'cmc-spotlight-veil--visible' : ''}`} aria-hidden="true" />
      <aside
        className={`cmc-spotlight ${expanded && !parked ? 'cmc-spotlight--centered' : 'cmc-spotlight--parked'}`}
        aria-label="CMC Spotlight"
        aria-roledescription="carousel"
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !parked) {
            event.stopPropagation();
            returnToDock();
          }
        }}
        onMouseEnter={() => {
          setHovered(true);
          if (!activeKey) setActiveKey(activeSlide.key);
        }}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => {
          setFocused(true);
          if (!activeKey) setActiveKey(activeSlide.key);
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
        }}
      >
        {!expanded ? (
          <button
            ref={dockRef}
            className="cmc-spotlight__dock"
            type="button"
            onClick={() => {
              setExpanded(true);
              if (window.matchMedia?.('(max-width: 620px)').matches) setParked(false);
              requestAnimationFrame(() => closeRef.current?.focus());
            }}
            aria-expanded="false"
          >
            <span className={`cmc-spotlight__spark ${hasLiveAccent ? 'cmc-spotlight__spark--fresh' : ''}`}>
              <Sparkles size={16} aria-hidden="true" />
            </span>
            <span className="cmc-spotlight__dock-copy">
              <small>
                CMC SPOTLIGHT
                {hasLiveAccent && <span className="cmc-spotlight__dock-tag"> · {activeSlide.eyebrow}</span>}
              </small>
              <strong>{activeSlide.title}</strong>
            </span>
            <span className="cmc-spotlight__discover">
              Discover <ArrowUpRight size={14} aria-hidden="true" />
            </span>
          </button>
        ) : (
          <div id="cmc-spotlight-panel" className="cmc-spotlight__panel">
            <svg className="cmc-spotlight__frame" viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <defs>
                <linearGradient id="spotlight-frame-gradient" x1="0" y1="0" x2="1" y2="1">
                  <stop stopColor="#a7f4ff" />
                  <stop offset=".45" stopColor="#55bff4" />
                  <stop offset=".72" stopColor="#b899ff" />
                  <stop offset="1" stopColor="#8cecff" />
                </linearGradient>
              </defs>
              <polygon
                points="25,1 975,1 999,25 999,95 985,115 985,285 999,305 999,375 975,399 25,399 1,375 1,305 15,285 15,115 1,95 1,25"
                fill="none"
                stroke="url(#spotlight-frame-gradient)"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <img
              className="cmc-spotlight__art"
              src={`${import.meta.env.BASE_URL}assets/images/${activeSlide.image}`}
              alt=""
              aria-hidden="true"
            />
            <div className="cmc-spotlight__art-shade" aria-hidden="true" />
            <div className="cmc-spotlight__header">
              <span><i aria-hidden="true" /> CMC SPOTLIGHT</span>
              <span>
                {String(resolvedIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
              </span>
              <button
                ref={positionRef}
                className="cmc-spotlight__position"
                type="button"
                aria-pressed={!parked}
                onClick={() => {
                  if (!parked && window.matchMedia?.('(max-width: 620px)').matches) returnToDock();
                  else setParked((value) => !value);
                }}
              >
                {parked ? 'Center spotlight' : 'Move aside'}
              </button>
              <button
                ref={closeRef}
                type="button"
                aria-label={parked ? 'Minimize Spotlight' : 'Return Spotlight to dock'}
                onClick={() => {
                  if (!parked) returnToDock();
                  else {
                    setExpanded(false);
                    requestAnimationFrame(() => dockRef.current?.focus());
                  }
                }}
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
            <div
              className="cmc-spotlight__slide"
              role="group"
              aria-roledescription="slide"
              aria-label={`${resolvedIndex + 1} of ${slides.length}`}
              aria-live={paused || hovered || focused || reduce ? 'polite' : 'off'}
            >
              <div className="cmc-spotlight__copy">
                <span className={`cmc-spotlight__eyebrow ${hasLiveAccent ? 'cmc-spotlight__eyebrow--fresh' : ''}`}>
                  <i aria-hidden="true" /> {activeSlide.eyebrow}
                </span>
                <h2>{activeSlide.title}</h2>
                <p>{activeSlide.blurb}</p>
                <button
                  className="cmc-spotlight__cta"
                  type="button"
                  onClick={() => openSlideTarget(activeSlide, onNavigate)}
                >
                  {activeSlide.ctaLabel} <ArrowUpRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="cmc-spotlight__controls">
              <button type="button" aria-label="Previous spotlight" onClick={() => move(-1)}>
                <ChevronLeft size={17} aria-hidden="true" />
              </button>
              <div className="cmc-spotlight__dots" role="group" aria-label="Choose spotlight">
                {slides.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Show ${item.title}`}
                    aria-pressed={i === resolvedIndex}
                    onClick={() => selectIndex(i)}
                  >
                    <span />
                  </button>
                ))}
              </div>
              <button type="button" aria-label="Next spotlight" onClick={() => move(1)}>
                <ChevronRight size={17} aria-hidden="true" />
              </button>
              {!reduce && (
                <button
                  type="button"
                  aria-label={paused ? 'Resume spotlight rotation' : 'Pause spotlight rotation'}
                  onClick={() => {
                    if (!paused && !activeKey) setActiveKey(activeSlide.key);
                    setPaused((value) => !value);
                  }}
                >
                  {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
                </button>
              )}
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
