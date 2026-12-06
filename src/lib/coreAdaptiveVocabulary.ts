/**
 * Speech-recognition phonetic normalizer, semantic vocabulary expander, and
 * device-local adaptive query→destination learner for the CMC Sphere Core.
 *
 * Privacy & scope rules:
 * - Mirrors `coreMemory` scoping: unresolved (`undefined`) never reads/writes,
 *   guest (`null`) stays in `sessionStorage`, signed-in accounts use isolated
 *   `localStorage` keys.
 * - Stores only short normalized non-stopword tokens mapped to route IDs (no
 *   raw sentences, no scores, no user identifiers, no network upload).
 * - Corrupt or tampered storage resets cleanly without crashing.
 */
import type { MemoryScope } from './coreMemory';

export const CORE_VOCAB_PREFIX = 'cmc-core-vocab-v1:';
const GUEST_KEY = `${CORE_VOCAB_PREFIX}guest`;
const MAX_TOKENS = 64;
const MAX_ROUTES_PER_TOKEN = 4;
const MAX_COUNT = 50;

export const CORE_STOP_WORDS: ReadonlySet<string> = new Set([
  'a', 'about', 'all', 'am', 'an', 'and', 'any', 'are', 'at', 'be', 'bring', 'can', 'could',
  'do', 'does', 'find', 'for', 'from', 'get', 'give', 'go', 'have', 'help', 'here', 'how',
  'i', 'in', 'into', 'is', 'it', 'just', 'let', 'like', 'look', 'looking', 'me', 'more', 'my',
  'need', 'of', 'on', 'open', 'or', 'our', 'please', 'pull', 'recommend', 'see', 'show',
  'some', 'something', 'suggest', 'take', 'tell', 'that', 'the', 'their', 'them', 'there',
  'these', 'this', 'to', 'up', 'us', 'want', 'what', 'whats', 'where', 'which', 'who', 'will',
  'with', 'would', 'you', 'your',
]);

