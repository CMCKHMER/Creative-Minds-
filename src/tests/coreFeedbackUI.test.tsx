// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CommandPalette } from '../components/CommandPalette';
import { coreMemory } from '../lib/coreMemory';
import { readUniverseMemory } from '../lib/coreMemoryCatalog';
import type { DecisionContext } from '../lib/coreDecision';

afterEach(() => { cleanup(); coreMemory.setScope(undefined); localStorage.clear(); sessionStorage.clear(); });
function setup() {
  coreMemory.setScope('firebase:feedback-test');
  coreMemory.complete('game:affix-architect');
  const context = (): DecisionContext => ({ location: 'home', memory: coreMemory.getSnapshot(), catalog: readUniverseMemory(), survey: null, access: {}, now: Date.now() });
  const onClose = vi.fn();
  const view = render(<CommandPalette open onClose={onClose} onOpenPage={vi.fn()} decisionContext={context} />);
  return { ...view, context, onClose };
}
describe('optional recommendation feedback', () => {
  it('records only explicit feedback once and does not navigate or close', () => {
    const { onClose } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Helpful' }));
    expect(screen.getByText('Thanks for your feedback.')).toBeTruthy();
    expect(coreMemory.getSnapshot().preferences.feedback).toMatchObject([{ type: 'PRACTICE', destination: 'games', context: 'home', response: 'helpful' }]);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Helpful' })).toBeNull();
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
