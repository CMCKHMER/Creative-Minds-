import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createCoreVoicePreferences } from '../lib/coreVoicePreferences';

describe('Core voice preferences', () => {
  it('defaults silent and isolates account, guest and unresolved identity', () => {
    const data = new Map<string, unknown>();
    const prefs = createCoreVoicePreferences({ read: scope => data.get(String(scope)), write: (scope, value) => { data.set(String(scope), value); } });
    prefs.setMode('GUIDE');
    expect(prefs.getSnapshot().ready).toBe(false);
    prefs.setScope('firebase:one'); prefs.setMode('GUIDE');
    prefs.setScope('firebase:two'); expect(prefs.getSnapshot().mode).toBe('SILENT');
    prefs.setScope(null); expect(prefs.getSnapshot().mode).toBe('SILENT');
    prefs.setScope('firebase:one'); expect(prefs.getSnapshot().mode).toBe('GUIDE');
    prefs.toggle(); expect(prefs.getSnapshot().mode).toBe('SILENT');
    prefs.toggle(); expect(prefs.getSnapshot().mode).toBe('GUIDE');
    prefs.setScope(undefined); expect(prefs.getSnapshot()).toEqual({ mode: 'SILENT', last: 'ESSENTIAL', ready: false });
  });
});

describe('Core speech adapter', () => {
  function setup(available = true) {
    const spoken: any[] = [];
    const events: string[] = [];
    const cancel = vi.fn();
    function Utterance(this: any, text: string) { this.text = text; }
    const window: any = { setTimeout, clearTimeout };
    if (available) { window.SpeechSynthesisUtterance = Utterance; window.speechSynthesis = { speak: (u: any) => spoken.push(u), cancel, getVoices: () => [] }; }
    runInNewContext(readFileSync('public/assets/js/cmc-core-speech.js', 'utf8'), { window });
    const speech = window.CMCCoreSpeech.create((event: string) => events.push(event));
    const node = { isConnected: true, textContent: 'Visible approved caption.', closest: () => null };
    return { speech, node, spoken, cancel, events };
  }
  it('is silent by default, respects categories and speaks exactly the caption', () => {
    const { speech, node, spoken, events } = setup();
    expect(speech.speak(node, 'essential')).toBe(false);
    speech.setMode('ESSENTIAL'); expect(speech.speak(node, 'guide')).toBe(false);
    expect(speech.speak(node, 'essential')).toBe(true);
    expect(spoken[0].text).toBe(node.textContent);
    spoken[0].onstart(); spoken[0].onend(); expect(events).toEqual(['speaking', 'finished']);
  });
  it('cancels on replacement, changed caption and mute, ignoring stale callbacks', () => {
    const { speech, node, spoken, cancel, events } = setup();
    speech.setMode('GUIDE'); speech.speak(node, 'guide'); spoken[0].onstart();
    speech.speak(node, 'guide'); spoken[0].onend(); expect(cancel).toHaveBeenCalledTimes(1);
    node.textContent = 'Changed'; speech.checkCaption(); expect(cancel).toHaveBeenCalledTimes(2);
    speech.speak(node, 'essential'); speech.setMode('SILENT'); expect(cancel).toHaveBeenCalledTimes(3);
    expect(events.filter(e => e === 'finished')).toHaveLength(3);
  });
  it('queues only one guide caption and discards stale or cancelled captions', () => {
    const { speech, node, spoken, cancel } = setup();
    const recommendation = { isConnected: true, textContent: 'This destination matches your request.', closest: () => null };
    speech.setMode('GUIDE'); speech.speak(node, 'guide');
    expect(speech.speakWhenIdle(recommendation, 'guide')).toBe(true);
    expect(spoken).toHaveLength(1);
    spoken[0].onend(); expect(spoken).toHaveLength(2);
    expect(spoken[1].text).toBe(recommendation.textContent);
    speech.speakWhenIdle(recommendation, 'guide'); recommendation.textContent = 'Changed';
    spoken[1].onend(); expect(spoken).toHaveLength(2);
    speech.speak(node, 'guide'); speech.speakWhenIdle(recommendation, 'guide');
    speech.setMode('ESSENTIAL'); expect(cancel).toHaveBeenCalledTimes(1);
    spoken[2].onend(); expect(spoken).toHaveLength(3);
  });
  it('falls back without synthesis and rejects hidden or long captions', () => {
    const { speech, node, events } = setup(false);
    speech.setMode('ESSENTIAL'); expect(speech.speak(node, 'essential')).toBe(false); expect(events).toContain('unavailable');
    node.textContent = 'x'.repeat(181); expect(speech.speak(node, 'essential')).toBe(false);
    node.textContent = 'Visible'; node.isConnected = false; expect(speech.speak(node, 'essential')).toBe(false);
  });
});

