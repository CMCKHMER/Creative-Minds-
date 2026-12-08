import type { VoiceMode } from './types';

/** Browser speech output is optional, non-overlapping, and never owns visible response text. */
export function createVoiceSpeechOutput() {
  let generation = 0;
  return Object.freeze({
    cancel() {
      generation++;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    },
    speak(text: string, mode: VoiceMode, language: string = 'en-US'): Promise<boolean> {
      if (mode === 'SILENT' || !text.trim() || typeof window === 'undefined' || !('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return Promise.resolve(false);
      const current = ++generation;
      window.speechSynthesis.cancel();
      return new Promise((resolve) => {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = language;
        utterance.rate = mode === 'ESSENTIAL' ? 1.03 : 0.96;
        utterance.onend = () => resolve(current === generation);
        utterance.onerror = () => resolve(false);
        window.speechSynthesis.speak(utterance);
      });
    },
  });
}
