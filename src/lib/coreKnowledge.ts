/**
 * Self-adapting knowledge index for the CMC Sphere Core.
 *
 * Automatically ingests the live repository catalogs (pages, Khmer 3D archive
 * exhibits, Ticker highlights, learning games, Brain Lounge arcade cartridges,
 * Reading Room books, TOEFL Junior assessments, available & shared Kid 5–12
 * materials, teacher resources, and FAQs) plus runtime public announcements
 * and aggregate drill stats. Whenever a new feature, book, game, or release is
 * added anywhere in those registries, the Sphere learns about it immediately.
 *
 * Never invents student names, scores, or unavailable resources, and never
 * surfaces unshared (`hideUntilShared`) teacher homework.
 */
import libraryCatalog from '../../public/library/catalog.json';
import { KID_GRADE_RESOURCES } from '../data/kidGradeResources';
import { FAQS, RESOURCE_CATALOG } from '../data/landingData';
import { LEARNING_GAMES } from '../data/learningGames';
import { TICKER_HIGHLIGHTS, type TickerHighlight } from '../data/tickerHighlights';
import { TOEFL_JUNIOR_ASSESSMENTS } from '../data/toeflJuniorAssessments';
import { BRAIN_GAMES } from '../games/registry';
import type { AnnouncementTeaser } from './announcementTeaser';
import {
  expandCoreTokens,
  snapTokenToVocabulary,
  stripDiacritics,
  tokenizeCoreQuery,
} from './coreAdaptiveVocabulary';
import { findPage, KHMER_SUBJECT_PAGES, SITE_PAGES, type SitePage } from './sitePages';
import { ANNOUNCEMENTS_SYNC_EVENT, UNIVERSE_STATS_SYNC_EVENT } from './spotlightFeed';
import type { UniverseSignal } from './universeSignals';

export const CORE_CATALOG_SEEN_KEY = 'cmc-core-catalog-seen-v1';

export type KnowledgeKind =
  | 'highlight'
  | 'book'
  | 'game'
  | 'arcade'
  | 'assessment'
  | 'kid-material'
  | 'resource'
  | 'announcement'
  | 'khmer';

export interface KnowledgeItem {
  readonly id: string;
  readonly kind: KnowledgeKind;
  readonly title: string;
  readonly detail: string;
  readonly routeId: string;
  readonly routeTitle: string;
  readonly badge?: string;
  readonly meta?: string;
  readonly keywords: readonly string[];
  readonly searchText: string;
}

export interface KnowledgeHit {
  readonly item: KnowledgeItem;
  readonly score: number;
}

export interface FaqMatch {
  readonly id: string;
  readonly category: string;
  readonly question: string;
  readonly answer: string;
  readonly summary: string;
  readonly routeId: string;
  readonly score: number;
}

export interface KnowledgeCounts {
  readonly pages: number;
  readonly khmerExplorers: number;
  readonly learningGames: number;
  readonly arcadeGames: number;
  readonly books: number;
  readonly assessments: number;
  readonly resources: number;
  readonly kidMaterials: number;
  readonly highlights: number;
  readonly announcements: number;
  readonly totalItems: number;
}

export interface SphereCatalogSyncPayload {
  readonly type: 'cmc-core-catalog-sync';
  readonly routes: Readonly<Record<string, { readonly title: string; readonly line: string; readonly badge?: string }>>;
  readonly highlights: readonly { readonly id: string; readonly badge: string; readonly title: string; readonly summary: string; readonly routeId: string }[];
  readonly freshUpdates: readonly string[];
  readonly counts: KnowledgeCounts;
  readonly announcementTitle: string | null;
}

interface RawLibraryBook {
  id: string;
  title: string;
  author?: string;
  shelf?: string;
  level?: string;
  about?: string;
}

function norm(s: string): string {
  return stripDiacritics(s.toLowerCase());
}

function tokensOf(s: string): string[] {
  return norm(s).match(/[\p{L}\p{N}]+/gu) ?? [];
}

