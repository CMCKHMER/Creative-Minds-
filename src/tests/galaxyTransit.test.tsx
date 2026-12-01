// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { portalCamera, portalStyle, readPortalOrigin } from '../lib/portalFlight';
import { useGalaxyTransit } from '../hooks/useGalaxyTransit';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('galaxy transit', () => {
  it('arrives after one jump and ignores duplicate activation', () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const { result } = renderHook(() => useGalaxyTransit());
    const arrive = vi.fn();
    act(() => result.current.startFlight({ title: 'Research Labs', route: 'gep-isec' }, arrive));
    act(() => result.current.startFlight({ title: 'Ignored duplicate', route: 'library' }, arrive));
    expect(result.current.flight?.title).toBe('Research Labs');
    expect(arrive).not.toHaveBeenCalled();
    act(() => vi.runAllTimers());
    expect(arrive).toHaveBeenCalledTimes(1);
    expect(result.current.flight).toBeNull();
  });

  it('skips motion without delaying the route', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { result } = renderHook(() => useGalaxyTransit());
    const arrive = vi.fn();
    act(() => result.current.startFlight({ title: 'Knowledge Vault', route: 'library' }, arrive));
    expect(arrive).toHaveBeenCalledTimes(1);
    expect(result.current.flight).toBeNull();
  });

  it('cancels pending travel if the user presses Escape or navigates elsewhere', () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const { result } = renderHook(() => useGalaxyTransit());
    const arrive = vi.fn();
    for (const event of [new KeyboardEvent('keydown', { key: 'Escape' }), new Event('hashchange')]) {
      act(() => result.current.startFlight({ title: 'TOEFL World', route: 'toefl-junior-assessments' }, arrive));
      act(() => { window.dispatchEvent(event); });
      act(() => vi.runAllTimers());
      expect(result.current.flight).toBeNull();
      expect(arrive).not.toHaveBeenCalled();
    }
  });
});


describe('portal camera', () => {
  it('starts at the selected planet and passes the last ring before landing', () => {
    const origin = { x: .85, y: .23 };
    expect(portalCamera(0, origin)).toEqual({ ...origin, z: 0 });
    expect(portalCamera(.32, origin).z).toBe(20);
    expect(portalCamera(1, origin)).toEqual({ x: .5, y: .48, z: 143 });
    expect(portalCamera(.75).z).toBeGreaterThan(portalCamera(.6).z);
  });

  it('uses different travel modes and validates positions from the sphere', () => {
    expect(portalStyle('interactive-demo').mode).toBe('wormhole');
    expect(portalStyle('toefl-junior-assessments').mode).toBe('portal');
    expect(portalStyle('brain-lounge').mode).toBe('warp');
    expect(readPortalOrigin({ x: .2, y: .9 })).toEqual({ x: .2, y: .9 });
    expect(readPortalOrigin({ x: NaN, y: Infinity })).toBeUndefined();
    expect(readPortalOrigin({ x: .2, y: -1 })).toBeUndefined();
  });
});
