import type { ProgressState } from './progress';
import { findPage, TEACHER_COMMAND_CENTER_ROUTE } from './sitePages';

export const EVENT_HORIZON_ROUTE = 'event-horizon';

export const HORIZON_GATES = [
  { id: 'umbra', name: 'Umbra Drift', days: 14, active: 8, missions: 2, destinations: 4, color: '#96baff' },
  { id: 'echo', name: 'Echo Well', days: 45, active: 24, missions: 5, destinations: 8, color: '#c49cff' },
  { id: 'horizon', name: 'The Last Horizon', days: 90, active: 45, missions: 8, destinations: 12, color: '#ffd28a' },
] as const;
export type HorizonGateId = typeof HORIZON_GATES[number]['id'];

function dayNumber(key: string) {
  if (!/^\d{4}-\d\d-\d\d$/.test(key)) return NaN;
  const ms = Date.parse(`${key}T00:00:00Z`);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === key ? ms / 86_400_000 : NaN;
}

export function readCrossings(raw: unknown): HorizonGateId[] {
  if (!Array.isArray(raw)) return [];
  const crossings: HorizonGateId[] = [];
  for (const gate of HORIZON_GATES) {
    if (raw[crossings.length] !== gate.id) break;
    crossings.push(gate.id);
  }
  return crossings;
}

export function horizonStatus(state: ProgressState, today: string) {
  const now = dayNumber(today);
  const dates = [...new Set(state.days.map(dayNumber).filter((n) => Number.isFinite(n) && n <= now))];
  const totals = {
    days: dates.length ? now - Math.min(...dates) : 0,
    active: dates.length,
    missions: new Set(state.completed.filter((id) => /^(game|workbook|practice):[a-z0-9][a-z0-9:_-]{0,69}$/.test(id))).size,
    destinations: new Set(state.seen.filter((id) => id !== EVENT_HORIZON_ROUTE && id !== 'users-admin' && (id === TEACHER_COMMAND_CENTER_ROUTE || findPage(id)?.id === id))).size,
  };
  const crossings = readCrossings(state.horizonCrossings);
  const gate = HORIZON_GATES[crossings.length];
  return {
    totals, crossings, gate, unlocked: crossings.length === HORIZON_GATES.length,
    ready: Boolean(gate && totals.days >= gate.days && totals.active >= gate.active && totals.missions >= gate.missions && totals.destinations >= gate.destinations),
  };
}

export function crossHorizonGate(state: ProgressState, id: unknown, today: string): ProgressState {
  const status = horizonStatus(state, today);
  if (!status.ready || id !== status.gate?.id) return state;
  return { ...state, horizonCrossings: [...status.crossings, status.gate.id] };
}
