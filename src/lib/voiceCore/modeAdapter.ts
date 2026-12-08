import type { CoreVoiceMode } from '../coreVoicePreferences';
import type { VoiceMode } from './types';

/** Public Voice Core spelling is GUIDED; persisted preference storage remains backward-compatible as GUIDE. */
export function fromCoreVoiceMode(mode: CoreVoiceMode): VoiceMode { return mode === 'GUIDE' ? 'GUIDED' : mode; }
export function toCoreVoiceMode(mode: VoiceMode): CoreVoiceMode { return mode === 'GUIDED' ? 'GUIDE' : mode; }