describe('Core greeting clip', () => {
  const GREETING = 'Welcome to CMC Universe. Choose a destination to explore.';
  const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
  function clipSetup(play: () => Promise<void>, parts?: Record<string, string>) {
    const events: string[] = [];
    const spoken: any[] = [];
    const cancel = vi.fn();
    const fetched: string[] = [];
    function Utterance(this: any, text: string) { this.text = text; }
    const clips: any[] = [];
    const blobs: any[] = [];
    class FakeAudio {
      src: string; preload = ''; paused = true;
      onplaying: (() => void) | null = null;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(src: string) { this.src = src; clips.push(this); }
      play() { this.paused = false; return play(); }
      pause() { this.paused = true; }
    }
    const window: any = {
      setTimeout, clearTimeout, Promise,
      atob: (b64: string) => Buffer.from(b64, 'base64').toString('binary'),
      Blob: class { parts: unknown[]; type: string; constructor(parts: unknown[], type: string) { this.parts = parts; this.type = type; blobs.push(this); } },
      URL: { createObjectURL: () => 'blob:greeting-clip' },
      Audio: FakeAudio,
      SpeechSynthesisUtterance: Utterance,
      speechSynthesis: { speak: (u: any) => spoken.push(u), cancel, getVoices: () => [] },
    };
    if (parts) {
      window.fetch = (url: string) => {
        fetched.push(url);
        const body = parts[url.split('/').pop() as string];
        return Promise.resolve(body === undefined ? { ok: false } : { ok: true, text: () => Promise.resolve(body) });
      };
    }
    runInNewContext(readFileSync('public/assets/js/cmc-core-speech.js', 'utf8'), { window });
    // Injected clip factory (or none) — the built-in parts loader needs `fetch`,
    // which stays absent here unless `parts` is given.
    const speech = window.CMCCoreSpeech.create((event: string) => events.push(event),
      parts ? undefined : { greetingAudio: () => Promise.resolve('blob:greeting-clip') });
    const node = { isConnected: true, textContent: GREETING, closest: () => null };
    return { speech, node, spoken, cancel, clips, blobs, events, fetched };
  }

  it('voices the welcome caption with the bundled clip instead of the device voice', async () => {
    const { speech, node, spoken, cancel, clips, events } = clipSetup(() => Promise.resolve());
    speech.setMode('ESSENTIAL');
    expect(speech.speak(node, 'essential')).toBe(true);
    await tick();
    expect(clips).toHaveLength(1);
    expect(clips[0].src).toBe('blob:greeting-clip');
    expect(spoken).toHaveLength(0);
    expect(cancel).not.toHaveBeenCalled();
    clips[0].onplaying(); clips[0].onended();
    expect(events).toEqual(['speaking', 'finished']);
  });

  it('keeps the device voice for every other caption', async () => {
    const { speech, spoken, clips } = clipSetup(() => Promise.resolve());
    speech.setMode('ESSENTIAL');
    const other = { isConnected: true, textContent: 'Coordinates resolved. A new sector has been charted.', closest: () => null };
    expect(speech.speak(other, 'essential')).toBe(true);
    await tick();
    expect(clips).toHaveLength(0);
    expect(spoken).toHaveLength(1);
    expect(spoken[0].text).toBe(other.textContent);
  });

  it('mutes and stops the clip like any utterance', async () => {
    const { speech, node, clips, events, cancel } = clipSetup(() => Promise.resolve());
    speech.setMode('GUIDE');
    expect(speech.speak(node, 'essential')).toBe(true);
    await tick();
    expect(clips).toHaveLength(1);
    speech.setMode('SILENT');
    expect(clips[0].paused).toBe(true);
    expect(events).toEqual(['finished']);
    expect(cancel).not.toHaveBeenCalled();
  });

  it('falls back to the device voice when the clip cannot play', async () => {
    const { speech, node, spoken, events } = clipSetup(() => Promise.reject(new Error('autoplay blocked')));
    speech.setMode('ESSENTIAL');
    expect(speech.speak(node, 'essential')).toBe(true);
    await tick();
    expect(spoken).toHaveLength(1);
    expect(spoken[0].text).toBe(GREETING);
    expect(events).not.toContain('speaking');
  });

  it('assembles the bundled parts, decodes them and plays the clip', async () => {
    const { speech, node, spoken, clips, blobs, fetched } = clipSetup(() => Promise.resolve(), {
      'part1.b64': 'QUJD\n', 'part2.b64': 'RA==\n', 'part3.b64': '', 'part4.b64': '', 'part5.b64': '', 'part6.b64': '', 'part7.b64': '', 'part8.b64': '',
    });
    speech.setMode('ESSENTIAL');
    expect(speech.speak(node, 'essential')).toBe(true);
    await tick();
    expect(fetched.map((url: string) => url.split('/').pop())).toEqual(['part1.b64', 'part2.b64', 'part3.b64', 'part4.b64', 'part5.b64', 'part6.b64', 'part7.b64', 'part8.b64']);
    expect(clips).toHaveLength(1);
    expect(clips[0].src).toBe('blob:greeting-clip');
    const bytes = blobs[0].parts[0] as Uint8Array;
    expect([...bytes]).toEqual([65, 66, 67, 68]); // "ABCD" — parts joined, whitespace stripped, decoded
    expect(spoken).toHaveLength(0);
  });

  it('falls back to the device voice when a part is missing or corrupt', async () => {
    const { speech, node, spoken, clips } = clipSetup(() => Promise.resolve(), {
      'part1.b64': 'QUJD\n', 'part2.b64': '', 'part3.b64': '', 'part4.b64': '', 'part5.b64': '', 'part6.b64': '', 'part7.b64': '', 'part8.b64': '!!!corrupt!!!',
    });
    speech.setMode('ESSENTIAL');
    expect(speech.speak(node, 'essential')).toBe(true);
    await tick();
    expect(clips).toHaveLength(0);
    expect(spoken).toHaveLength(1);
    expect(spoken[0].text).toBe(GREETING);
  });
});
