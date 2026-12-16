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
  if (/^(?:reset (?:the )?(?:globe|view)|go back to (?:the )?nexus|back to (?:the )?nexus)\b/.test(query)) {
    return { intent: VOICE_INTENTS.find((item) => item.id === 'reset-globe') ?? VOICE_INTENTS[VOICE_INTENTS.length - 1], score: 0.98 };
  }
  if (/\bwhat can i learn (?:here|in this section)\b|\bwhat can i do here\b|\bwhat is available here\b|\bwhat is in this section\b/.test(query)) {
    return { intent: VOICE_INTENTS.find((item) => item.id === 'page-question') ?? VOICE_INTENTS[VOICE_INTENTS.length - 1], score: 0.98 };
  }
  if (/^(what can i explore|what can i visit|show(?: me)? (?:the )?(?:available )?destinations|list destinations)\b/.test(query)) {
    return { intent: VOICE_INTENTS.find((item) => item.id === 'list-destinations') ?? VOICE_INTENTS[VOICE_INTENTS.length - 1], score: 0.98 };
  }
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

function rankPages(query: string, pages: readonly VoicePage[]): { page: VoicePage; score: number }[] {
  return pages.map((page) => {
    const fields = [page.title, page.id.replace(/-/g, ' '), page.summary, ...page.aliases].map(normalizeVoiceTranscript);
    const exact = fields.some((field) => field && (query === field || query.includes(field)));
    return { page, score: exact ? 1 : Math.max(0, ...fields.map((field) => overlap(query, field))) };
  }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score);
}

