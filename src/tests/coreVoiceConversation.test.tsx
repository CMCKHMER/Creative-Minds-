// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { useCoreVoiceConversation } from '../hooks/useCoreVoiceConversation';
import { CommandPalette } from '../components/CommandPalette';
import { coreMemory } from '../lib/coreMemory';
import { coreVoicePreferences } from '../lib/coreVoicePreferences';
import { coreSpokenReply } from '../lib/coreSpokenReply';

class Recognition {
  static instances: Recognition[] = [];
  lang = ''; continuous = true; interimResults = true; maxAlternatives = 0;
  onstart: (() => void) | null = null; onend: (() => void) | null = null;
  onresult: ((event: any) => void) | null = null; onerror: ((event: any) => void) | null = null; onnomatch: (() => void) | null = null;
  start = vi.fn(() => this.onstart?.()); abort = vi.fn();
  constructor() { Recognition.instances.push(this); }
}
class Utterance { text: string; lang = ''; rate = 1; pitch = 1; volume = 1; voice = null; onstart: (() => void) | null = null; onend: (() => void) | null = null; onerror: (() => void) | null = null; constructor(text: string) { this.text = text; } }
const browser = window as any;
const speak = vi.fn(); const cancel = vi.fn(); const navigate = vi.fn();
function setup() { return render(<CommandPalette open onClose={vi.fn()} onOpenPage={navigate} onNavigateVoice={async (route) => { navigate(route); return true; }} />); }
beforeEach(() => {
  Recognition.instances = []; speak.mockClear(); cancel.mockClear(); navigate.mockClear();
  browser.SpeechRecognition = Recognition; browser.SpeechSynthesisUtterance = Utterance;
  browser.speechSynthesis = { speak, cancel, getVoices: () => [] };
  coreMemory.setScope('firebase:voice-test'); coreVoicePreferences.setScope('firebase:voice-test'); coreVoicePreferences.setMode('SILENT');
});
afterEach(() => { cleanup(); delete browser.SpeechRecognition; delete browser.SpeechSynthesisUtterance; delete browser.speechSynthesis; coreMemory.setScope(undefined); coreVoicePreferences.setScope(undefined); localStorage.clear(); });

