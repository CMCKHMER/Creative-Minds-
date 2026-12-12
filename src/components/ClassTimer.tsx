import { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Pause, Play, RotateCcw, Timer, Volume2 } from 'lucide-react';
import './ClassTimer.css';

type TimerStatus = 'ready' | 'running' | 'paused' | 'finished';

const PRESETS = [1, 5, 10, 15, 30];
const RING_CIRCUMFERENCE = 2 * Math.PI * 140;
const clampWhole = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.floor(value)));

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

/** A self-contained class countdown, styled to sit naturally in the CMC hero/glass system. */
export function ClassTimer() {
  const [minutesInput, setMinutesInput] = useState('5');
  const [secondsInput, setSecondsInput] = useState('0');
  const [duration, setDuration] = useState(5 * 60);
  const [remaining, setRemaining] = useState(5 * 60);
  const [status, setStatus] = useState<TimerStatus>('ready');
  const [dismissed, setDismissed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const deadline = useRef<number | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const timerRef = useRef<HTMLElement>(null);

  const playAlarm = useCallback(() => {
    const context = audio.current;
    if (!context || context.state !== 'running') return;

    const notes = [
      { frequency: 880, offset: 0, duration: 0.24 },
      { frequency: 880, offset: 0.34, duration: 0.24 },
      { frequency: 698, offset: 0.78, duration: 0.62 },
    ];
    const startAt = context.currentTime;
    for (const note of notes) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(note.frequency, startAt + note.offset);
      gain.gain.setValueAtTime(0, startAt + note.offset);
      gain.gain.linearRampToValueAtTime(0.22, startAt + note.offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + note.offset + note.duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(startAt + note.offset);
      oscillator.stop(startAt + note.offset + note.duration);
    }
  }, []);

  const startAudio = useCallback(() => {
    if (typeof window.AudioContext === 'undefined') return;
    try {
      audio.current ??= new window.AudioContext();
      if (audio.current.state === 'suspended') void audio.current.resume().catch(() => undefined);
    } catch {
      // The visual timer continues even when audio is unavailable or blocked.
    }
  }, []);

  const applyDuration = useCallback((seconds: number) => {
    const safeSeconds = clampWhole(seconds, 1, 99 * 60 + 59);
    deadline.current = null;
    setDuration(safeSeconds);
    setRemaining(safeSeconds);
    setStatus('ready');
    setDismissed(false);
    setMinutesInput(String(Math.floor(safeSeconds / 60)));
    setSecondsInput(String(safeSeconds % 60));
  }, []);

  const start = useCallback(() => {
    if (status === 'running' || status === 'finished' || remaining <= 0) return;
    startAudio();
    deadline.current = Date.now() + remaining * 1000;
    setDismissed(false);
    setStatus('running');
  }, [remaining, startAudio, status]);

  const pause = useCallback(() => {
    if (status !== 'running' || deadline.current === null) return;
    const nextRemaining = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
    deadline.current = null;
    setRemaining(nextRemaining);
    if (nextRemaining === 0) {
      setStatus('finished');
      playAlarm();
    } else {
      setStatus('paused');
    }
  }, [playAlarm, status]);

  const stop = useCallback(() => {
    deadline.current = null;
    setRemaining(duration);
    setStatus('ready');
    setDismissed(false);
  }, [duration]);

  useEffect(() => {
    if (status !== 'running') return undefined;
    let lastShown = remaining;
    const interval = window.setInterval(() => {
      if (deadline.current === null) return;
      const next = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      if (next !== lastShown) {
        lastShown = next;
        setRemaining(next);
      }
      if (next === 0) {
        deadline.current = null;
        setStatus('finished');
        playAlarm();
      }
    }, 200);
    return () => window.clearInterval(interval);
  }, [playAlarm, remaining, status]);

  useEffect(() => {
    const syncFullscreen = () => setFullscreen(document.fullscreenElement === timerRef.current);
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  useEffect(() => () => {
    deadline.current = null;
    if (audio.current) void audio.current.close().catch(() => undefined);
  }, []);

  const setCustomTime = () => {
    const minutes = clampWhole(Number.parseInt(minutesInput, 10) || 0, 0, 99);
    const seconds = clampWhole(Number.parseInt(secondsInput, 10) || 0, 0, 59);
    const total = minutes * 60 + seconds;
    if (total > 0) applyDuration(total);
  };

  const toggleFullscreen = async () => {
    const element = timerRef.current;
    if (!element) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await element.requestFullscreen();
    } catch {
      // Fullscreen may be unavailable in embedded or restricted browsers.
    }
  };

  const progressOffset = RING_CIRCUMFERENCE * (1 - remaining / Math.max(duration, 1));
  const warning = status === 'running' && remaining > 0 && remaining <= 30;
  const presetMinutes = duration % 60 === 0 ? duration / 60 : null;

  return (
    <article ref={timerRef} className={`cmc-class-timer${warning ? ' is-warning' : ''}${status === 'finished' ? ' is-finished' : ''}`} aria-labelledby="class-timer-title">
      <div className="cmc-class-timer__wash" aria-hidden="true" />
      <div className="cmc-class-timer__header">
        <span className="cmc-class-timer__icon" aria-hidden="true"><Timer className="h-5 w-5" /></span>
        <div>
          <p className="cmc-class-timer__eyebrow">LIVE CLASSROOM TOOL</p>
          <h2 id="class-timer-title">Class timer</h2>
          <p className="cmc-class-timer__subtitle">Set a limit, then keep the whole class in sync.</p>
        </div>
        <button type="button" className="cmc-class-timer__fullscreen" onClick={() => void toggleFullscreen()} aria-label={fullscreen ? 'Exit fullscreen timer' : 'Show timer fullscreen'} title={fullscreen ? 'Exit fullscreen' : 'Show fullscreen'}>
          <Maximize2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="cmc-class-timer__body">
        <div className="cmc-class-timer__settings">
          <p className="cmc-class-timer__section-label"><span aria-hidden="true" /> Set time limit</p>
          <div className="cmc-class-timer__inputs">
            <label>
              <span>Minutes</span>
              <input type="number" min="0" max="99" inputMode="numeric" value={minutesInput} onChange={(event) => setMinutesInput(event.target.value)} aria-label="Minutes" disabled={status === 'running'} />
            </label>
            <span className="cmc-class-timer__colon" aria-hidden="true">:</span>
            <label>
              <span>Seconds</span>
              <input type="number" min="0" max="59" inputMode="numeric" value={secondsInput} onChange={(event) => setSecondsInput(event.target.value)} aria-label="Seconds" disabled={status === 'running'} />
            </label>
            <button type="button" className="cmc-class-timer__apply" onClick={setCustomTime} disabled={status === 'running' || (Number(minutesInput) <= 0 && Number(secondsInput) <= 0)}>Apply</button>
          </div>
          <div className="cmc-class-timer__presets" aria-label="Common timer presets">
            {PRESETS.map((minutes) => (
              <button type="button" key={minutes} onClick={() => applyDuration(minutes * 60)} className={presetMinutes === minutes ? 'is-active' : ''} aria-pressed={presetMinutes === minutes} disabled={status === 'running'}>
                {minutes} min
              </button>
            ))}
          </div>
          <div className="cmc-class-timer__status" role="status" aria-live="polite">
            <span className={`cmc-class-timer__status-dot is-${status}`} aria-hidden="true" />
            {status === 'ready' ? 'Ready when you are' : status === 'running' ? 'Timer running' : status === 'paused' ? 'Paused' : 'Time is up'}
          </div>
        </div>

        <div className="cmc-class-timer__clock-area">
          <div className="cmc-class-timer__clock" role="progressbar" aria-label="Class timer progress" aria-valuemin={0} aria-valuemax={duration} aria-valuenow={duration - remaining} aria-valuetext={`${formatTime(remaining)} remaining`}>
            <svg viewBox="0 0 300 300" aria-hidden="true" focusable="false">
              <defs>
                <linearGradient id="class-timer-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#70e6f4" />
                  <stop offset="100%" stopColor="#8ea8ff" />
                </linearGradient>
              </defs>
              <circle className="cmc-class-timer__track" cx="150" cy="150" r="140" />
              <circle className="cmc-class-timer__progress" cx="150" cy="150" r="140" style={{ strokeDasharray: RING_CIRCUMFERENCE, strokeDashoffset: progressOffset }} />
            </svg>
            <div className="cmc-class-timer__readout">
              <span className="cmc-class-timer__time" aria-label={`${Math.floor(remaining / 60)} minutes ${remaining % 60} seconds`}>{formatTime(remaining)}</span>
              <span className="cmc-class-timer__time-label">{status === 'running' ? 'Time remaining' : status === 'paused' ? 'Paused' : status === 'finished' ? 'Completed' : 'Time limit'}</span>
            </div>
          </div>
          <div className="cmc-class-timer__controls">
            <button type="button" className="cmc-class-timer__start" onClick={start} disabled={status === 'running' || status === 'finished' || remaining === 0}>
              <Play className="h-4 w-4" aria-hidden="true" /> {status === 'paused' ? 'Resume' : 'Start'}
            </button>
            <button type="button" className="cmc-class-timer__secondary" onClick={pause} disabled={status !== 'running'}>
              <Pause className="h-4 w-4" aria-hidden="true" /> Pause
            </button>
            <button type="button" className="cmc-class-timer__secondary" onClick={stop} disabled={status === 'ready'}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset
            </button>
          </div>
          {status === 'finished' && !dismissed && (
            <div className="cmc-class-timer__done" role="alert">
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              <span>Time’s up — great work!</span>
              <button type="button" onClick={() => setDismissed(true)}>Dismiss</button>
            </div>
          )}
          <p className="cmc-class-timer__hint">Sound plays when the countdown ends. Use Reset to start over.</p>
        </div>
      </div>
    </article>
  );
}