/** Common browser SpeechRecognition slips and ESL spelling variants. */
const PHRASE_CORRECTIONS: readonly Readonly<[RegExp, string]>[] = [
  [/\banchor\s+what\b/gi, 'angkor wat'],
  [/\bencore\s+what\b/gi, 'angkor wat'],
  [/\bangkor\s+what\b/gi, 'angkor wat'],
  [/\bankor\s+wat\b/gi, 'angkor wat'],
  [/\bnom\s+pen\b/gi, 'phnom penh'],
  [/\bpnom\s+pen\b/gi, 'phnom penh'],
  [/\bfenom\s+pen\b/gi, 'phnom penh'],
  [/\btone\s*lay\s*sap\b/gi, 'tonle sap'],
  [/\btonle\s*sab\b/gi, 'tonle sap'],
  [/\bby\s+on\b/gi, 'bayon'],
  [/\bbrain\s+launch\b/gi, 'brain lounge'],
  [/\bgee\s+e\s+p\b/gi, 'gep'],
  [/\bi\s+sec\b/gi, 'isec'],
  [/\bi\s+b\s+t\b/gi, 'ibt'],
  [/\bi\s+t\s+p\b/gi, 'itp'],
  [/\bwork\s+sheets?\b/gi, 'worksheet'],
  [/\bflash\s+cards?\b/gi, 'flashcards'],
  [/\bsrock\s+speak\b/gi, 'srok speak'],
  [/\bsyntax\s+crash\b/gi, 'syntax clash'],
  [/\bbrick\s+forge\b/gi, 'brickforge'],
  [/\bchoum\s+reap\s+suor\b/gi, 'hello'],
  [/\bjum\s+reap\s+suor\b/gi, 'hello'],
  [/\bwhat['’]s\b/gi, 'whats'],
  [/\bwho['’]s\b/gi, 'whos'],
  [/\bwhere['’]s\b/gi, 'wheres'],
  [/\bi['’]m\b/gi, 'im'],
  [/\bdon['’]t\b/gi, 'dont'],
];

const WORD_CORRECTIONS: Readonly<Record<string, string>> = Object.freeze({
  toffel: 'toefl',
  toful: 'toefl',
  toefel: 'toefl',
  tofel: 'toefl',
  tofle: 'toefl',
  toefls: 'toefl',
  camar: 'khmer',
  kmer: 'khmer',
  kamai: 'khmer',
  ankor: 'angkor',
  angcor: 'angkor',
  cambodian: 'cambodia',
  libary: 'library',
  liberry: 'library',
  grammer: 'grammar',
  vocab: 'vocabulary',
  vocabs: 'vocabulary',
  pronounciation: 'pronunciation',
  pronounce: 'pronunciation',
  assestment: 'assessment',
  assesment: 'assessment',
  assestments: 'assessments',
  assesments: 'assessments',
  wrkbook: 'workbook',
  workbooks: 'workbook',
  quizes: 'quiz',
  quizzes: 'quiz',
  archaeologic: 'archaeology',
  archeology: 'archaeology',
  archeological: 'archaeology',
  lazer: 'lidar',
  sousdey: 'hello',
  suosdei: 'hello',
  suesdey: 'hello',
  arkun: 'thanks',
  orkun: 'thanks',
  awkhun: 'thanks',
});

/** Semantic links from everyday words to CMC concepts (no fabrication). */
const SEMANTIC_SYNONYMS: Readonly<Record<string, readonly string[]>> = Object.freeze({
  play: ['games', 'arcade'],
  fun: ['games', 'arcade'],
  puzzle: ['arcade', 'brain-lounge'],
  reflex: ['arcade', 'brain-lounge'],
  reflexes: ['arcade', 'brain-lounge'],
  memory: ['arcade', 'brain-lounge'],
  logic: ['arcade', 'brain-lounge'],
  chess: ['arcade', 'brain-lounge'],
  rpg: ['games'],
  story: ['library', 'reading', 'book'],
  stories: ['library', 'reading', 'book'],
  novel: ['library', 'reading', 'book'],
  novels: ['library', 'reading', 'book'],
  ebook: ['library', 'reading', 'book'],
  ebooks: ['library', 'reading', 'book'],
  reader: ['library', 'reading', 'workbook'],
  readers: ['library', 'reading', 'workbook'],
  read: ['library', 'reading', 'book'],
  books: ['library', 'reading', 'book'],
  cost: ['pricing', 'faq'],
  price: ['pricing'],
  free: ['pricing', 'faq'],
  paid: ['pricing', 'faq'],
  subscription: ['pricing'],
  plan: ['pricing', 'planner'],
  plans: ['pricing'],
  trial: ['pricing', 'faq'],
  dice: ['teacher-tools'],
  wheel: ['teacher-tools'],
  spinner: ['teacher-tools'],
  randomizer: ['teacher-tools'],
  poster: ['lms-workspace', 'studio'],
  posters: ['lms-workspace', 'studio'],
  slide: ['lms-workspace', 'studio'],
  slides: ['lms-workspace', 'studio'],
  handout: ['resources', 'lms-workspace'],
  handouts: ['resources', 'lms-workspace'],
  printable: ['resources'],
  worksheet: ['resources', 'kid-grades', 'lms-workspace'],
  worksheets: ['resources', 'kid-grades', 'lms-workspace'],
  homework: ['kid-grades'],
  dictation: ['kid-grades'],
  unscramble: ['kid-grades'],
  scores: ['live-results', 'daily-assessment'],
  score: ['live-results', 'daily-assessment'],
  roster: ['live-results'],
  grades: ['live-results', 'kid-grades'],
  analytics: ['live-results'],
  attendance: ['daily-assessment'],
  schedule: ['toefl-itp-planner'],
  biweekly: ['toefl-itp-planner'],
  temple: ['angkor', 'khmer'],
  temples: ['angkor', 'khmer'],
  ruins: ['angkor', 'khmer'],
  moat: ['angkor'],
  baray: ['angkor'],
  quincunx: ['angkor'],
  laterite: ['angkor'],
  lidar: ['angkor'],
  relief: ['angkor', 'map'],
  reliefs: ['angkor'],
  apsara: ['angkor'],
  suryavarman: ['angkor'],
  jayavarman: ['angkor'],
  kulen: ['angkor', 'map'],
  mekong: ['map', 'cambodia'],
  river: ['map', 'cambodia'],
  rivers: ['map', 'cambodia'],
  province: ['map', 'cambodia'],
  provinces: ['map', 'cambodia'],
  border: ['map', 'cambodia'],
  borders: ['map', 'cambodia'],
  geography: ['map', 'cambodia'],
  atlas: ['map', 'origins'],
  elevation: ['map', 'cambodia'],
  palace: ['phnom', 'penh'],
  landmark: ['phnom', 'penh'],
  landmarks: ['phnom', 'penh'],
  molyvann: ['phnom', 'penh'],
  monument: ['phnom', 'penh', 'angkor'],
  silk: ['flag', 'cambodia'],
  banner: ['flag', 'cambodia'],
  national: ['flag', 'cambodia'],
  monsoon: ['origins', 'khmer'],
  flood: ['origins', 'khmer'],
  prehistoric: ['origins', 'khmer'],
  archaeology: ['origins', 'khmer'],
  laang: ['origins', 'khmer'],
  spean: ['origins', 'khmer'],
  memot: ['origins', 'khmer'],
  krek: ['origins', 'khmer'],
  prohear: ['origins', 'khmer'],
  headline: ['news'],
  headlines: ['news'],
  scholarship: ['news'],
  scholarships: ['news'],
  notice: ['announcements'],
  notices: ['announcements'],
  blog: ['announcements'],
  expedition: ['event-horizon'],
  blackhole: ['event-horizon'],
  horizon: ['event-horizon'],
  exam: ['toefl', 'mock'],
  exams: ['toefl', 'mock'],
  test: ['toefl', 'assessment'],
  tests: ['toefl', 'assessment'],
  quiz: ['games', 'toefl'],
  signup: ['get-started'],
  register: ['get-started'],
  join: ['get-started'],
  hours: ['roi-calc'],
  marking: ['roi-calc'],
  calculator: ['roi-calc'],
});

export function stripDiacritics(input: string): string {
  return input.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** Normalize raw speech or text without destroying intent words. */
export function normalizeCoreQuery(raw: string): string {
  let text = stripDiacritics(raw.trim().toLowerCase());
  for (const [pattern, replacement] of PHRASE_CORRECTIONS) {
    text = text.replace(pattern, replacement);
  }
  const tokens = text.match(/[\p{L}\p{N}]+/gu) ?? [];
  return tokens.map((tok) => (Object.prototype.hasOwnProperty.call(WORD_CORRECTIONS, tok) ? WORD_CORRECTIONS[tok] : tok)).join(' ');
}

export function tokenizeCoreQuery(raw: string, dropStopWords = false): string[] {
  const normalized = normalizeCoreQuery(raw);
  if (!normalized) return [];
  const words = normalized.split(' ').filter(Boolean);
  return dropStopWords ? words.filter((w) => w.length >= 2 && !CORE_STOP_WORDS.has(w)) : words;
}

/** Expand normalized tokens with domain synonyms (deduplicated). */
export function expandCoreTokens(tokens: readonly string[]): string[] {
  const out = new Set<string>(tokens);
  for (const tok of tokens) {
    if (Object.prototype.hasOwnProperty.call(SEMANTIC_SYNONYMS, tok)) {
      for (const syn of SEMANTIC_SYNONYMS[tok]) out.add(syn);
    }
  }
  return [...out];
}

/** Bounded Damerau-Levenshtein distance for single-typo tolerance on known catalog words. */
export function withinEditDistance(a: string, b: string, maxDist: number): boolean {
  if (a === b) return true;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return false;
  if (la < 4 || lb < 4) return false;
  const dp: number[][] = Array.from({ length: la + 1 }, () => new Array<number>(lb + 1).fill(0));
  for (let i = 0; i <= la; i++) dp[i][0] = i;
  for (let j = 0; j <= lb; j++) dp[0][j] = j;
  for (let i = 1; i <= la; i++) {
    let rowMin = maxDist + 1;
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return false;
  }
  return dp[la][lb] <= maxDist;
}

/** Match a misspelled token to the closest real catalog word (never arbitrary noise). */
export function snapTokenToVocabulary(token: string, vocabulary: ReadonlySet<string>): string {
  if (vocabulary.has(token) || token.length < 5) return token;
  const maxDist = token.length >= 8 ? 2 : 1;
  let candidate: string | null = null;
  for (const word of vocabulary) {
    if (word[0] !== token[0]) continue;
    if (Math.abs(word.length - token.length) > maxDist) continue;
    if (withinEditDistance(token, word, maxDist)) {
      if (candidate !== null) return token; // ambiguous → stay conservative
      candidate = word;
    }
  }
  return candidate ?? token;
}

type RouteWeight = { route: string; count: number; at: number };
type VocabStore = Record<string, RouteWeight[]>;
const SAFE_TOKEN = /^[a-z0-9]{3,28}$/;
const SAFE_ROUTE = /^[a-z0-9][a-z0-9-]{0,60}$/;

function sanitizeStore(raw: unknown): VocabStore {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: VocabStore = {};
  let kept = 0;
  for (const [token, list] of Object.entries(raw as Record<string, unknown>)) {
    if (kept >= MAX_TOKENS || !SAFE_TOKEN.test(token) || !Array.isArray(list)) continue;
    const clean: RouteWeight[] = [];
    for (const item of list) {
      if (clean.length >= MAX_ROUTES_PER_TOKEN || !item || typeof item !== 'object') continue;
      const row = item as Record<string, unknown>;
      if (typeof row.route !== 'string' || !SAFE_ROUTE.test(row.route)) continue;
      if (typeof row.count !== 'number' || !Number.isFinite(row.count) || row.count < 1) continue;
      const at = typeof row.at === 'number' && Number.isFinite(row.at) && row.at >= 0 ? Math.floor(row.at) : 0;
      if (clean.some((e) => e.route === row.route)) continue;
      clean.push({ route: row.route, count: Math.min(MAX_COUNT, Math.floor(row.count)), at });
    }
    if (clean.length) {
      out[token] = clean.sort((a, b) => b.count - a.count || b.at - a.at);
      kept++;
    }
  }
  return out;
}

export interface AdaptiveVocabularyIO {
  read: (scope: MemoryScope) => unknown;
  write: (scope: MemoryScope, value: VocabStore | null) => void;
  now?: () => number;
}

/**
 * Learns token → destination preferences locally as a user picks search/voice results,
 * so the Sphere steadily adapts to their own wording without leaving the device.
 */
export function createAdaptiveVocabulary(io: AdaptiveVocabularyIO) {
  let scope: MemoryScope = undefined;
  let data: VocabStore = {};
  const now = io.now ?? (() => Date.now());
  const listeners = new Set<() => void>();
  const notify = () => { listeners.forEach((fn) => fn()); };

  function load() {
    if (scope === undefined) { data = {}; return; }
    try { data = sanitizeStore(io.read(scope)); } catch { data = {}; }
  }
  function save() {
    if (scope === undefined) return;
    try { io.write(scope, data); } catch { /* in-memory tab learning stays active */ }
  }

  return {
    setScope(next: MemoryScope) {
      if (scope === next) return;
      scope = next;
      load();
      notify();
    },
    getScope: () => scope,
    learn(rawQuery: string, routeId: string): boolean {
      if (scope === undefined || !SAFE_ROUTE.test(routeId) || routeId === 'users-admin') return false;
      const tokens = [...new Set(tokenizeCoreQuery(rawQuery, true).filter((t) => SAFE_TOKEN.test(t)))].slice(0, 4);
      if (!tokens.length) return false;
      const ts = now();
      const next: VocabStore = { ...data };
      for (const token of tokens) {
        const list = (next[token] ? next[token].map((r) => ({ ...r })) : []);
        const existing = list.find((r) => r.route === routeId);
        if (existing) {
          existing.count = Math.min(MAX_COUNT, existing.count + 1);
          existing.at = ts;
        } else {
          list.push({ route: routeId, count: 1, at: ts });
        }
        next[token] = list.sort((a, b) => b.count - a.count || b.at - a.at).slice(0, MAX_ROUTES_PER_TOKEN);
      }
      // Trim oldest token buckets if over MAX_TOKENS
      const keys = Object.keys(next);
      if (keys.length > MAX_TOKENS) {
        keys.sort((a, b) => (next[b][0]?.at ?? 0) - (next[a][0]?.at ?? 0));
        for (const drop of keys.slice(MAX_TOKENS)) delete next[drop];
      }
      data = next;
      save();
      notify();
      return true;
    },
    boostsFor(rawQuery: string): Map<string, number> {
      const boosts = new Map<string, number>();
      if (scope === undefined) return boosts;
      const tokens = tokenizeCoreQuery(rawQuery, true).filter((t) => SAFE_TOKEN.test(t));
      for (const token of tokens) {
        const rows = Object.prototype.hasOwnProperty.call(data, token) ? data[token] : undefined;
        if (!rows) continue;
        for (const row of rows) {
          const bonus = Math.min(540, 180 + (row.count - 1) * 90);
          boosts.set(row.route, (boosts.get(row.route) ?? 0) + bonus);
        }
      }
      return boosts;
    },
    learnedCount(): number {
      return Object.keys(data).length;
    },
    reset() {
      data = {};
      if (scope !== undefined) {
        try { io.write(scope, null); } catch { /* ignore */ }
      }
      notify();
    },
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => { listeners.delete(fn); };
    },
  };
}

function areaFor(scope: MemoryScope): Storage {
  return scope === null ? window.sessionStorage : window.localStorage;
}
function keyFor(scope: MemoryScope): string {
  return scope === null ? GUEST_KEY : `${CORE_VOCAB_PREFIX}${scope}`;
}

export const coreAdaptiveVocabulary = createAdaptiveVocabulary({
  read: (scope) => {
    if (typeof window === 'undefined' || scope === undefined) return null;
    const raw = areaFor(scope).getItem(keyFor(scope));
    return raw ? JSON.parse(raw) : null;
  },
  write: (scope, value) => {
    if (typeof window === 'undefined' || scope === undefined) return;
    const area = areaFor(scope);
    if (value === null) area.removeItem(keyFor(scope));
    else area.setItem(keyFor(scope), JSON.stringify(value));
  },
});
