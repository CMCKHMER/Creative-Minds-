import { useCallback, useEffect, useRef, useState } from 'react';
import { coreMemory } from '../lib/coreMemory';

type RecognitionResult = ArrayLike<{ transcript: string }> & { isFinal: boolean };
type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number;
  onstart: (() => void) | null; onend: (() => void) | null;
  onresult: ((event: { results: ArrayLike<RecognitionResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onnomatch: (() => void) | null;
  start(): void; abort(): void;
};
type VoiceWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

/** Explicit, one-shot recognition; no recording or automatic action. */
export function useCoreVoiceConversation(enabled: boolean, onFinal: (text: string) => void, onDraft?: (text: string) => void) {
  const recognition = useRef<Recognition | null>(null);
  const timer = useRef<number | null>(null);
  const callback = useRef(onFinal);
  const draftCallback = useRef(onDraft);
  // Keep the latest callback without re-creating the recognition instance;
  // synced after render, never during it (react-hooks/refs).
  useEffect(() => { callback.current = onFinal; draftCallback.current = onDraft; });
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState('');
  const supported = typeof window !== 'undefined' && Boolean((window as VoiceWindow).SpeechRecognition || (window as VoiceWindow).webkitSpeechRecognition);
  const cancel = useCallback(() => {
    const current = recognition.current; recognition.current = null;
    if (timer.current !== null) { window.clearTimeout(timer.current); timer.current = null; }
    if (current) {
      current.onstart = current.onend = current.onresult = current.onerror = current.onnomatch = null;
      try { current.abort(); } catch { /* already finished */ }
      window.dispatchEvent(new CustomEvent('cmc-core-microphone', { detail: false }));
    }
    setListening(false);
  }, []);
  useEffect(() => { if (!enabled) { cancel(); setStatus(''); } return cancel; }, [enabled, cancel]);
  useEffect(() => {
    const onVisibility = () => { if (document.hidden) cancel(); };
    document.addEventListener('visibilitychange', onVisibility);
    let scope = coreMemory.getScope();
    const unsubscribe = coreMemory.subscribe(() => { const next = coreMemory.getScope(); if (next !== scope) { scope = next; cancel(); } });
    return () => { document.removeEventListener('visibilitychange', onVisibility); unsubscribe(); };
  }, [cancel]);
  const start = useCallback(() => {
    if (!enabled || recognition.current) return;
    const Constructor = (window as VoiceWindow).SpeechRecognition || (window as VoiceWindow).webkitSpeechRecognition;
    if (!Constructor) { setStatus('Voice input is unavailable in this browser. Please type instead.'); return; }
    try {
      const instance = new Constructor(); recognition.current = instance;
      instance.lang = document.documentElement.lang || 'en-US';
      instance.continuous = false; instance.interimResults = true; instance.maxAlternatives = 1;
      let draft = '';
      instance.onstart = () => { if (recognition.current === instance) setStatus('Listening. Speak your request.'); };
      instance.onresult = event => {
        if (recognition.current !== instance) return;
        const text = Array.from(event.results).filter(result => result.isFinal).map(result => result[0]?.transcript || '').join(' ').trim().slice(0, 180);
        if (text) { cancel(); setStatus('Transcript ready. You can edit it or choose a result.'); callback.current(text); return; }
        draft = Array.from(event.results).filter(result => !result.isFinal).map(result => result[0]?.transcript || '').join(' ').trim().slice(0, 180);
        if (draft) setStatus(`Hearing: ${draft}`);
      };
      instance.onnomatch = () => { if (recognition.current === instance) { cancel(); setStatus('I could not understand that. Try again or type instead.'); } };
      instance.onerror = event => {
        if (recognition.current !== instance) return;
        cancel();
        setStatus(event.error === 'not-allowed' || event.error === 'service-not-allowed' ? 'Microphone permission was denied. Check browser settings or type instead.'
          : event.error === 'no-speech' ? 'No speech heard. Try again or type instead.'
          : event.error === 'audio-capture' ? 'No microphone was found. Check your device or type instead.'
          : event.error === 'network' ? 'Speech recognition needs a network connection. You can type instead.'
          : 'Voice input failed. Try again or type instead.');
      };
      instance.onend = () => { if (recognition.current === instance) { cancel(); if (draft && draftCallback.current) { draftCallback.current(draft); setStatus('Speech was not finalized. Check and edit the text before choosing a result.'); } else setStatus('Listening stopped without a transcript. Check microphone permissions and try again, or type instead.'); } };
      // Send synchronously before start so the Sphere stops speaking before the mic opens.
      window.dispatchEvent(new CustomEvent('cmc-core-microphone', { detail: true }));
      setListening(true); setStatus('Starting microphone…');
      timer.current = window.setTimeout(() => { if (recognition.current === instance) { cancel(); setStatus('Listening timed out. Try again or type instead.'); } }, 30000);
      instance.start();
    } catch { cancel(); setStatus('Could not start voice input. Check your browser and microphone, or type instead.'); }
  }, [enabled, cancel]);
  return { supported, listening, status, start, cancel };
}
