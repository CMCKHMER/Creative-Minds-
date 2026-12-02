import type { MemoryScope } from './coreMemory';

export type CoreVoiceMode = 'SILENT' | 'ESSENTIAL' | 'GUIDE';
type AudibleMode = Exclude<CoreVoiceMode, 'SILENT'>;
export type CoreVoicePreference = Readonly<{ mode: CoreVoiceMode; last: AudibleMode; ready: boolean }>;
const prefix = 'cmc-core-voice-v1:';
const guestKey = `${prefix}guest`;

/** Device-local, account-scoped preferences. Unresolved identity is always silent. */
export function createCoreVoicePreferences(io: { read: (scope: MemoryScope) => unknown; write: (scope: MemoryScope, value: { mode: CoreVoiceMode; last: AudibleMode }) => void }) {
  let scope: MemoryScope = undefined;
  let snapshot: CoreVoicePreference = Object.freeze({ mode: 'SILENT', last: 'ESSENTIAL', ready: false });
  const listeners = new Set<() => void>();
  const emit = (next: CoreVoicePreference) => { if (next.mode === snapshot.mode && next.last === snapshot.last && next.ready === snapshot.ready) return; snapshot = Object.freeze(next); listeners.forEach((fn) => fn()); };
  const read = (): CoreVoicePreference => {
    if (scope === undefined) return { mode: 'SILENT' as const, last: 'ESSENTIAL' as const, ready: false };
    let raw: unknown;
    try { raw = io.read(scope); } catch { /* default silent */ }
    const value = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
    const mode = value.mode === 'ESSENTIAL' || value.mode === 'GUIDE' ? value.mode : 'SILENT';
    const last = value.last === 'GUIDE' ? 'GUIDE' : 'ESSENTIAL';
    return { mode, last, ready: true };
  };
  return {
    setScope(next: MemoryScope) { if (scope === next) return; scope = next; emit(read()); },
    refresh() { emit(read()); },
    setMode(mode: CoreVoiceMode) {
      if (scope === undefined || !['SILENT', 'ESSENTIAL', 'GUIDE'].includes(mode)) return;
      const next = { mode, last: mode === 'SILENT' ? snapshot.last : mode, ready: true };
      try { io.write(scope, { mode: next.mode, last: next.last }); } catch { /* tab memory remains usable */ }
      emit(next);
    },
    toggle() { this.setMode(snapshot.mode === 'SILENT' ? snapshot.last : 'SILENT'); },
    getSnapshot: () => snapshot,
    subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
  };
}
function storage(scope: MemoryScope) {
  return scope === null ? window.sessionStorage : window.localStorage;
}
function key(scope: MemoryScope) { return scope === null ? guestKey : `${prefix}${scope}`; }
export const coreVoicePreferences = createCoreVoicePreferences({
  read: (scope) => JSON.parse(storage(scope).getItem(key(scope)) ?? 'null'),
  write: (scope, value) => storage(scope).setItem(key(scope), JSON.stringify(value)),
});
export function connectCoreVoicePreferences() {
  const changed = (event: StorageEvent) => { if (event.key === null || event.key.startsWith(prefix)) coreVoicePreferences.refresh(); };
  window.addEventListener('storage', changed);
  return () => window.removeEventListener('storage', changed);
}
