import type { VoiceState } from './types';

const transitions: Readonly<Record<VoiceState, readonly VoiceState[]>> = {
  IDLE: ['LISTENING', 'PROCESSING', 'ERROR'],
  LISTENING: ['IDLE', 'PROCESSING', 'NO_MATCH', 'ERROR'],
  PROCESSING: ['CLARIFYING', 'ACTING', 'RESPONDING', 'NO_MATCH', 'ERROR', 'IDLE'],
  CLARIFYING: ['LISTENING', 'PROCESSING', 'ACTING', 'RESPONDING', 'IDLE', 'ERROR'],
  ACTING: ['RESPONDING', 'SUCCESS', 'ERROR'],
  RESPONDING: ['SPEAKING', 'SUCCESS', 'NO_MATCH', 'ERROR', 'IDLE'],
  SPEAKING: ['SUCCESS', 'ERROR', 'LISTENING', 'PROCESSING', 'IDLE'],
  SUCCESS: ['IDLE', 'LISTENING', 'PROCESSING', 'ERROR'],
  NO_MATCH: ['IDLE', 'LISTENING', 'PROCESSING', 'CLARIFYING', 'ERROR'],
  ERROR: ['IDLE', 'LISTENING', 'PROCESSING'],
};

export function createVoiceStateMachine(onChange: (state: VoiceState) => void = () => {}) {
  let current: VoiceState = 'IDLE';
  const transition = (next: VoiceState, force = false) => {
    if (next === current) return true;
    if (!force && !transitions[current].includes(next)) return false;
    current = next;
    onChange(current);
    return true;
  };
  return Object.freeze({ getState: () => current, transition, reset: () => transition('IDLE', true) });
}
