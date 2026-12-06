/**
 * Ranks available browser SpeechSynthesis voices so Core speech sounds warm,
 * clear, and natural instead of grabbing the first robotic legacy voice.
 * Pure and side-effect free; gracefully returns null when no English voice exists.
 */

const NATURAL_VOICE_HINTS: readonly Readonly<[RegExp, number]>[] = [
  [/\b(natural|neural|online \(natural\))\b/i, 55],
  [/\b(premium|enhanced)\b/i, 48],
  [/\b(ava|zoe|samantha|serena|aria|jenny|sonia|emma|libby|clara|maya|allison|nicky)\b/i, 36],
  [/\b(siri|google us english|google uk english female)\b/i, 32],
  [/\b(karen|moira|tessa|daniel|rishi|oliver|stephanie|google uk english)\b/i, 24],
  [/\b(compact|espeak|festival|mbrola|eloquence|zarvox|trinoids|boing|bells|bubbles|cellos|bad news|good news|whisper|albert|fred|junior|kathy|princess|ralph)\b/i, -80],
];

function scoreVoice(voice: SpeechSynthesisVoice): number {
  if (!voice || !/^en([_-]|$)/i.test(voice.lang || '')) return -Infinity;
  let score = 0;
  if (voice.localService) score += 28;
  if (/^en[_-](us|gb|au|ca)$/i.test(voice.lang)) score += 10;
  if (voice.default) score += 4;
  const label = `${voice.name || ''} ${voice.voiceURI || ''}`;
  for (const [pattern, weight] of NATURAL_VOICE_HINTS) {
    if (pattern.test(label)) score += weight;
  }
  return score;
}

export function selectNaturalEnglishVoice(voices: readonly SpeechSynthesisVoice[] | null | undefined): SpeechSynthesisVoice | null {
  if (!voices || !voices.length) return null;
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -Infinity;
  for (const voice of voices) {
    const score = scoreVoice(voice);
    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }
  return best;
}

export const CORE_VOICE_PROSODY = Object.freeze({
  lang: 'en-US',
  rate: 0.97,
  pitch: 1.01,
  volume: 0.78,
});
