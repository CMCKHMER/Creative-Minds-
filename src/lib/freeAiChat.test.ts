import { describe, expect, it } from 'vitest';
import {
  FREEAI_DAILY_LIMIT,
  bumpFreeAiCount,
  freeAiCountKey,
  freeAiDayKey,
  freeAiLimitReached,
  readFreeAiCount,
  type FreeAiStorage,
} from './freeAiChat';

function fakeStorage(initial: Record<string, string> = {}): FreeAiStorage & { map: Map<string, string> } {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
  };
}

const DAY = new Date(2026, 11, 30); // 2026-12-30 local

describe('freeAiChat daily counter', () => {
  it('keys counts by account and local day', () => {
    expect(freeAiDayKey(DAY)).toBe('2026-12-30');
    expect(freeAiCountKey('uid-1', DAY)).toBe('cmc-freeai-count:uid-1:2026-12-30');
  });

  it('bumps, reads, and reports the limit at 5', () => {
    const storage = fakeStorage();
    expect(readFreeAiCount('uid-1', storage, DAY)).toBe(0);
    expect(freeAiLimitReached('uid-1', storage, DAY)).toBe(false);
    for (let i = 1; i <= FREEAI_DAILY_LIMIT; i++) {
      expect(bumpFreeAiCount('uid-1', storage, DAY)).toBe(i);
    }
    expect(readFreeAiCount('uid-1', storage, DAY)).toBe(FREEAI_DAILY_LIMIT);
    expect(freeAiLimitReached('uid-1', storage, DAY)).toBe(true);
  });

  it('isolates accounts and rolls over on a new day', () => {
    const storage = fakeStorage();
    for (let i = 0; i < FREEAI_DAILY_LIMIT; i++) bumpFreeAiCount('uid-1', storage, DAY);
    expect(freeAiLimitReached('uid-2', storage, DAY)).toBe(false);
    const NEXT = new Date(2026, 11, 31);
    expect(readFreeAiCount('uid-1', storage, NEXT)).toBe(0);
    expect(freeAiLimitReached('uid-1', storage, NEXT)).toBe(false);
  });

  it('treats missing or garbage storage values as zero', () => {
    const storage = fakeStorage({ [freeAiCountKey('uid-1', DAY)]: 'not-a-number' });
    expect(readFreeAiCount('uid-1', storage, DAY)).toBe(0);
    expect(bumpFreeAiCount('uid-1', storage, DAY)).toBe(1);
    expect(readFreeAiCount('uid-1', storage, DAY)).toBe(1);
  });
});
