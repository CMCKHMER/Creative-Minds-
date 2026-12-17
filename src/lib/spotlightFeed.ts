/*
 * Dynamic accomplishment feed for the home-page CMC Spotlight carousel.
 *
 * Syncs real, verifiable accomplishments — newly unlocked learner achievements,
 * session actions (charted sphere sectors, created classrooms, completed drills),
 * live public announcements, aggregate Firestore submission rollups, and newly
 * shipped platform releases from TICKER_HIGHLIGHTS — alongside rotated core
 * destination slides so returning visitors do not always see the same exhibit.
 *
 * Never invents student names, fictitious activity counts, or fake awards.
 */
import { TICKER_HIGHLIGHTS, type TickerHighlight } from '../data/tickerHighlights';
import { correctKnownTitleTypos } from './correctKnownTitleTypos';
import { teaserAge, type AnnouncementTeaser } from './announcementTeaser';
import type { Achievement } from './progress';
import { findPage, KHMER_SUBJECT_PAGES } from './sitePages';
import type { UniverseSignal } from './universeSignals';

export const SPOTLIGHT_ROUTES = ['teacher-tools', 'toefl-ibt-mock', 'library', 'brain-lounge'] as const;
export const SPOTLIGHT_HISTORY_KEY = 'cmc-spotlight-history-v1';
export const UNIVERSE_STATS_SYNC_EVENT = 'cmc-universe-stats-updated';
export const ANNOUNCEMENTS_SYNC_EVENT = 'cmc-announcements-updated';
export const DRILL_SUBMITTED_SIGNAL = 'cmc-drill-submitted';

const MAX_SEEN_KEYS = 48;
const DEFAULT_MAX_SLIDES = 8;
const fmt = new Intl.NumberFormat();

export type SpotlightKind =
  | 'fresh-achievement'
  | 'session'
  | 'achievement'
  | 'announcement'
  | 'milestone'
  | 'release'
  | 'core';

export type SpotlightTarget =
  | { readonly type: 'route'; readonly id: string }
  | { readonly type: 'href'; readonly href: string };

export interface SpotlightSlide {
  readonly id: string;
  /** Stable key used to recognize new vs. already-seen accomplishments. */
  readonly key: string;
  readonly kind: SpotlightKind;
  readonly eyebrow: string;
  readonly title: string;
  readonly blurb: string;
  /** Filename inside `public/assets/images/`. */
  readonly image: string;
  readonly ctaLabel: string;
  readonly target: SpotlightTarget;
  /** Highlighted when newly earned, happened this session, or unseen on this device. */
  readonly fresh: boolean;
}

export interface SpotlightHistory {
  readonly visit: number;
  readonly lastKey: string;
  readonly seenKeys: readonly string[];
}

export interface SessionAccomplishments {
  readonly createdClass?: boolean;
  readonly chartedSector?: { readonly route: string; readonly name: string } | null;
  readonly drillSubmittedAt?: number;
  readonly completedActivity?: string | null;
}

export interface SpotlightFeedInput {
  readonly freshAchievements?: readonly Achievement[];
  readonly earnedAchievements?: readonly Achievement[];
  readonly streak?: number;
  readonly horizonCrossings?: number;
  readonly session?: SessionAccomplishments;
  readonly announcements?: readonly AnnouncementTeaser[];
  readonly stats?: UniverseSignal | null;
  readonly highlights?: readonly TickerHighlight[];
  readonly history?: SpotlightHistory;
  readonly maxSlides?: number;
  readonly now?: number;
}

const CORE_PRESENTATIONS: Readonly<Record<(typeof SPOTLIGHT_ROUTES)[number], { label: string; image: string }>> = {
  'teacher-tools': { label: 'CLASSROOM TOOLS', image: 'spotlight-teacher.webp' },
  'toefl-ibt-mock': { label: 'ASSESSMENT', image: 'spotlight-toefl.webp' },
  'library': { label: 'READING ROOM', image: 'spotlight-reading.webp' },
  'brain-lounge': { label: 'BRAIN LOUNGE', image: 'spotlight-lounge.webp' },
};

const SUBJECT_ROUTE_BY_FILE: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(KHMER_SUBJECT_PAGES).map(([route, info]) => {
    const file = info.href.slice(info.href.indexOf('subjects/'));
    return [file, route];
  }),
);

export function defaultSpotlightHistory(): SpotlightHistory {
  return { visit: 0, lastKey: '', seenKeys: [] };
}

