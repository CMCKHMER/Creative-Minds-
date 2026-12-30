import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const root = resolve(process.cwd(), 'public');
const source = readFileSync(resolve(root, 'voice-quest-speech.js'), 'utf8');
const rpg = readFileSync(resolve(root, 'voice-quest-rpg.js'), 'utf8');
const html = readFileSync(resolve(root, 'voice-quest.html'), 'utf8');

function setup(play: () => Promise<void> = () => Promise.resolve()) {
  const audio: Array<{ src: string; playbackRate: number; onended: (() => void) | null; onerror: (() => void) | null; pause: () => void }> = [];
  const spoken: Array<{ text: string; rate: number; onend: (() => void) | null }> = [];
  class FakeAudio {
    src: string; playbackRate = 1; onended = null; onerror = null;
    constructor(src: string) { this.src = src; audio.push(this); }
    play() { return play(); }
    pause = vi.fn();
  }
  class Utterance {
    text: string; rate = 1; onend = null;
    constructor(text: string) { this.text = text; }
  }
  const win: any = {
    Audio: FakeAudio,
    SpeechSynthesisUtterance: Utterance,
    speechSynthesis: { speak: (u: typeof spoken[number]) => spoken.push(u), cancel: vi.fn() },
  };
  runInNewContext(source, { window: win });
  return { win, audio, spoken, player: win.CMCVoiceQuestSpeech.create() };
}

describe('Talk to me recorded RPG speech', () => {
  it('loads the player before the RPG and ships every mapped audio file', () => {
    const { win } = setup();
    expect(html.indexOf('voice-quest-speech.js')).toBeGreaterThan(0);
    expect(html.indexOf('voice-quest-speech.js')).toBeLessThan(html.indexOf('voice-quest-rpg.js'));
    expect(rpg).toContain('npcSpeech.stop()');
    const entries = Object.entries(win.CMCVoiceQuestSpeech.clips) as [string, string][];
    expect(entries).toHaveLength(42);
    // Name-bearing lines are recorded with a generic "friend" vocative; map the
    // RPG source templates back to that form (and drop Dara's optional mood clause).
    const rpgTemplate = rpg
      .split("${st.memory.mood ? `Last time you felt ${st.memory.mood}. ` : ''}").join('')
      .split('${st.player.name}').join('friend');
    // Fruit/place lines are recorded per value choice; expand the templates so
    // every recorded variant can be matched against the RPG source.
    const expand = (s: string, re: RegExp, values: string[]) =>
      [s, ...values.map((v) => s.replace(re, v))];
    const haystacks = [
      ...expand(rpgTemplate, /\$\{st\.memory\.favFruit[^}]*\}/g, ['sweet mango', 'dragonfruit', 'iced coffee']),
      ...expand(rpgTemplate, /\$\{st\.memory\.favPlace[^}]*\}/g, ['Festival Plaza', 'Mekong Park', 'Wat Santipheap Temple']),
    ];
    for (const [line, file] of entries) {
      expect(haystacks.some((h) => h.includes(line))).toBe(true);
      const filePath = resolve(root, 'voice-quest-audio', file);
      expect(existsSync(filePath)).toBe(true);
      expect(readFileSync(filePath).length).toBeGreaterThan(1000);
    }
  });
  it('plays recorded lines slowly and stops animations when cancelled', () => {
    const { player, audio, spoken } = setup();
    const onStart = vi.fn(), onEnd = vi.fn();
    player.play('Hello! Welcome to Phum Lotus Village! My name is Dara. Say hello and tell me your name!', { slow: true, onStart, onEnd });
    expect(audio[0].src).toBe('./voice-quest-audio/dara-welcome.mp3');
    expect(audio[0].playbackRate).toBe(0.75);
    expect(spoken).toHaveLength(0);
    expect(onStart).toHaveBeenCalledOnce();
    player.stop();
    expect(audio[0].pause).toHaveBeenCalledOnce();
    expect(onEnd).toHaveBeenCalledOnce();
  });
  it('uses device speech for dynamic text and falls back on playback failure', async () => {
    const { player, audio, spoken } = setup(() => Promise.reject(new Error('blocked')));
    player.play('Hello, Alex!', { slow: true });
    expect(spoken[0].text).toBe('Hello, Alex!');
    expect(spoken[0].rate).toBe(0.72);
    player.play('Hello! Welcome to Phum Lotus Village! My name is Dara. Say hello and tell me your name!', {});
    await Promise.resolve();
    expect(audio).toHaveLength(1);
    expect(spoken[1].text).toContain('Phum Lotus Village');
  });
  it('does not let a stale rejected recording restart after stop', async () => {
    let reject!: (reason: Error) => void;
    const { player, spoken } = setup(() => new Promise<void>((_, r) => { reject = r; }));
    const onEnd = vi.fn();
    player.play('Hello! Welcome to Phum Lotus Village! My name is Dara. Say hello and tell me your name!', { onEnd });
    player.stop();
    reject(new Error('late failure'));
    await Promise.resolve();
    expect(spoken).toHaveLength(0);
    expect(onEnd).toHaveBeenCalledOnce();
  });
});