describe('Core voice conversation', () => {
  it('starts only on request, transcribes, and speaks exactly the visible catalog response', async () => {
    coreVoicePreferences.setMode('ESSENTIAL'); setup();
    expect(Recognition.instances).toHaveLength(0); expect(screen.getByText(/browser may send audio/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Talk to Core' }));
    const recognizer = Recognition.instances[0]; expect(recognizer.start).toHaveBeenCalledOnce(); expect(recognizer.continuous).toBe(false);
    act(() => recognizer.onresult?.({ results: [Object.assign([{ transcript: 'library' }], { isFinal: true })] }));
    expect((screen.getByRole('combobox') as HTMLInputElement).value).toBe('library');
    const response = coreSpokenReply('library', false);
    await waitFor(() => expect(screen.getByText(response)).toBeTruthy());
    await waitFor(() => expect(speak).toHaveBeenCalledOnce());
    expect(speak.mock.calls[0][0].text).toBe(response); expect(navigate).not.toHaveBeenCalled();
  });
  it('delivers a recognition result to the latest committed callback after a rerender', () => {
    const first = vi.fn(); const latest = vi.fn();
    const hook = renderHook(({ callback }) => useCoreVoiceConversation(true, callback), { initialProps: { callback: first } });
    act(() => hook.result.current.start());
    const recognizer = Recognition.instances[0];
    hook.rerender({ callback: latest });
    act(() => recognizer.onresult?.({ results: [Object.assign([{ transcript: 'library' }], { isFinal: true })] }));
    expect(first).not.toHaveBeenCalled(); expect(latest).toHaveBeenCalledWith('library');
  });
  it('keeps interim-only speech as editable text without automatically responding', () => {
    coreVoicePreferences.setMode('ESSENTIAL'); setup();
    fireEvent.click(screen.getByRole('button', { name: 'Talk to Core' }));
    const rec = Recognition.instances[0];
    expect(rec.interimResults).toBe(true);
    act(() => rec.onresult?.({ results: [Object.assign([{ transcript: 'library' }], { isFinal: false })] }));
    expect(screen.getByText('Hearing: library')).toBeTruthy();
    act(() => rec.onend?.());
    expect((screen.getByRole('combobox') as HTMLInputElement).value).toBe('library');
    expect(screen.getByText(/Speech was not finalized/)).toBeTruthy();
    expect(speak).not.toHaveBeenCalled(); expect(navigate).not.toHaveBeenCalled();
  });
  it('respects silent mode and handles unmatched requests honestly', async () => {
    setup(); fireEvent.click(screen.getByRole('button', { name: 'Talk to Core' }));
    act(() => Recognition.instances[0].onresult?.({ results: [Object.assign([{ transcript: 'zzzzunknown' }], { isFinal: true })] }));
    await waitFor(() => expect(screen.getByText(/could not find that in the CMC catalog/i)).toBeTruthy()); expect(speak).not.toHaveBeenCalled();
  });
  it('cancels on typing and scope changes, ignoring stale results', () => {
    setup(); fireEvent.click(screen.getByRole('button', { name: 'Talk to Core' }));
    const old = Recognition.instances[0]; const late = old.onresult;
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'games' } }); expect(old.abort).toHaveBeenCalledOnce();
    act(() => late?.({ results: [Object.assign([{ transcript: 'library' }], { isFinal: true })] }));
    expect((screen.getByRole('combobox') as HTMLInputElement).value).toBe('games');
    fireEvent.click(screen.getByRole('button', { name: 'Talk to Core' }));
    act(() => coreMemory.setScope('firebase:another')); expect(Recognition.instances[1].abort).toHaveBeenCalledOnce();
  });
  it('requires HTTPS outside secure contexts before requesting speech recognition', () => {
    const originalSecureContext = Object.getOwnPropertyDescriptor(window, 'isSecureContext');
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: false });
    try {
      setup(); fireEvent.click(screen.getByRole('button', { name: 'Talk to Core' }));
      expect(Recognition.instances).toHaveLength(0);
      expect(screen.getByText(/requires a secure HTTPS page/)).toBeTruthy();
    } finally {
      if (originalSecureContext) Object.defineProperty(window, 'isSecureContext', originalSecureContext);
      else Reflect.deleteProperty(window, 'isSecureContext');
    }
  });

  it('reports denied permission and supports browsers without recognition', () => {
    const view = setup(); fireEvent.click(screen.getByRole('button', { name: 'Talk to Core' }));
    act(() => Recognition.instances[0].onerror?.({ error: 'not-allowed' }));
    expect(screen.getByText(/permission was denied/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Talk to Core' }));
    expect(Recognition.instances).toHaveLength(1);
    expect(screen.getByText(/access is blocked/)).toBeTruthy();
    view.unmount(); delete browser.SpeechRecognition; setup();
    expect((screen.getByRole('button', { name: 'Talk to Core' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/unavailable in this browser/)).toBeTruthy();
  });

  it.each([
    ['no-speech', /No speech heard/],
    ['audio-capture', /No microphone was found/],
    ['network', /needs a network connection/],
  ])('recovers from recognition error %s with typed fallback', (error, message) => {
    setup(); fireEvent.click(screen.getByRole('button', { name: 'Talk to Core' }));
    const recognizer = Recognition.instances[0];
    act(() => recognizer.onerror?.({ error }));
    expect(screen.getByText(message)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Talk to Core' }).getAttribute('aria-pressed')).toBe('false');
    expect(speak).not.toHaveBeenCalled();
  });

  it('interrupts spoken output on repeated activation and allows a fresh recognition turn', async () => {
    coreVoicePreferences.setMode('ESSENTIAL'); setup();
    const mic = () => screen.getByRole('button', { name: /Talk to Core|Stop listening/ });
    fireEvent.click(mic());
    act(() => Recognition.instances[0].onresult?.({ results: [Object.assign([{ transcript: 'open pricing' }], { isFinal: true })] }));
    await waitFor(() => expect(speak).toHaveBeenCalledOnce());
    fireEvent.click(mic());
    expect(cancel).toHaveBeenCalled();
    expect(Recognition.instances).toHaveLength(2);
    expect(Recognition.instances[1].start).toHaveBeenCalledOnce();
  });

  it('cancels speech on page hide and returns the voice lifecycle to idle', async () => {
    coreVoicePreferences.setMode('ESSENTIAL'); setup();
    fireEvent.click(screen.getByRole('button', { name: 'Talk to Core' }));
    act(() => Recognition.instances[0].onresult?.({ results: [Object.assign([{ transcript: 'what can I say' }], { isFinal: true })] }));
    await waitFor(() => expect(speak).toHaveBeenCalledOnce());
    const originalHidden = Object.getOwnPropertyDescriptor(document, 'hidden');
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    try {
      act(() => document.dispatchEvent(new Event('visibilitychange')));
      expect(cancel).toHaveBeenCalled();
      await waitFor(() => expect(screen.getAllByText('IDLE').length).toBeGreaterThan(0));
    } finally {
      if (originalHidden) Object.defineProperty(document, 'hidden', originalHidden);
      else Reflect.deleteProperty(document, 'hidden');
    }
  });

  it('keeps the visible response available when speech synthesis errors', async () => {
    coreVoicePreferences.setMode('ESSENTIAL'); setup();
    fireEvent.click(screen.getByRole('button', { name: 'Talk to Core' }));
    act(() => Recognition.instances[0].onresult?.({ results: [Object.assign([{ transcript: 'what can I say' }], { isFinal: true })] }));
    await waitFor(() => expect(speak).toHaveBeenCalledOnce());
    act(() => speak.mock.calls[0][0].onerror?.());
    expect(screen.getByText(/Voice playback unavailable/)).toBeTruthy();
    expect(screen.getAllByText(/Voice help is ready in this panel/)).toHaveLength(2);
  });
});