export function readSpotlightHistory(): SpotlightHistory {
  if (typeof window === 'undefined') return defaultSpotlightHistory();
  try {
    const raw = window.localStorage.getItem(SPOTLIGHT_HISTORY_KEY);
    if (!raw) return defaultSpotlightHistory();
    const parsed = JSON.parse(raw) as { visit?: unknown; lastKey?: unknown; seenKeys?: unknown } | null;
    const visit = typeof parsed?.visit === 'number' && Number.isInteger(parsed.visit) && parsed.visit >= 0 ? parsed.visit : 0;
    const lastKey = typeof parsed?.lastKey === 'string' ? parsed.lastKey : '';
    const seenKeys = Array.isArray(parsed?.seenKeys)
      ? parsed.seenKeys.filter((item): item is string => typeof item === 'string' && item.length > 0).slice(-MAX_SEEN_KEYS)
      : [];
    return { visit, lastKey, seenKeys };
  } catch {
    return defaultSpotlightHistory();
  }
}

export function writeSpotlightHistory(history: SpotlightHistory): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SPOTLIGHT_HISTORY_KEY, JSON.stringify({
      visit: history.visit,
      lastKey: history.lastKey,
      seenKeys: history.seenKeys.slice(-MAX_SEEN_KEYS),
    }));
  } catch {
    /* private mode or storage disabled */
  }
}

export function bumpSpotlightVisit(): SpotlightHistory {
  const prev = readSpotlightHistory();
  const next: SpotlightHistory = {
    visit: prev.visit + 1,
    lastKey: prev.lastKey,
    seenKeys: prev.seenKeys,
  };
  writeSpotlightHistory(next);
  return next;
}

export function markSpotlightSeen(key: string): void {
  if (!key) return;
  const prev = readSpotlightHistory();
  const deduped = prev.seenKeys.filter((item) => item !== key);
  deduped.push(key);
  writeSpotlightHistory({
    visit: prev.visit,
    lastKey: key,
    seenKeys: deduped.slice(-MAX_SEEN_KEYS),
  });
}

function rotate<T>(items: readonly T[], offset: number): T[] {
  if (items.length <= 1) return [...items];
  const shift = ((offset % items.length) + items.length) % items.length;
  return items.slice(shift).concat(items.slice(0, shift));
}

