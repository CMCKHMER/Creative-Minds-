import { normalizeCoreQuery } from '../coreAdaptiveVocabulary';

const KHMER_RUN = /[\u1780-\u17ff]+/gu;

/** Matching form only; protects Khmer combining marks while reusing CMC's English vocabulary corrections. */
export function normalizeVoiceTranscript(originalText: string): string {
  const khmerRuns: string[] = [];
  const protectedText = originalText.trim().replace(KHMER_RUN, (run) => {
    const token = `voicekhmerpreserve${khmerRuns.length}token`;
    khmerRuns.push(run);
    return token;
  });
  let normalized = normalizeCoreQuery(protectedText);
  khmerRuns.forEach((run, index) => { normalized = normalized.replace(`voicekhmerpreserve${index}token`, run); });
  return normalized.replace(/[!?.,;:]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function preserveOriginalTranscript(text: string): string {
  return text.trim();
}

export function tokenizeVoiceText(text: string): string[] {
  return normalizeVoiceTranscript(text).split(/\s+/).filter(Boolean);
}