function resolveHighlightRoute(href: string): { routeId: string; routeTitle: string } {
  if (href.startsWith('#library/')) return { routeId: 'library', routeTitle: 'Reading room' };
  if (href.startsWith('#')) {
    const id = href.slice(1).split('/')[0];
    const page = findPage(id);
    if (page) return { routeId: page.id, routeTitle: page.title };
  }
  if (href.includes('cambodia-map-3d.html')) return { routeId: 'cambodia-map-3d', routeTitle: 'Cambodia 3D Spatial Map' };
  if (href.includes('cambodia-flag-3d.html')) return { routeId: 'cambodia-flag-3d', routeTitle: 'Cambodia 3D Flag Showcase' };
  if (href.includes('preah-vihear-3d.html')) return { routeId: 'preah-vihear-3d', routeTitle: 'Preah Vihear: Sacred Mountain Journey' };
  if (href.includes('royal-palace')) return { routeId: 'royal-palace', routeTitle: 'Royal Palace & Silver Pagoda' };
  if (href.includes('angkor-wat-3d.html')) return { routeId: 'angkor-wat-3d', routeTitle: 'Angkor Wat 3D Reconstruction' };
  if (href.includes('wat-phnom-3d.html')) return { routeId: 'wat-phnom-3d', routeTitle: 'Wat Phnom 3D Exhibit' };
  if (href.includes('independence-monument-3d.html')) return { routeId: 'independence-monument-3d', routeTitle: 'Independence Monument 3D' };
  if (href.includes('phnom-penh-3d.html')) return { routeId: 'phnom-penh-3d', routeTitle: 'Phnom Penh 3D City Explorer' };
  if (href.includes('origins-data-lab.html')) return { routeId: 'khmer-origins-lab', routeTitle: 'Origins Data Lab' };
  if (href.includes('khmer-time-archive.html')) return { routeId: 'khmer-time-archive', routeTitle: 'Khmer Time Archive' };
  if (href.includes('cambodia-history.html')) return { routeId: 'khmer-history', routeTitle: 'Khmer History Archive' };
  if (href.includes('syntax-clash') || href.includes('voice-quest') || href.includes('cryo-lockdown') || href.includes('reason-lab')) {
    return { routeId: 'games', routeTitle: 'Learning games' };
  }
  return { routeId: 'announcements', routeTitle: 'Announcements' };
}

function firstSentence(text: string, maxLen = 135): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  const match = clean.match(/^(.+?[.!?])(?:\s|$)/);
  const candidate = match ? match[1] : clean;
  if (candidate.length <= maxLen) return candidate;
  const cut = candidate.slice(0, maxLen - 1).replace(/\s+\S*$/, '');
  return `${cut}…`;
}

