// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { BrainInspector } from '../components/BrainInspector';
import { coreMemory, createCoreMemory } from '../lib/coreMemory';
import { decideCore, type DecisionContext, type DecisionTrace } from '../lib/coreDecision';
import { readUniverseMemory } from '../lib/coreMemoryCatalog';

function context(): DecisionContext { return { location: 'home', memory: coreMemory.getSnapshot(), catalog: readUniverseMemory(), access: {}, survey: null, now: Date.now() }; }
afterEach(() => { cleanup(); coreMemory.setScope(undefined); localStorage.clear(); sessionStorage.clear(); vi.restoreAllMocks(); });

describe('development Brain Inspector', () => {
  it('shows honest unavailable health values and isolated, actionable simulations', () => {
    coreMemory.setScope('firebase:real-user');
    render(<BrainInspector decisionContext={context} />);
    fireEvent.click(screen.getByRole('button', { name: /Brain Inspector · DEV/i }));
    const panel = screen.getByTestId('brain-inspector');
    expect(within(panel).getByText(/No external AI service in Core decision path/)).toBeTruthy();
    expect(within(panel).getAllByText(/Not instrumented/).length).toBeGreaterThan(2);
    fireEvent.click(within(panel).getByRole('button', { name: 'Simulate returning user' }));
    expect(within(panel).getByText(/Isolated returning test user/)).toBeTruthy();
    expect(within(panel).getAllByText(/Affix Architect/).length).toBeGreaterThan(0);
    expect(coreMemory.getSnapshot().learning.completedActivities).toBeNull();
    fireEvent.click(within(panel).getByRole('button', { name: 'Trigger AI failure (simulation)' }));
    expect(within(panel).getByText(/Voice unavailable; decision and navigation are unaffected/)).toBeTruthy();
    fireEvent.click(within(panel).getByRole('button', { name: 'Simulate new user' }));
    expect(within(panel).getByText(/Isolated new test user/)).toBeTruthy();
    expect(within(panel).getByText(/Unknown signal/)).toBeTruthy();
    fireEvent.click(within(panel).getByRole('button', { name: 'Trigger offline mode (simulation)' }));
    expect(within(panel).getByText(/offline on/)).toBeTruthy();
    fireEvent.click(within(panel).getByRole('button', { name: 'Reset test-user memory' }));
    expect(coreMemory.getSnapshot().learning.completedActivities).toBeNull();
  });
  it('clears only the live session after confirmation, retaining scoped learning and revoking old callbacks', () => {
    coreMemory.setScope('firebase:real-user'); coreMemory.complete('game:affix-architect'); coreMemory.arrive('games');
    const guard = coreMemory.captureIdentity(); vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<BrainInspector decisionContext={context} />); fireEvent.click(screen.getByRole('button', { name: /Brain Inspector · DEV/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear session memory' }));
    expect(coreMemory.getSnapshot().session.currentDestination).toBeNull();
    expect(coreMemory.getSnapshot().learning.completedActivities).toHaveLength(1);
    expect(guard()).toBe(false);
  });
  it('exports only bounded aggregate diagnostics, not identifiers or raw learning records', async () => {
    coreMemory.setScope('firebase:secret-identifier'); coreMemory.complete('game:affix-architect');
    let blob: Blob | undefined;
    const originalCreate = URL.createObjectURL; URL.createObjectURL = vi.fn((value) => { blob = value as Blob; return 'blob:diagnostic'; });
    const originalRevoke = URL.revokeObjectURL; URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(<BrainInspector decisionContext={context} />); fireEvent.click(screen.getByRole('button', { name: /Brain Inspector · DEV/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Export diagnostic report' }));
    expect(blob).toBeDefined();
    const text = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(reader.error); reader.readAsText(blob!); });
    const report = JSON.parse(text);
    expect(report.session.completedCount).toBe(1);
    expect(text).not.toMatch(/secret-identifier|affix-architect|firebase:|correct|answers|password|token/i);
    URL.createObjectURL = originalCreate; URL.revokeObjectURL = originalRevoke;
  });
  it('collects actual policy trace without changing its deterministic decision', () => {
    const local = new Map<string, unknown>(); const store = createCoreMemory({ read: (_, k) => local.get(k), write: (_, k, v) => local.set(k, v), now: () => 1 });
    store.setScope('firebase:sample');
    const base = context();
    const catalog = { ...base.catalog, destinations: base.catalog.destinations.map((item) => item.id === 'brain-lounge' ? { ...item, connectedDestinations: ['games'] } : item) };
    const ctx = { ...base, catalog, location: 'brain-lounge', memory: store.getSnapshot() };
    const trace: DecisionTrace[] = []; const decision = decideCore(ctx, { type: 'next' }, trace);
    expect(decision).toEqual(decideCore(ctx));
    expect(trace.some((item) => item.route === 'games' && item.outcome === 'Highest score')).toBe(true);
    expect(trace.some((item) => item.outcome === 'No positive grounded score')).toBe(true);
  });
});