function targetForHref(href: string): SpotlightTarget {
  if (href.startsWith('./subjects/')) {
    const rel = href.slice(2).split(/[?#]/)[0];
    const khmerRoute = SUBJECT_ROUTE_BY_FILE[rel];
    if (khmerRoute && !href.includes('#') && !href.includes('?')) {
      return { type: 'route', id: khmerRoute };
    }
  }
  if (href.startsWith('#') && !href.includes('/')) {
    const route = href.slice(1);
    if (findPage(route)?.id === route) return { type: 'route', id: route };
  }
  return { type: 'href', href };
}

function imageForHighlight(item: TickerHighlight): string {
  if (item.image) return item.image;
  const href = item.href.toLowerCase();
  if (href.includes('cambodia') || href.includes('angkor') || href.includes('phnom-penh') || href.includes('origins') || href.includes('khmer')) {
    return 'history-horizon.webp';
  }
  if (href.includes('science')) return 'science-observatory.jpg';
  if (href.includes('math') || href.includes('reason-lab')) return 'math-horizon.webp';
  if (href.includes('library')) return 'spotlight-reading.webp';
  if (href.includes('toefl') || href.includes('biweek')) return 'spotlight-toefl.webp';
  if (href.includes('gep') || href.includes('teacher')) return 'spotlight-teacher.webp';
  return 'spotlight-lounge.webp';
}

function formatActivityName(raw: string): string {
  return raw
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .slice(0, 44);
}

function achievementImage(achievement: Achievement): string {
  if (achievement.id === 'horizon-pathfinder') return 'science-observatory.jpg';
  if (achievement.icon === 'book') return 'spotlight-reading.webp';
  if (achievement.icon === 'flame') return 'spotlight-toefl.webp';
  if (achievement.icon === 'trophy' || achievement.icon === 'rocket') return 'math-horizon.webp';
  return 'spotlight-lounge.webp';
}

function achievementTarget(achievement: Achievement): SpotlightTarget {
  if (achievement.id === 'horizon-pathfinder') return { type: 'route', id: 'event-horizon' };
  if (achievement.icon === 'book') return { type: 'route', id: 'library' };
  return { type: 'route', id: 'brain-lounge' };
}

/**
 * Builds an ordered, deduplicated Spotlight deck that prioritizes newly synced
 * accomplishments (personal achievements, session actions, fresh announcements,
 * real aggregate submission milestones, and newly shipped features) while
 * rotating unseen/previously-seen items across visits.
 */
export function buildSpotlightDeck(input: SpotlightFeedInput = {}): SpotlightSlide[] {
  const {
    freshAchievements = [],
    earnedAchievements = [],
    streak = 0,
    horizonCrossings = 0,
    session = {},
    announcements = [],
    stats = null,
    highlights = TICKER_HIGHLIGHTS,
    history = defaultSpotlightHistory(),
    maxSlides = DEFAULT_MAX_SLIDES,
    now = Date.now(),
  } = input;

  const seen = new Set(history.seenKeys);
  const deck: SpotlightSlide[] = [];
  const usedIds = new Set<string>();
  const push = (slide: SpotlightSlide) => {
    if (deck.length >= maxSlides || usedIds.has(slide.id)) return;
    usedIds.add(slide.id);
    deck.push({ ...slide, title: correctKnownTitleTypos(slide.title) });
  };

  // 1. Brand-new learner achievements unlocked during this session.
  for (const achievement of [...freshAchievements].reverse().slice(0, 2)) {
    const key = `ach:${achievement.id}`;
    push({
      id: `fresh-ach-${achievement.id}`,
      key,
      kind: 'fresh-achievement',
      eyebrow: 'JUST UNLOCKED',
      title: achievement.title,
      blurb: `New accomplishment earned — ${achievement.hint}.`,
      image: achievementImage(achievement),
      ctaLabel: 'Explore',
      target: achievementTarget(achievement),
      fresh: true,
    });
  }

  // 2. Real session accomplishments (dispatched by actual user actions).
  if (session.chartedSector) {
    const key = `sector:${session.chartedSector.route}`;
    push({
      id: `session-sector-${session.chartedSector.route}`,
      key,
      kind: 'session',
      eyebrow: 'SECTOR CHARTED',
      title: `${session.chartedSector.name} Discovered`,
      blurb: 'Newly charted on your holographic galaxy map in this session.',
      image: 'science-observatory.jpg',
      ctaLabel: 'Open sector',
      target: { type: 'route', id: session.chartedSector.route },
      fresh: true,
    });
  }
  if (session.createdClass) {
    push({
      id: 'session-classroom-created',
      key: 'session:classroom-created',
      kind: 'session',
      eyebrow: 'THIS SESSION',
      title: 'Classroom Created',
      blurb: 'Your new classroom is ready in live class results.',
      image: 'spotlight-teacher.webp',
      ctaLabel: 'View live results',
      target: { type: 'route', id: 'live-results' },
      fresh: true,
    });
  }
  if (session.completedActivity) {
    const clean = formatActivityName(session.completedActivity);
    if (clean) {
      push({
        id: `session-complete-${session.completedActivity}`,
        key: `complete:${session.completedActivity}`,
        kind: 'session',
        eyebrow: 'ACCOMPLISHMENT',
        title: `${clean} Completed`,
        blurb: 'Recorded in your Knowledge Energy progress for this session.',
        image: 'spotlight-lounge.webp',
        ctaLabel: 'Keep exploring',
        target: { type: 'route', id: 'brain-lounge' },
        fresh: true,
      });
    }
  } else if (session.drillSubmittedAt) {
    push({
      id: 'session-drill-submitted',
      key: `drill:${session.drillSubmittedAt}`,
      kind: 'session',
      eyebrow: 'PRACTICE LOGGED',
      title: 'Practice Submitted',
      blurb: 'Your latest practice submission synced with the activity ledger.',
      image: 'spotlight-toefl.webp',
      ctaLabel: 'View assessments',
      target: { type: 'route', id: 'toefl-junior-assessments' },
      fresh: true,
    });
  }

  // 3. Newest public announcements (pinned first, then newest — real Firestore data only).
  for (const post of announcements.slice(0, 2)) {
    const key = `post:${post.id}`;
    const age = teaserAge(post.createdAt, now);
    const blurb = post.pinned
      ? `Pinned public dispatch${age ? ` · posted ${age}` : ''}. Open to read full details.`
      : `Public announcement${age ? ` · posted ${age}` : ''}. Open to read full details.`;
    push({
      id: `announcement-${post.id}`,
      key,
      kind: 'announcement',
      eyebrow: post.pinned ? 'PINNED DISPATCH' : 'NEW DISPATCH',
      title: post.title,
      blurb,
      image: 'spotlight-reading.webp',
      ctaLabel: 'Read dispatch',
      target: { type: 'href', href: `./?post=${encodeURIComponent(post.id)}#announcements` },
      fresh: !seen.has(key),
    });
  }

  // 4. Real aggregate community submission milestones (never shows unverified counts or names).
  if (stats) {
    if (stats.drillsToday > 0) {
      const key = `stats:today:${stats.drillsToday}:${stats.totalDrills ?? ''}`;
      const extra = stats.drillsThisWeek !== undefined
        ? ` · ${fmt.format(stats.drillsThisWeek)} in the last 7 days`
        : '';
      push({
        id: 'milestone-drills-today',
        key,
        kind: 'milestone',
        eyebrow: 'LIVE MILESTONE',
        title: `${fmt.format(stats.drillsToday)} Practice ${stats.drillsToday === 1 ? 'Submission' : 'Submissions'} Today`,
        blurb: `Recorded across public practice drills today${extra}.`,
        image: 'spotlight-toefl.webp',
        ctaLabel: 'Join practice',
        target: { type: 'route', id: 'toefl-junior-assessments' },
        fresh: !seen.has(key),
      });
    } else if (stats.drillsThisWeek !== undefined && stats.drillsThisWeek > 0) {
      const key = `stats:week:${stats.drillsThisWeek}:${stats.totalDrills ?? ''}`;
      const extra = stats.totalDrills !== undefined
        ? ` · ${fmt.format(stats.totalDrills)} all-time public submissions`
        : '';
      push({
        id: 'milestone-drills-week',
        key,
        kind: 'milestone',
        eyebrow: 'COMMUNITY MILESTONE',
        title: `${fmt.format(stats.drillsThisWeek)} Weekly ${stats.drillsThisWeek === 1 ? 'Submission' : 'Submissions'}`,
        blurb: `Recorded public practice over the last 7 days${extra}.`,
        image: 'spotlight-toefl.webp',
        ctaLabel: 'View live stats',
        target: { type: 'route', id: 'live-results' },
        fresh: !seen.has(key),
      });
    } else if (stats.totalDrills !== undefined && stats.totalDrills > 0) {
      const key = `stats:total:${stats.totalDrills}`;
      push({
        id: 'milestone-drills-total',
        key,
        kind: 'milestone',
        eyebrow: 'COMMUNITY MILESTONE',
        title: `${fmt.format(stats.totalDrills)} Recorded Submissions`,
        blurb: 'Cumulative public practice logged across the Creative Minds network.',
        image: 'math-horizon.webp',
        ctaLabel: 'View live stats',
        target: { type: 'route', id: 'live-results' },
        fresh: !seen.has(key),
      });
    }
    if (stats.assignmentsWeek > 0) {
      const key = `stats:assignments:${stats.assignmentsWeek}`;
      push({
        id: 'milestone-assignments-week',
        key,
        kind: 'milestone',
        eyebrow: 'CLASSROOM ACTIVITY',
        title: `${fmt.format(stats.assignmentsWeek)} Assignment ${stats.assignmentsWeek === 1 ? 'Submission' : 'Submissions'}`,
        blurb: 'Public assignment work recorded in the last 7 days.',
        image: 'spotlight-teacher.webp',
        ctaLabel: 'View results',
        target: { type: 'route', id: 'live-results' },
        fresh: !seen.has(key),
      });
    }
  }

  // 5. Most recent earned personal accomplishment / streak (unseen prioritized).
  const freshIds = new Set(freshAchievements.map((a) => a.id));
  const priorEarned = [...earnedAchievements].reverse().filter((a) => !freshIds.has(a.id));
  const nextEarned = priorEarned.find((a) => !seen.has(`ach:${a.id}`)) ?? priorEarned[0];
  if (nextEarned) {
    const key = `ach:${nextEarned.id}`;
    push({
      id: `earned-ach-${nextEarned.id}`,
      key,
      kind: 'achievement',
      eyebrow: 'YOUR ACCOMPLISHMENT',
      title: nextEarned.title,
      blurb: `${nextEarned.hint} · ${earnedAchievements.length} badge${earnedAchievements.length === 1 ? '' : 's'} earned.`,
      image: achievementImage(nextEarned),
      ctaLabel: 'Explore',
      target: achievementTarget(nextEarned),
      fresh: !seen.has(key),
    });
  } else if (streak >= 2) {
    const key = `streak:${streak}`;
    push({
      id: 'earned-streak',
      key,
      kind: 'achievement',
      eyebrow: 'ACTIVE STREAK',
      title: `${streak}-Day Learning Streak`,
      blurb: 'Keep exploring pages or drills to extend your momentum.',
      image: 'spotlight-toefl.webp',
      ctaLabel: 'Continue',
      target: { type: 'route', id: 'brain-lounge' },
      fresh: !seen.has(key),
    });
  } else if (horizonCrossings > 0 && horizonCrossings < 3) {
    const key = `horizon:${horizonCrossings}`;
    push({
      id: 'earned-horizon',
      key,
      kind: 'achievement',
      eyebrow: 'EXPEDITION PROGRESS',
      title: `${horizonCrossings} of 3 Crossings Logged`,
      blurb: 'Continue the Event Horizon expedition toward the Last Light archive.',
      image: 'science-observatory.jpg',
      ctaLabel: 'Open expedition',
      target: { type: 'route', id: 'event-horizon' },
      fresh: !seen.has(key),
    });
  }

  // 6. Newly shipped platform accomplishments (from shared TICKER_HIGHLIGHTS).
  //    Unseen items always appear first; once seen, rotate smoothly by visit number
  //    so returning visitors cycle through the entire release catalog.
  const unseenReleases = highlights.filter((item) => !seen.has(`release:${item.id}`));
  const seenReleases = rotate(
    highlights.filter((item) => seen.has(`release:${item.id}`)),
    history.visit * 2,
  );
  const releaseBudget = Math.max(2, maxSlides - deck.length - 2);
  for (const item of [...unseenReleases, ...seenReleases].slice(0, releaseBudget)) {
    const key = `release:${item.id}`;
    push({
      id: `release-${item.id}`,
      key,
      kind: 'release',
      eyebrow: `${item.badge} RELEASE`,
      title: item.title,
      blurb: item.summary,
      image: imageForHighlight(item),
      ctaLabel: 'Explore',
      target: targetForHref(item.href),
      fresh: !seen.has(key),
    });
  }

  // 7. Rotate in timeless core CMC destination pillars to round out the deck.
  const corePool: SpotlightSlide[] = [];
  for (const routeId of SPOTLIGHT_ROUTES) {
    const page = findPage(routeId);
    if (!page) continue;
    const pres = CORE_PRESENTATIONS[routeId];
    corePool.push({
      id: page.id,
      key: `core:${page.id}`,
      kind: 'core',
      eyebrow: pres.label,
      title: page.title,
      blurb: page.blurb,
      image: pres.image,
      ctaLabel: 'Explore',
      target: { type: 'route', id: page.id },
      fresh: false,
    });
  }
  const rotatedCore = rotate(corePool, history.visit);
  for (const slide of rotatedCore) push(slide);

  // Fill any leftover slots with additional rotated releases if maxSlides > deck.length.
  for (const item of seenReleases) {
    const key = `release:${item.id}`;
    push({
      id: `release-${item.id}`,
      key,
      kind: 'release',
      eyebrow: `${item.badge} RELEASE`,
      title: item.title,
      blurb: item.summary,
      image: imageForHighlight(item),
      ctaLabel: 'Explore',
      target: targetForHref(item.href),
      fresh: !seen.has(key),
    });
  }

  // Avoid opening a return visit on the exact same slide the user saw last time
  // unless it is a brand-new session/fresh-achievement accomplishment.
  if (
    deck.length > 1 &&
    history.lastKey &&
    deck[0].key === history.lastKey &&
    deck[0].kind !== 'fresh-achievement' &&
    deck[0].kind !== 'session'
  ) {
    const swapIdx = deck.findIndex((slide, idx) => idx > 0 && slide.key !== history.lastKey);
    if (swapIdx > 0) {
      const [picked] = deck.splice(swapIdx, 1);
      deck.unshift(picked);
    }
  }

  return deck;
}

/** True when a newly arriving slide represents a live/dynamic accomplishment
 *  worthy of pulling Spotlight's attention when rotation is active. */
export function isLiveAccomplishmentKind(kind: SpotlightKind): boolean {
  return kind === 'fresh-achievement' || kind === 'session' || kind === 'announcement' || kind === 'milestone';
}