/** Static items compiled straight from repository data modules. */
function buildStaticKnowledge(): { items: readonly KnowledgeItem[]; vocabulary: ReadonlySet<string>; counts: Omit<KnowledgeCounts, 'announcements' | 'totalItems'> } {
  const items: KnowledgeItem[] = [];
  const vocab = new Set<string>();

  const registerWords = (text: string) => {
    for (const w of tokensOf(text)) {
      if (w.length >= 4 && !/^\d+$/.test(w)) vocab.add(w);
    }
  };

  for (const page of SITE_PAGES) {
    if (page.id === 'users-admin') continue;
    registerWords(`${page.title} ${page.blurb} ${(page.aliases ?? []).join(' ')}`);
  }

  for (const [id, spec] of Object.entries(KHMER_SUBJECT_PAGES)) {
    registerWords(`${spec.title} khmer cambodia 3d archive`);
    items.push({
      id: `khmer:${id}`,
      kind: 'khmer',
      title: spec.title,
      detail: 'Interactive public exhibit in the Khmer History Archive.',
      routeId: id,
      routeTitle: spec.title,
      keywords: [...new Set(['khmer', 'cambodia', 'history', '3d', ...tokensOf(spec.title)])],
      searchText: norm(`${spec.title} ${id.replace(/-/g, ' ')} khmer cambodia history archive 3d`),
    });
  }

  for (const h of TICKER_HIGHLIGHTS) {
    const target = resolveHighlightRoute(h.href);
    const full = `${h.title} ${h.summary} ${h.badge}`;
    registerWords(full);
    items.push({
      id: `highlight:${h.id}`,
      kind: 'highlight',
      title: h.title,
      detail: h.summary,
      routeId: target.routeId,
      routeTitle: target.routeTitle,
      badge: h.badge,
      keywords: [...new Set(tokensOf(full))],
      searchText: norm(full),
    });
  }

  for (const g of LEARNING_GAMES) {
    const detail = g.tagline || firstSentence(g.description, 100);
    const full = `${g.title} ${g.skill} ${g.level} ${detail} game`;
    registerWords(full);
    items.push({
      id: `game:${g.id}`,
      kind: 'game',
      title: g.title,
      detail,
      routeId: 'games',
      routeTitle: 'Learning games',
      meta: `${g.skill} · ${g.level}`,
      keywords: [...new Set(tokensOf(`${g.title} ${g.skill} ${g.level}`))].slice(0, 12),
      searchText: norm(`${full} ${g.description}`),
    });
  }

  const liveArcade = BRAIN_GAMES.filter((g) => g.status === 'live');
  for (const g of liveArcade) {
    const full = `${g.title} ${g.genre} ${g.tagline} arcade brain lounge`;
    registerWords(full);
    items.push({
      id: `arcade:${g.id}`,
      kind: 'arcade',
      title: g.title,
      detail: g.tagline,
      routeId: 'brain-lounge',
      routeTitle: 'The Brain Lounge',
      meta: g.genre,
      keywords: [...new Set(tokensOf(`${g.title} ${g.genre}`))],
      searchText: norm(full),
    });
  }

  const books = (libraryCatalog.books ?? []) as readonly RawLibraryBook[];
  for (const b of books) {
    const detail = b.about ? firstSentence(b.about, 96) : `${b.level ?? 'Library'} reader with companion activities.`;
    const full = `${b.title} ${b.author ?? ''} ${b.shelf ?? ''} ${b.level ?? ''} ${b.about ?? ''}`;
    registerWords(`${b.title} ${b.author ?? ''} ${b.shelf ?? ''} ${b.level ?? ''}`);
    items.push({
      id: `book:${b.id}`,
      kind: 'book',
      title: b.title,
      detail,
      routeId: 'library',
      routeTitle: 'Reading room',
      meta: [b.level, b.shelf].filter(Boolean).join(' · ') || undefined,
      keywords: [...new Set(tokensOf(`${b.title} ${b.author ?? ''} ${b.level ?? ''} ${b.shelf ?? ''}`))],
      searchText: norm(full),
    });
  }

  for (const a of TOEFL_JUNIOR_ASSESSMENTS) {
    const full = `${a.title} ${a.skill} ${a.summary} toefl junior assessment`;
    registerWords(full);
    items.push({
      id: `assessment:${a.id}`,
      kind: 'assessment',
      title: a.title,
      detail: firstSentence(a.summary, 96),
      routeId: 'toefl-junior-assessments',
      routeTitle: 'TOEFL Junior assessments',
      meta: `${a.skill} · ${a.assignment.gradeBand}`,
      keywords: [...new Set(tokensOf(`${a.title} ${a.skill} toefl junior`))],
      searchText: norm(full),
    });
  }

  let kidMaterials = 0;
  for (const grade of KID_GRADE_RESOURCES) {
    if (grade.status !== 'available') continue;
    for (const m of grade.materials) {
      if (m.hideUntilShared) continue;
      kidMaterials++;
      const label = `Kid ${grade.grade}`;
      const full = `${label} ${m.title} ${m.kind} ${m.description}`;
      registerWords(`${m.title} ${m.kind}`);
      items.push({
        id: `kid:${m.id}`,
        kind: 'kid-material',
        title: m.title,
        detail: firstSentence(m.description, 90),
        routeId: 'kid-grades',
        routeTitle: 'Kid 5–12 pathway',
        meta: `${label} · ${m.kind}`,
        keywords: [...new Set(tokensOf(`${label} grade ${grade.grade} ${m.title} ${m.kind}`))],
        searchText: norm(full),
      });
    }
  }

  for (const r of RESOURCE_CATALOG) {
    const full = `${r.title} ${r.category} ${(r.tags ?? []).join(' ')} ${r.description}`;
    registerWords(`${r.title} ${r.category} ${(r.tags ?? []).join(' ')}`);
    items.push({
      id: `resource:${r.id}`,
      kind: 'resource',
      title: r.title,
      detail: firstSentence(r.description, 92),
      routeId: 'resources',
      routeTitle: 'Resource library',
      meta: r.category,
      keywords: [...new Set(tokensOf(`${r.title} ${r.category} ${(r.tags ?? []).join(' ')}`))],
      searchText: norm(full),
    });
  }

  // Register key domain terms so fuzzy edit-distance snapping stays grounded in real CMC words
  for (const w of [
    'angkor', 'cambodia', 'khmer', 'phnom', 'penh', 'chaktomuk', 'toefl', 'speaking',
    'listening', 'reading', 'writing', 'grammar', 'vocabulary', 'pronunciation',
    'library', 'workbook', 'worksheet', 'assessment', 'assessments', 'announcements',
    'classroom', 'teacher', 'student', 'arcade', 'lounge', 'brickforge', 'chess',
    'syntax', 'clash', 'spatial', 'terrain', 'topographic', 'provinces', 'mekong',
    'monsoon', 'prehistoric', 'origins', 'devata', 'prasat', 'bayon', 'baray',
    'laterite', 'quincunx', 'lidar', 'pricing', 'planner', 'biweekly', 'homework',
    'dictation', 'unscramble', 'scholarships', 'headlines', 'horizon', 'expedition',
  ]) vocab.add(w);

  const counts = {
    pages: SITE_PAGES.filter((p) => p.id !== 'users-admin').length,
    khmerExplorers: Object.keys(KHMER_SUBJECT_PAGES).length,
    learningGames: LEARNING_GAMES.length,
    arcadeGames: liveArcade.length,
    books: books.length,
    assessments: TOEFL_JUNIOR_ASSESSMENTS.length,
    resources: RESOURCE_CATALOG.length,
    kidMaterials,
    highlights: TICKER_HIGHLIGHTS.length,
  };

  return { items: Object.freeze(items), vocabulary: vocab, counts };
}

