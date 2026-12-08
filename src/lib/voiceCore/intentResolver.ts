import { normalizeVoiceTranscript } from './normalization';
import { resolveVoiceContext } from './contextResolver';
import { VOICE_INTENTS, VOICE_PAGES } from './registries';
import type { VoiceContext, VoiceIntentDefinition, VoicePage, VoiceResolution } from './types';

function overlap(a: string, b: string): number {
  const left = new Set(a.split(' ').filter((token) => token.length > 2));
  const right = new Set(b.split(' ').filter((token) => token.length > 2));
  if (!left.size || !right.size) return 0;
  let shared = 0;
  for (const token of left) if (right.has(token)) shared++;
  return shared / Math.max(left.size, right.size);
}

function chooseIntent(query: string): { intent: VoiceIntentDefinition; score: number } {
  let best = VOICE_INTENTS[VOICE_INTENTS.length - 1];
  let score = 0;
  for (const intent of VOICE_INTENTS) {
    const cues = [...intent.aliases, ...intent.examples].map(normalizeVoiceTranscript);
    const exact = cues.some((cue) => cue && (query === cue || query.startsWith(`${cue} `)));
    const partial = Math.max(0, ...cues.map((cue) => overlap(query, cue)));
    const nextScore = exact ? 0.96 : partial * 0.74;
    if (nextScore > score) { best = intent; score = nextScore; }
  }
  if (best.id === 'navigate-page' && /^(what|where|how|why|who)\b/.test(query)) {
    const question = VOICE_INTENTS.find((item) => item.id === 'page-question');
    if (question) return { intent: question, score: Math.max(score, 0.6) };
  }
  if (best.category !== 'UNKNOWN' && score < best.confidenceThreshold) {
    return { intent: VOICE_INTENTS[VOICE_INTENTS.length - 1], score };
  }
  return { intent: best, score };
}

function rankPages(query: string): { page: VoicePage; score: number }[] {
  return VOICE_PAGES.map((page) => {
    const fields = [page.title, page.id.replace(/-/g, ' '), page.summary, ...page.aliases].map(normalizeVoiceTranscript);
    const exact = fields.some((field) => field && (query === field || query.includes(field)));
    return { page, score: exact ? 1 : Math.max(0, ...fields.map((field) => overlap(query, field))) };
  }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score);
}

export function resolveVoiceIntent(originalTranscript: string, context: VoiceContext): VoiceResolution {
  const normalizedTranscript = normalizeVoiceTranscript(originalTranscript);
  const { intent: detected, score: intentScore } = chooseIntent(normalizedTranscript);
  const ranked = rankPages(normalizedTranscript);
  const reference = resolveVoiceContext(normalizedTranscript, context);
  const targetPage = reference.targetPageId ? VOICE_PAGES.find((page) => page.id === reference.targetPageId) : undefined;
  const candidates = targetPage ? [targetPage, ...ranked.map((item) => item.page).filter((page) => page.id !== targetPage.id)].slice(0, 4) : ranked.slice(0, 4).map((item) => item.page);
  const pageScore = targetPage ? 0.88 : ranked[0]?.score ?? 0;
  const score = Math.max(intentScore, pageScore);
  const referenceNavigation = Boolean(targetPage && /^(open|go|take me|navigate|show me)\b/.test(normalizedTranscript));
  const explicitNavigation = Boolean(ranked.length && /\b(open|go|visit|show|take me)\b/.test(normalizedTranscript));
  const ambiguousPages = !targetPage && ranked.length > 1 && ranked[0].score < 1
    && (ranked[0].score - ranked[1].score < 0.08 || explicitNavigation) && ranked[0].score > 0.2;
  const confidence = ambiguousPages ? 'MEDIUM' : score >= 0.78 ? 'HIGH' : score >= 0.52 ? 'MEDIUM' : 'LOW';
  const intent = referenceNavigation || (detected.category === 'UNKNOWN' && explicitNavigation)
    ? VOICE_INTENTS.find((item) => item.id === 'navigate-page') ?? detected
    : detected.category === 'UNKNOWN' && ranked.length
      ? VOICE_INTENTS.find((item) => item.id === 'local-search') ?? detected
      : detected;
  const incompleteNavigation = intent.id === 'navigate-page'
    && /^(?:open|go to|take me to|navigate to|show me|visit)(?: the)?$/.test(normalizedTranscript);
  const resolvedIntent = incompleteNavigation
    ? VOICE_INTENTS.find((item) => item.id === 'unknown') ?? intent
    : intent;
  const approvedAnswer = incompleteNavigation
    ? 'Which page should I open? Name a CMC destination, such as Pricing or the Reading room.'
    : resolvedIntent.category === 'PAGE_QUESTION' && candidates[0]
      ? `${candidates[0].title}: ${candidates[0].summary}`
      : undefined;
  const voiceMode = resolvedIntent.id === 'voice-control'
    ? /\b(?:mute|silent)\b/.test(normalizedTranscript) ? 'SILENT'
      : /\bguide\b/.test(normalizedTranscript) ? 'GUIDED'
        : /\b(?:essential|unmute)\b/.test(normalizedTranscript) ? 'ESSENTIAL' : undefined
    : undefined;
  return {
    intent: resolvedIntent, confidence: incompleteNavigation ? 'LOW' : confidence, score,
    normalizedTranscript,
    entities: {
      ...(!incompleteNavigation && candidates[0] ? { pageId: candidates[0].id } : {}),
      ...(voiceMode ? { mode: voiceMode } : {}),
      ...(ambiguousPages ? { ambiguous: 'true' } : {}),
    },
    candidates: incompleteNavigation ? [] : candidates, requiresConfirmation: resolvedIntent.requiresConfirmation,
    approvedAnswer,
  };
}
