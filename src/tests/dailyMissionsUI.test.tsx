// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { CommandPalette } from '../components/CommandPalette';
import { coreMemory } from '../lib/coreMemory';
import { readUniverseMemory } from '../lib/coreMemoryCatalog';
import type { DecisionContext } from '../lib/coreDecision';

afterEach(() => { cleanup(); coreMemory.setScope(undefined); sessionStorage.clear(); localStorage.clear(); vi.useRealTimers(); });
function setup() {
  coreMemory.setScope('firebase:mission-test');
  let account = true;
  const context = (): DecisionContext => ({ location: 'home', memory: coreMemory.getSnapshot(), catalog: readUniverseMemory(), access: { account }, survey: null, now: Date.now() });
  const onOpenPage = vi.fn(); const onClose = vi.fn();
  const view = render(<CommandPalette open decisionContext={context} onOpenPage={onOpenPage} onClose={onClose} />);
  return { ...view, context, onOpenPage, onClose, setAccount: (next: boolean) => { account = next; } };
}
describe('daily mission in the Core palette', () => {
  it('shows a compact discovery mission and persists one replacement across reload', () => {
    const { unmount } = setup();
    const section = screen.getByLabelText('Daily missions');
    expect(section.hasAttribute('open')).toBe(false);
    fireEvent.click(within(section).getByText(/Daily missions/));
    expect(within(section).getByText(/no assessment of your ability/i)).toBeTruthy();
    fireEvent.click(within(section).getByRole('button', { name: /Replace discovery mission/i }));
    expect(within(section).getByText(/Previous discovery mission: REPLACED/)).toBeTruthy();
    expect(within(section).queryByRole('button', { name: /Replace discovery mission/i })).toBeNull();
    unmount(); setup();
    expect(screen.getByText(/Previous discovery mission: REPLACED/)).toBeTruthy();
  });
  it('rechecks account access before opening a previously available mission', () => {
    coreMemory.setScope('firebase:mission-test'); coreMemory.complete('game:context-clue-sleuth');
    const { setAccount, onOpenPage, onClose } = setup();
    const panel = screen.getByLabelText('Daily missions'); fireEvent.click(within(panel).getByText(/Daily missions/));
    expect(within(panel).getByText(/You recently completed this activity/)).toBeTruthy();
    const button = within(panel).getByRole('button', { name: 'Open Context Clue Sleuth' });
    setAccount(false); fireEvent.click(button);
    expect(onOpenPage).not.toHaveBeenCalled(); expect(onClose).not.toHaveBeenCalled();
  });
  it('marks discovery complete only after an actual scoped destination arrival', async () => {
    setup();
    await new Promise((resolve) => setTimeout(resolve, 10));
    act(() => { coreMemory.arrive('interactive-demo'); });
    expect(screen.getByText(/1\/1 completed/)).toBeTruthy();
    expect(screen.getByText('COMPLETED')).toBeTruthy();
  });
  it('does not show a prior account’s plan after an identity switch', () => {
    setup();
    fireEvent.click(screen.getByText(/Daily missions/));
    fireEvent.click(screen.getByRole('button', { name: /Replace discovery mission/i }));
    act(() => coreMemory.setScope('firebase:another-user'));
    expect(screen.queryByText(/Previous discovery mission: REPLACED/)).toBeNull();
  });
});