const staticKnowledge = buildStaticKnowledge();

// Live runtime announcements & aggregate stats populated by TickerBanner events
let liveAnnouncements: readonly AnnouncementTeaser[] = [];
let liveStats: UniverseSignal | null = null;
let liveExtraHighlights: readonly TickerHighlight[] = [];
let snapshotVersion = 0;
const listeners = new Set<() => void>();

function emitChange() {
  snapshotVersion++;
  listeners.forEach((fn) => fn());
}

export function getKnowledgeVersion(): number {
  return snapshotVersion;
}

export function subscribeCoreKnowledge(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export function setLiveAnnouncements(list: readonly AnnouncementTeaser[]): void {
  const clean = list
    .filter((a) => a && typeof a.id === 'string' && typeof a.title === 'string' && a.title.trim().length > 0)
    .slice(0, 12)
    .map((a) => Object.freeze({ id: a.id, title: a.title.trim(), pinned: Boolean(a.pinned), createdAt: Number(a.createdAt) || 0 }));
  liveAnnouncements = Object.freeze(clean);
  emitChange();
}

export function setLiveUniverseStats(stats: UniverseSignal | null): void {
  liveStats = stats ? Object.freeze({ ...stats }) : null;
  emitChange();
}

/** Register additional runtime highlights so dynamic updates teach the Sphere immediately. */
export function registerRuntimeHighlights(list: readonly TickerHighlight[]): void {
  const existing = new Set(TICKER_HIGHLIGHTS.map((h) => h.id));
  const clean = list.filter((h) => h && typeof h.id === 'string' && !existing.has(h.id) && h.title.trim().length > 0).slice(0, 8);
  liveExtraHighlights = Object.freeze(clean);
  emitChange();
}

export function resetLiveCoreKnowledge(): void {
  liveAnnouncements = [];
  liveStats = null;
  liveExtraHighlights = [];
  emitChange();
}

export function getLiveAnnouncements(): readonly AnnouncementTeaser[] {
  return liveAnnouncements;
}

export function getLiveUniverseStats(): UniverseSignal | null {
  return liveStats;
}

export function getAllHighlights(): readonly TickerHighlight[] {
  return liveExtraHighlights.length ? [...liveExtraHighlights, ...TICKER_HIGHLIGHTS] : TICKER_HIGHLIGHTS;
}

export function getCoreVocabulary(): ReadonlySet<string> {
  return staticKnowledge.vocabulary;
}

export function getAllKnowledgeItems(): readonly KnowledgeItem[] {
  if (!liveAnnouncements.length && !liveExtraHighlights.length) return staticKnowledge.items;
  const dynamic: KnowledgeItem[] = [];
  for (const h of liveExtraHighlights) {
    const target = resolveHighlightRoute(h.href);
    const full = `${h.title} ${h.summary} ${h.badge}`;
    dynamic.push({
      id: `highlight:${h.id}`,
      kind: 'highlight',
      title: h.title,
      detail: h.summary,
      routeId: target.routeId,
      routeTitle: target.routeTitle,
      badge: h.badge,
      keywords: [...new Set(tokensOf(full))],
      searchText: norm(full),
    });
  }
  for (const a of liveAnnouncements) {
    dynamic.push({
      id: `announcement:${a.id}`,
      kind: 'announcement',
      title: a.title,
      detail: a.pinned ? 'Pinned notice on the Announcements board.' : 'Recent dispatch on the Announcements board.',
      routeId: 'announcements',
      routeTitle: 'Announcements',
      badge: a.pinned ? 'PINNED' : 'NOTICE',
      keywords: [...new Set(tokensOf(a.title))],
      searchText: norm(`${a.title} announcement notice`),
    });
  }
  return [...dynamic, ...staticKnowledge.items];
}

export function getKnowledgeCounts(): KnowledgeCounts {
  const base = staticKnowledge.counts;
  const highlights = base.highlights + liveExtraHighlights.length;
  const announcements = liveAnnouncements.length;
  return {
    ...base,
    highlights,
    announcements,
    totalItems:
      base.pages +
      base.khmerExplorers +
      base.learningGames +
      base.arcadeGames +
      base.books +
      base.assessments +
      base.resources +
      base.kidMaterials +
      announcements,
  };
}

/** Search across every live indexed book, game, assessment, highlight, material, and announcement. */
export function searchKnowledgeItems(rawQuery: string, limit = 6): KnowledgeHit[] {
  const rawTokens = tokenizeCoreQuery(rawQuery, true);
  if (!rawTokens.length) return [];
  const snapped = rawTokens.map((t) => snapTokenToVocabulary(t, staticKnowledge.vocabulary));
  const phrase = snapped.join(' ');
  const expanded = expandCoreTokens(snapped);
  const all = getAllKnowledgeItems();
  const hits: KnowledgeHit[] = [];

  for (const item of all) {
    const titleNorm = norm(item.title);
    let score: number;
    if (titleNorm === phrase) score = 1200;
    else if (phrase.length >= 4 && titleNorm.startsWith(phrase)) score = 980;
    else if (phrase.length >= 4 && titleNorm.includes(phrase)) score = 840;
    else {
      // Every primary user token (after typo snap) must match title or keywords/searchText
      let primaryHits = 0;
      let tokenScore = 0;
      for (const tok of snapped) {
        if (tok.length < 2) continue;
        const wordRe = new RegExp(`\\b${tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
        if (wordRe.test(titleNorm)) { primaryHits++; tokenScore += 280; }
        else if (item.keywords.includes(tok)) { primaryHits++; tokenScore += 190; }
        else if (tok.length >= 4 && wordRe.test(item.searchText)) { primaryHits++; tokenScore += 120; }
      }
      // Require strong token coverage so unrelated queries (e.g. "Psychology of pulsars") never match
      const required = snapped.length <= 2 ? snapped.length : Math.ceil(snapped.length * 0.67);
      if (primaryHits < required) continue;
      score = tokenScore;
      // Gentle tie-break bonus from expanded semantic tags
      for (const syn of expanded) {
        if (syn !== phrase && item.keywords.includes(syn)) score += 18;
      }
    }
    if (item.kind === 'highlight') score += 30;
    if (item.kind === 'announcement') score += 20;
    hits.push({ item, score });
  }

  return hits
    .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
    .slice(0, limit);
}

/** Match natural user questions against real site FAQs (zero fabricated answers). */
export function matchFaq(rawQuery: string): FaqMatch | null {
  const tokens = tokenizeCoreQuery(rawQuery, true).map((t) => snapTokenToVocabulary(t, staticKnowledge.vocabulary));
  if (!tokens.length) return null;
  const expanded = new Set(expandCoreTokens(tokens));
  const rawLower = norm(rawQuery);
  const looksQuestion =
    /\?$/.test(rawQuery.trim()) ||
    /^(is|are|can|do|does|how|what|why|when|where|will|cost|price|free)\b/.test(rawLower);

  let best: FaqMatch | null = null;
  for (const faq of FAQS) {
    const qNorm = norm(`${faq.question} ${faq.category}`);
    const aNorm = norm(faq.answer);
    let score = 0;
    for (const tok of expanded) {
      if (tok.length < 3) continue;
      if (qNorm.includes(tok)) score += 4;
      else if (aNorm.includes(tok)) score += 1.5;
    }
    if (faq.id === 'faq-4' && (expanded.has('pricing') || expanded.has('free') || expanded.has('cost') || expanded.has('price') || expanded.has('paid'))) {
      score += 5;
    }
    if (faq.id === 'faq-1' && expanded.has('toefl') && (expanded.has('official') || expanded.has('cefr') || expanded.has('score'))) {
      score += 6;
    }
    if (faq.id === 'faq-2' && (expanded.has('upload') || expanded.has('ocr') || expanded.has('generate')) && expanded.has('worksheet')) {
      score += 6;
    }
    if (faq.id === 'faq-5' && (expanded.has('saved') || expanded.has('save') || expanded.has('sync') || expanded.has('synced'))) {
      score += 5;
    }
    const threshold = looksQuestion ? 6.5 : 10;
    if (score >= threshold && (!best || score > best.score)) {
      const routeId = faq.id === 'faq-4' ? 'pricing' : faq.id === 'faq-1' ? 'toefl-mini-test' : 'faq';
      best = {
        id: faq.id,
        category: faq.category,
        question: faq.question,
        answer: faq.answer,
        summary: firstSentence(faq.answer, 145),
        routeId,
        score,
      };
    }
  }
  return best;
}

/** Current catalog release keys tracked so the Sphere notices new additions across visits. */
export function currentCatalogUpdateKeys(): readonly { key: string; title: string }[] {
  const out: { key: string; title: string }[] = [];
  for (const h of getAllHighlights()) out.push({ key: `release:${h.id}`, title: h.title });
  for (const p of SITE_PAGES) {
    if (p.id !== 'users-admin') out.push({ key: `page:${p.id}`, title: p.title });
  }
  for (const [id, spec] of Object.entries(KHMER_SUBJECT_PAGES)) {
    out.push({ key: `khmer:${id}`, title: spec.title });
  }
  for (const a of liveAnnouncements) {
    out.push({ key: `notice:${a.id}`, title: a.title });
  }
  return out;
}

/**
 * Returns titles of releases/pages/notices added since this browser last visited.
 * On a brand-new visitor's very first session, stores the baseline quietly and returns [].
 */
export function detectFreshCatalogUpdates(storage?: Pick<Storage, 'getItem' | 'setItem'> | null): string[] {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  const current = currentCatalogUpdateKeys();
  if (!store) return [];
  try {
    const raw = store.getItem(CORE_CATALOG_SEEN_KEY);
    if (!raw) {
      store.setItem(CORE_CATALOG_SEEN_KEY, JSON.stringify(current.map((e) => e.key)));
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      store.setItem(CORE_CATALOG_SEEN_KEY, JSON.stringify(current.map((e) => e.key)));
      return [];
    }
    const seen = new Set(parsed.filter((k): k is string => typeof k === 'string'));
    const added = current.filter((e) => !seen.has(e.key)).map((e) => e.title);
    if (added.length) {
      const merged = [...new Set([...seen, ...current.map((e) => e.key)])].slice(-180);
      store.setItem(CORE_CATALOG_SEEN_KEY, JSON.stringify(merged));
    }
    return added.slice(0, 4);
  } catch {
    return [];
  }
}

/** Build natural quick prompts reflecting live highlights & recent session destinations. */
export function getAdaptiveCorePrompts(recentRoutes: readonly string[] = []): string[] {
  const prompts: string[] = [
    "What's new on CMC?",
    'Show me TOEFL speaking resources',
    'Recommend a learning game',
  ];
  const topHighlight = getAllHighlights()[0];
  if (topHighlight && !recentRoutes.includes(resolveHighlightRoute(topHighlight.href).routeId)) {
    prompts.push(`Open ${topHighlight.title}`);
  } else {
    prompts.push('Find my class results');
  }
  return prompts.slice(0, 4);
}

/** Sanitized, public-only payload posted to `hologram-navigation.html` so the 3D Sphere speaks up-to-date catalog lines. */
export function buildSphereCatalogSyncPayload(freshUpdates: readonly string[] = []): SphereCatalogSyncPayload {
  const routes: Record<string, { title: string; line: string; badge?: string }> = {};
  const addRoute = (id: string, title: string, blurb: string, badge?: string) => {
    const cleanBlurb = blurb.replace(/\s+/g, ' ').trim();
    const sentence = /[.!?]$/.test(cleanBlurb) ? cleanBlurb : `${cleanBlurb}.`;
    const candidate = `${title} — ${sentence}`;
    routes[id] = {
      title,
      line: candidate.length <= 168 ? candidate : firstSentence(`${title}. ${sentence}`, 168),
      ...(badge ? { badge } : {}),
    };
  };
  for (const page of SITE_PAGES) {
    if (page.id === 'users-admin') continue;
    addRoute(page.id, page.title, page.blurb, page.badge);
  }
  for (const [id, spec] of Object.entries(KHMER_SUBJECT_PAGES)) {
    const hi = getAllHighlights().find((h) => resolveHighlightRoute(h.href).routeId === id);
    addRoute(id, spec.title, hi ? hi.summary : 'Interactive public exhibit in the Khmer History Archive.');
  }
  const highlights = getAllHighlights().slice(0, 6).map((h) => ({
    id: h.id,
    badge: h.badge,
    title: h.title,
    summary: h.summary,
    routeId: resolveHighlightRoute(h.href).routeId,
  }));
  return {
    type: 'cmc-core-catalog-sync',
    routes,
    highlights,
    freshUpdates: freshUpdates.slice(0, 3),
    counts: getKnowledgeCounts(),
    announcementTitle: liveAnnouncements[0]?.title ?? null,
  };
}

/** Wire live public announcements & aggregate drill counts into Core knowledge once per app mount. */
export function connectCoreKnowledge(): () => void {
  if (typeof window === 'undefined') return () => {};
  const onAnnouncements = (event: Event) => {
    const detail = (event as CustomEvent<unknown>).detail;
    if (Array.isArray(detail)) setLiveAnnouncements(detail as AnnouncementTeaser[]);
  };
  const onStats = (event: Event) => {
    const detail = (event as CustomEvent<unknown>).detail;
    if (detail && typeof detail === 'object') setLiveUniverseStats(detail as UniverseSignal);
    else if (detail === null) setLiveUniverseStats(null);
  };
  window.addEventListener(ANNOUNCEMENTS_SYNC_EVENT, onAnnouncements);
  window.addEventListener(UNIVERSE_STATS_SYNC_EVENT, onStats);
  return () => {
    window.removeEventListener(ANNOUNCEMENTS_SYNC_EVENT, onAnnouncements);
    window.removeEventListener(UNIVERSE_STATS_SYNC_EVENT, onStats);
  };
}

/** Resolve any public highlight or knowledge route ID to a displayable SitePage shell. */
export function resolveSitePageById(
  id: string,
  extraPages: Readonly<Record<string, SitePage>>,
): SitePage | undefined {
  return findPage(id) ?? (Object.prototype.hasOwnProperty.call(extraPages, id) ? extraPages[id] : undefined);
}
