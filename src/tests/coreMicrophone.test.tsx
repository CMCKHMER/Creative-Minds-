// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CommandPalette } from '../components/CommandPalette';
import { coreMemory } from '../lib/coreMemory';

class FakeRecognition {
  static instances: FakeRecognition[] = [];
  lang = ''; continuous = true; interimResults = true; maxAlternatives = 0;
  onstart: (() => void) | null = null; onend: (() => void) | null = null;
  onresult: ((event: any) => void) | null = null; onerror: ((event: any) => void) | null = null;
  start = vi.fn(() => this.onstart?.()); abort = vi.fn();
  constructor() { FakeRecognition.instances.push(this); }
}
const browser = window as unknown as { SpeechRecognition?: typeof FakeRecognition };
const openPage = vi.fn();
function setup() { return render(<CommandPalette open onClose={vi.fn()} onOpenPage={openPage} />); }
beforeEach(() => { browser.SpeechRecognition = FakeRecognition; FakeRecognition.instances = []; openPage.mockClear(); coreMemory.setScope('firebase:mic-test'); });
afterEach(() => { cleanup(); delete browser.SpeechRecognition; coreMemory.setScope(undefined); });

describe('Core microphone', () => {
  it('requires a click and puts a final transcript into the existing search without navigating', () => {
    setup(); expect(FakeRecognition.instances).toHaveLength(0);
    expect(screen.getByText(/browser may send audio/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Speak to Core' }));
    const recognizer = FakeRecognition.instances[0];
    expect(recognizer.start).toHaveBeenCalledOnce(); expect(recognizer.continuous).toBe(false);
    expect(screen.getByRole('button', { name: 'Stop listening' })).toBeTruthy();
    act(() => recognizer.onresult?.({ results: [Object.assign([{ transcript: 'library' }], { isFinal: true })] }));
    expect((screen.getByRole('combobox') as HTMLInputElement).value).toBe('library');
    expect(openPage).not.toHaveBeenCalled();
    expect(screen.getByText(/Transcript ready/)).toBeTruthy();
  });
  it('aborts on close, ignores stale callbacks and supports manual typing', () => {
    const view = setup(); fireEvent.click(screen.getByRole('button', { name: 'Speak to Core' }));
    const r = FakeRecognition.instances[0]; const stale = r.onresult;
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'games' } });
    expect(r.abort).toHaveBeenCalledOnce();
    act(() => stale?.({ results: [Object.assign([{ transcript: 'library' }], { isFinal: true })] }));
    expect((screen.getByRole('combobox') as HTMLInputElement).value).toBe('games');
    fireEvent.click(screen.getByRole('button', { name: 'Speak to Core' }));
    const next = FakeRecognition.instances[1]; view.rerender(<CommandPalette open={false} onClose={vi.fn()} onOpenPage={openPage} />);
    expect(next.abort).toHaveBeenCalledOnce();
  });
  it('handles denied permission, unavailable browsers, and account changes safely', () => {
    const view = setup(); fireEvent.click(screen.getByRole('button', { name: 'Speak to Core' }));
    const r = FakeRecognition.instances[0];
    act(() => { r.onerror?.({ error: 'not-allowed' }); r.onend?.(); });
    expect(screen.getByText(/permission was denied/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Speak to Core' }));
    const second = FakeRecognition.instances[1];
    act(() => coreMemory.setScope('firebase:another'));
    expect(second.abort).toHaveBeenCalledOnce();
    view.unmount(); delete browser.SpeechRecognition; setup();
    expect((screen.getByRole('button', { name: 'Speak to Core' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/unavailable in this browser/)).toBeTruthy();
  });
});
