import { useCallback, useEffect, useRef, useState } from 'react';

type RecognitionEvent = { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> };
type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number;
  onstart: (() => void) | null; onend: (() => void) | null;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  start(): void; abort(): void;
};
type RecognitionWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

/** One explicitly requested utterance. No audio recording, auto-submission or background listening. */
export function useCoreMicrophone(enabled: boolean, onTranscript: (text: string) => void) {
  const recognition = useRef<Recognition | null>(null);
  const transcript = useRef(onTranscript);
  transcript.current = onTranscript;
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState('');
  const supported = typeof window !== 'undefined' && Boolean((window as RecognitionWindow).SpeechRecognition || (window as RecognitionWindow).webkitSpeechRecognition);
  const cancel = useCallback(() => {
    const current = recognition.current;
    recognition.current = null;
    if (current) { current.onstart = current.onresult = current.onerror = current.onend = null; try { current.abort(); } catch { /* already stopped */ } }
    setListening(false);
  }, []);
  useEffect(() => { if (!enabled) { cancel(); setStatus(''); } return cancel; }, [enabled, cancel]);
  useEffect(() => {
    const onVisibility = () => { if (document.hidden) cancel(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [cancel]);
  const start = useCallback(() => {
    if (!enabled || recognition.current) return;
    const Constructor = (window as RecognitionWindow).SpeechRecognition || (window as RecognitionWindow).webkitSpeechRecognition;
    if (!Constructor) { setStatus('Voice input is unavailable in this browser. You can type instead.'); return; }
    try {
      const instance = new Constructor();
      recognition.current = instance;
      instance.lang = document.documentElement.lang || 'en-US';
      instance.continuous = false; instance.interimResults = false; instance.maxAlternatives = 1;
      instance.onstart = () => { if (recognition.current === instance) { setListening(true); setStatus('Listening. Speak your request.'); } };
      instance.onresult = event => {
        if (recognition.current !== instance) return;
        const text = Array.from(event.results).filter(result => result.isFinal).map(result => result[0]?.transcript || '').join(' ').trim().slice(0, 180);
        if (text) { transcript.current(text); setStatus('Transcript ready. Review or edit it, then choose a result.'); }
      };
      instance.onerror = event => {
        if (recognition.current !== instance) return;
        const message = event.error === 'not-allowed' || event.error === 'service-not-allowed' ? 'Microphone permission was denied. Check browser settings or type instead.'
          : event.error === 'no-speech' ? 'No speech heard. Try again or type instead.'
          : event.error === 'audio-capture' ? 'No microphone was found. Check your device or type instead.'
          : event.error === 'network' ? 'Speech recognition needs a network connection. You can type instead.'
          : 'Voice input failed. Try again or type instead.';
        setStatus(message);
      };
      instance.onend = () => { if (recognition.current === instance) { recognition.current = null; setListening(false); setStatus(previous => previous.startsWith('Listening') ? 'Listening stopped. Try again or type instead.' : previous); } };
      setListening(true); setStatus('Starting microphone…');
      instance.start();
    } catch { cancel(); setStatus('Could not start voice input. Check your browser and microphone, or type instead.'); }
  }, [enabled, cancel]);
  return { supported, listening, status, start, cancel };
}