export function resolveVoiceIntent(
  originalTranscript: string,
  context: VoiceContext,
  registeredPages: readonly VoicePage[] = VOICE_PAGES,
): VoiceResolution {
  const normalizedTranscript = normalizeVoiceTranscript(originalTranscript);
  const { intent: detected, score: intentScore } = chooseIntent(normalizedTranscript);
  const destinationQuery = normalizedTranscript.replace(/^(?:please )?(?:show me|show|highlight|point out|select|open|go to|take me to|navigate to|visit|tell me about|where can i learn about|what can i learn about)\s+(?:the\s+)?/, '').trim();
  const pageQuestionQuery = normalizedTranscript.replace(/^(?:what is in|what is|what does|describe|tell me about|explain)\s+(?:the\s+)?/, '').trim();
  const ranked = rankPages(destinationQuery || pageQuestionQuery || normalizedTranscript, registeredPages);
  const reference = resolveVoiceContext(normalizedTranscript, context, registeredPages);
  const targetPage = reference.targetPageId
    ? registeredPages.find((page) => page.id === reference.targetPageId || page.route === reference.targetPageId)
    : undefined;
  const explicitNavigation = detected.id !== 'reset-globe' && /\b(open|go|visit|take me|navigate)\b/.test(normalizedTranscript);
  const incompleteNavigation = /^(?:open|go to|take me to|navigate to|visit)(?: the)?$/.test(normalizedTranscript);
  const asksForDestination = explicitNavigation || detected.id === 'preview-destination' || detected.id === 'highlight-destination';
  const missingRequestedDestination = !targetPage && !incompleteNavigation && asksForDestination && (ranked.length === 0 || ranked[0].score < 0.4);
  const candidates = targetPage
    ? [targetPage, ...ranked.map((item) => item.page).filter((page) => page.id !== targetPage.id)].slice(0, 4)
    : missingRequestedDestination ? [] : ranked.slice(0, 4).map((item) => item.page);
  const pageScore = targetPage ? 0.88 : ranked[0]?.score ?? 0;
  const score = Math.max(intentScore, pageScore);
  const referenceNavigation = Boolean(targetPage && explicitNavigation);
  const unsupportedNexusRequest = ['preview-destination', 'highlight-destination'].includes(detected.id)
    && !candidates[0]?.nexusNodeId;
  const asksLocalQuestion = /\b(what can i learn here|what can i do here|what is available here|what is in this section|what can i learn in this section)\b/.test(normalizedTranscript);
  const ambiguousPages = !targetPage && ranked.length > 1 && ranked[0].score < 1
    && (ranked[0].score - ranked[1].score < 0.08 || explicitNavigation) && ranked[0].score > 0.2;
  const confidence = ambiguousPages ? 'MEDIUM' : score >= 0.78 ? 'HIGH' : score >= 0.52 ? 'MEDIUM' : 'LOW';
  let intent = asksLocalQuestion && targetPage ? VOICE_INTENTS.find((item) => item.id === 'page-question') ?? detected : detected;
  if (missingRequestedDestination) {
    intent = VOICE_INTENTS.find((item) => item.id === 'unknown') ?? detected;
  } else if (intent.id === 'preview-destination' || intent.id === 'highlight-destination') {
    if (candidates[0]?.nexusNodeId) {
      intent = detected;
    } else if (!candidates.length || !candidates[0]?.nexusNodeId) {
      intent = VOICE_INTENTS.find((item) => item.id === 'unknown') ?? detected;
    }
  } else if (referenceNavigation || (detected.category === 'UNKNOWN' && explicitNavigation)) {
    intent = VOICE_INTENTS.find((item) => item.id === 'navigate-page') ?? detected;
  } else if (detected.category === 'UNKNOWN' && ranked.length) {
    intent = VOICE_INTENTS.find((item) => item.id === 'local-search') ?? detected;
  }
  const resolvedIntent = incompleteNavigation || missingRequestedDestination
    ? VOICE_INTENTS.find((item) => item.id === 'unknown') ?? intent
    : intent;
  const matchedPage = candidates[0];
  const pageQuestionTarget = resolvedIntent.id === 'page-question' &&
    (targetPage || /\b(here|this section|this destination|this page)\b/.test(normalizedTranscript) || ranked[0]?.score === 1)
    ? targetPage ?? matchedPage
    : undefined;
  const requestedName = destinationQuery.slice(0, 72);
  const approvedAnswer = incompleteNavigation
    ? 'Which CMC destination should I open? Name a registered page or Nexus destination.'
    : missingRequestedDestination || unsupportedNexusRequest
      ? `I could not find ${requestedName || 'that destination'} in the registered CMC destinations. Ask me to show the available destinations.`
      : pageQuestionTarget
        ? `${pageQuestionTarget.title}: ${pageQuestionTarget.summary}`
        : undefined;
  const voiceMode = resolvedIntent.id === 'voice-control'
    ? /\b(?:mute|silent)\b/.test(normalizedTranscript) ? 'SILENT'
      : /\bguide\b/.test(normalizedTranscript) ? 'GUIDED'
        : /\b(?:essential|unmute)\b/.test(normalizedTranscript) ? 'ESSENTIAL' : undefined
    : undefined;
  const needsPage = ['navigate-page', 'preview-destination', 'highlight-destination'].includes(resolvedIntent.id);
  const entities: Record<string, string> = {
    ...(!incompleteNavigation && needsPage && matchedPage ? { pageId: matchedPage.id } : {}),
    ...(matchedPage?.nexusNodeId && needsPage ? { nexusNodeId: matchedPage.nexusNodeId } : {}),
    ...(matchedPage?.nexusModuleRoute && needsPage ? { nexusModuleRoute: matchedPage.nexusModuleRoute } : {}),
    ...(voiceMode ? { mode: voiceMode } : {}),
    ...(ambiguousPages ? { ambiguous: 'true' } : {}),
    ...(reference.usedReference ? { usedReference: 'true' } : {}),
  };
  return {
    intent: resolvedIntent,
    confidence: incompleteNavigation || missingRequestedDestination ? 'LOW' : confidence,
    score,
    normalizedTranscript,
    entities,
    candidates: incompleteNavigation ? [] : candidates,
    requiresConfirmation: resolvedIntent.requiresConfirmation,
    approvedAnswer,
  };
}
