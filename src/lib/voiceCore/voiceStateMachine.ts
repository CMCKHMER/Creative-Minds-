import type { VoiceState } from './types';

const transitions: Readonly<Record<VoiceState, readonly VoiceState[]>> = {
  IDLE: ['LISTENING', 'PROCESSING', 'ERROR'],
  LISTENING: ['IDLE', 'PROCESSING', 'ERROR'],
  PROCESSING: ['CLARIFYING', 'ACTING', 'RESPONDING', 'NO_MATCH', 'ERROR', 'IDLE'],
  CLARIFYING: ['LISTENING', 'PROCESSING', 'RESPONDING', 'IDLE', 'ERROR'],
  ACTING: ['RESPONDING', 'SUCCESS', 'ERROR', 'IDLE'],
  RESPONDING: ['SPEAKING', 'SUCCESS', 'NO_MATCH', 'ERROR', 'IDLE'],
  SPEAKING: ['SUCCESS', 'ERROR', 'LISTENING', 'PROCESSING', 'IDLE'],
  SUCCESS: ['RESPONDING', 'IDLE', 'LISTENING', 'PROCESSING', 'ERROR'],
  NO_MATCH: ['IDLE', 'LISTENING', 'PROCESSING', 'CLARIFYING', 'RESPONDING', 'ERROR'],
  ERROR: ['RESPONDING', 'IDLE', 'LISTENING', 'PROCESSING'],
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
