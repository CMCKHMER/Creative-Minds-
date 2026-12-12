// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { CommandPalette } from '../components/CommandPalette';
import { coreMemory } from '../lib/coreMemory';
import { readUniverseMemory } from '../lib/coreUniverseCatalog';
import type { DecisionContext } from '../lib/coreDecision';

afterEach(() => { cleanup(); coreMemory.setScope(undefined); localStorage.clear(); sessionStorage.clear(); });
function setup() {
  coreMemory.setScope('firebase:feedback-test');
  coreMemory.complete('game:affix-architect');
  const context = async (): Promise<DecisionContext> => ({ location: 'home', memory: coreMemory.getSnapshot(), catalog: readUniverseMemory(), survey: null, access: { account: true }, now: Date.now() });
  const onClose = vi.fn(); const onOpenPage = vi.fn();
  const view = render(<CommandPalette open onClose={onClose} onOpenPage={onOpenPage} decisionContext={context} />);
  return { ...view, context, onClose, onOpenPage };
}
describe('optional recommendation feedback', () => {
  it('records only explicit feedback once and does not navigate or close', async () => {
    const { onClose } = setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Helpful' }));
    expect(await screen.findByText('Thanks for your feedback.')).toBeTruthy();
    await waitFor(() => expect(coreMemory.getSnapshot().preferences.feedback).toMatchObject([{ type: 'PRACTICE', destination: 'games', context: 'home', response: 'helpful' }]));
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Helpful' })).toBeNull();
  });
  it('accepts the actual recommended route without fabricating a rating', async () => {
    const { onClose, onOpenPage } = setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Open practice' }));
    await waitFor(() => expect(onOpenPage).toHaveBeenCalledWith('games'));
    expect(onClose).toHaveBeenCalledOnce();
    expect(coreMemory.getSnapshot().preferences.feedback).toBeNull();
  });
  it('records an explicit not-for-me response without opening a destination', async () => {
    const { onClose, onOpenPage } = setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Not for me' }));
    await waitFor(() => expect(coreMemory.getSnapshot().preferences.feedback).toMatchObject([{ response: 'not-for-me', destination: 'games' }]));
    expect(onClose).not.toHaveBeenCalled(); expect(onOpenPage).not.toHaveBeenCalled();
  });
  it('displays the real content title and does not open a stale recommendation after access changes', async () => {
    coreMemory.setScope('firebase:feedback-test'); coreMemory.complete('game:affix-architect');
    let account = true;
    const context = async (): Promise<DecisionContext> => ({ location: 'home', memory: coreMemory.getSnapshot(), catalog: readUniverseMemory(), survey: null, access: { account }, now: Date.now() });
    const onOpenPage = vi.fn(); const onClose = vi.fn();
    render(<CommandPalette open onClose={onClose} onOpenPage={onOpenPage} decisionContext={context} />);
    expect(await screen.findByText('Affix Architect')).toBeTruthy();
    expect(screen.getByText(/select this activity there/)).toBeTruthy();
    account = false;
    fireEvent.click(screen.getByRole('button', { name: 'Open practice' }));
    await waitFor(() => expect(onClose).not.toHaveBeenCalled());
    expect(onOpenPage).not.toHaveBeenCalled();
  });
  it('finds a real catalog title and rechecks permission at selection', async () => {
    coreMemory.setScope('firebase:feedback-test'); let account = true;
    const context = async (): Promise<DecisionContext> => ({ location: 'home', memory: coreMemory.getSnapshot(), catalog: readUniverseMemory(), survey: null, access: { account }, now: Date.now() });
    const onOpenPage = vi.fn();
    render(<CommandPalette open onClose={vi.fn()} onOpenPage={onOpenPage} decisionContext={context} />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Affix Architect' } });
    expect(await screen.findByText(/Matching activity: Affix Architect/)).toBeTruthy();
    account = false;
    fireEvent.click(screen.getByRole('option', { name: /Learning games/i }));
    await waitFor(() => expect(onOpenPage).not.toHaveBeenCalled());
  });
  it('closing the palette is not negative feedback', () => {
    const { onClose } = setup();
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
    expect(coreMemory.getSnapshot().preferences.feedback).toBeNull();
  });
  it('does not ask about a search, access check or absent recommendation', () => {
    setup();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Recommend a learning game' } });
    expect(screen.queryByRole('button', { name: 'Helpful' })).toBeNull();
  });
});
