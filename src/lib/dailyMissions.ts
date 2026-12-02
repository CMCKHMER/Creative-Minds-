import { readContentIndex, type ContentItem } from './coreContent';
import { decideCore, type DecisionContext } from './coreDecision';
import { LEARNING_GAMES } from '../data/learningGames';
import { dayKey } from './progress';

export type MissionRole = 'PRIMARY' | 'SUPPORT' | 'DISCOVERY';
export type MissionState = 'AVAILABLE' | 'IN PROGRESS' | 'COMPLETED' | 'REPLACED' | 'EXPIRED';
export type Mission = { role: MissionRole; contentId: string; state: MissionState; createdAt: number; basis: 'active-task' | 'missed-items' | 'recent-practice' | 'preferred-practice' | 'skill' | 'explore' | 'replacement' };
export type MissionPlan = { day: string; missions: Mission[]; replaced: Mission | null; replacementUsed: boolean };

/** Only activities whose app-owned Core memory records completion can be practice missions. */
function trackable(item: ContentItem) {
  if (!item.memoryId) return false;
  if (item.memoryId === 'toefl-mini-test' || item.memoryId.startsWith('workbook:')) return true;
  return item.memoryId.startsWith('game:') && LEARNING_GAMES.some((game) => `game:${game.id}` === item.memoryId && !game.externalUrl);
}
function eligible(context: DecisionContext) {
  return readContentIndex(context.catalog, context.memory, context.access, context.survey).filter((item) => item.recommendable && item.status === 'available' && item.route);
}
function newMission(role: MissionRole, item: ContentItem, at: number, basis: Mission['basis']): Mission {
  return { role, contentId: item.id, state: 'AVAILABLE', createdAt: at, basis };
}
// Compare only unambiguous catalog durations, not guessed timings.
function minutes(duration: string | null): number | null {
  if (!duration) return null;
  const found = duration.match(/(?:about\s+)?(\d+)\s*(?:min|minutes)\b/i);
  return found && !/\d\s*[–-]\s*\d/.test(duration) ? Number(found[1]) : null;
}
const demo = (item: ContentItem) => item.source === 'universeGraph' && item.id.startsWith('activity:demo:') && item.route === 'interactive-demo';

/** Stable for the current plan; no private results or generated claims are persisted. */
export function createMissionPlan(context: DecisionContext, now: number): MissionPlan | null {
  if (context.memory.learning.persistence === 'unresolved') return null;
  const items = eligible(context);
  const decision = decideCore(context);
  const grounded = ['active-task', 'missed-items', 'recent-practice', 'preferred-practice'].includes(decision.reason);
  const primary = grounded && decision.content ? items.find((item) => item.id === decision.content?.id && trackable(item)) : undefined;
  const missions: Mission[] = [];
  if (primary) {
    missions.push(newMission('PRIMARY', primary, now, decision.reason as Mission['basis']));
    const baseMinutes = minutes(primary.duration);
    const support = baseMinutes && items.find((item) => item.id !== primary.id && trackable(item) && item.skills.some((skill) => primary.skills.includes(skill)) && minutes(item.duration) !== null && minutes(item.duration)! < baseMinutes);
    if (support) missions.push(newMission('SUPPORT', support, now, 'skill'));
  }
  const discovery = items.find(demo);
  if (discovery) missions.push(newMission('DISCOVERY', discovery, now, 'explore'));
  return { day: dayKey(new Date(now)), missions, replaced: null, replacementUsed: false };
}

/** Current permission is always checked; old events and earlier activity do not count. */
export function reconcileMissionPlan(plan: MissionPlan, context: DecisionContext, now: number): MissionPlan {
  const items = eligible(context);
  const today = dayKey(new Date(now));
  const missions = plan.missions.map((mission): Mission => {
    if (mission.state === 'COMPLETED' || mission.state === 'REPLACED' || mission.state === 'EXPIRED') return mission;
    const item = items.find((entry) => entry.id === mission.contentId);
    if (!item || (mission.role === 'DISCOVERY' ? !demo(item) : !trackable(item))) return { ...mission, state: today === plan.day ? 'REPLACED' : 'EXPIRED' };
    const completed = mission.role === 'DISCOVERY'
      ? context.memory.session.recentArrivals.some((entry) => entry.id === item.route && entry.at > mission.createdAt && dayKey(new Date(entry.at)) === plan.day)
      : context.memory.session.recentLearningActivities.some((entry) => entry.id === item.memoryId && entry.phase === 'finished' && entry.at > mission.createdAt && dayKey(new Date(entry.at)) === plan.day);
    if (completed) return { ...mission, state: 'COMPLETED' };
    if (today !== plan.day) return { ...mission, state: 'EXPIRED' };
    const active = mission.role !== 'DISCOVERY' && context.memory.session.currentTask === item.memoryId;
    return { ...mission, state: active ? 'IN PROGRESS' : 'AVAILABLE' };
  });
  return { ...plan, missions };
}

/** One explicit replacement per local day; it affects this tab's plan, not the durable profile. */
export function replaceMission(plan: MissionPlan, role: MissionRole, context: DecisionContext, now: number): MissionPlan {
  if (plan.replacementUsed || dayKey(new Date(now)) !== plan.day) return plan;
  const old = plan.missions.find((mission) => mission.role === role && (mission.state === 'AVAILABLE' || mission.state === 'IN PROGRESS'));
  if (!old) return plan;
  const items = eligible(context); const original = items.find((item) => item.id === old.contentId);
  const excluded = new Set(plan.missions.map((mission) => mission.contentId));
  const primary = items.find((item) => item.id === plan.missions.find((m) => m.role === 'PRIMARY')?.contentId);
  const support = items.find((item) => item.id === plan.missions.find((m) => m.role === 'SUPPORT')?.contentId);
  const overlaps = (a: ContentItem, b: ContentItem) => a.skills.some((skill) => b.skills.includes(skill));
  const shorter = (a: ContentItem, b: ContentItem) => minutes(a.duration) !== null && minutes(b.duration) !== null && minutes(a.duration)! < minutes(b.duration)!;
  const alternative = items.find((item) => {
    if (excluded.has(item.id)) return false;
    if (role === 'DISCOVERY') return demo(item);
    if (!original || !trackable(item) || !overlaps(item, original)) return false;
    if (role === 'SUPPORT') return Boolean(primary && overlaps(item, primary) && shorter(item, primary));
    return !support || (overlaps(item, support) && shorter(support, item));
  });
  if (!alternative) return plan;
  return { ...plan, replacementUsed: true, replaced: { ...old, state: 'REPLACED' }, missions: plan.missions.map((mission) => mission === old ? newMission(role, alternative, now, 'replacement') : mission) };
}

export function missionDetails(mission: Mission, item: ContentItem) {
  return {
    title: mission.role === 'DISCOVERY' ? 'Explore a real CMC demo' : mission.role === 'SUPPORT' ? 'Practice the same skill' : 'Continue your practice',
    purpose: mission.role === 'DISCOVERY' ? 'Explore a working preview without assuming your interests or ability.' : mission.role === 'SUPPORT' ? 'Reinforce the same catalog skill with a shorter activity.' : 'Use recorded activity to choose a useful next step.',
    condition: mission.role === 'DISCOVERY' ? 'Visit the Try it live destination after the mission is created.' : item.memoryId === 'toefl-mini-test' ? 'Finish a mini mock with at least one answer.' : item.memoryId?.startsWith('workbook:') ? 'Submit this workbook successfully.' : 'Finish a non-retry run of this game.',
    why: mission.basis === 'active-task' ? 'This activity is currently open in your session.' : mission.basis === 'missed-items' ? 'Your latest recorded attempt included missed answers.' : mission.basis === 'recent-practice' ? 'You recently completed this activity.' : mission.basis === 'preferred-practice' ? 'You completed this activity more than once.' : mission.basis === 'skill' ? 'This shorter activity shares a catalog skill with your primary mission.' : mission.basis === 'replacement' ? 'You requested a different available activity for this mission.' : 'A real demo is available; no assessment of your ability was used.',
    reward: 'No extra mission reward. Existing activity rewards, if any, follow the app’s rules.',
  };
}

export function availableMissionItem(mission: Mission, context: DecisionContext) {
  return eligible(context).find((item) => item.id === mission.contentId && (mission.role === 'DISCOVERY' ? demo(item) : trackable(item)));
}

/** Storage contains only bounded IDs and state, never scores or learner answers. */
export function parseMissionPlan(raw: unknown): MissionPlan | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  if (typeof row.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.day) || typeof row.replacementUsed !== 'boolean' || !Array.isArray(row.missions) || row.missions.length > 3) return null;
  function parse(value: unknown): Mission | null {
    if (!value || typeof value !== 'object') return null;
    const entry = value as Record<string, unknown>;
    if (!['PRIMARY', 'SUPPORT', 'DISCOVERY'].includes(String(entry.role)) || !['AVAILABLE', 'IN PROGRESS', 'COMPLETED', 'REPLACED', 'EXPIRED'].includes(String(entry.state)) ||
      !['active-task', 'missed-items', 'recent-practice', 'preferred-practice', 'skill', 'explore', 'replacement'].includes(String(entry.basis)) || typeof entry.contentId !== 'string' || !/^[a-z0-9][a-z0-9:_-]{0,100}$/.test(entry.contentId) ||
      typeof entry.createdAt !== 'number' || !Number.isSafeInteger(entry.createdAt) || entry.createdAt < 0 || dayKey(new Date(entry.createdAt)) !== row.day) return null;
    return { role: entry.role as MissionRole, state: entry.state as MissionState, contentId: entry.contentId, createdAt: entry.createdAt, basis: entry.basis as Mission['basis'] };
  }
  const missions = row.missions.map(parse);
  const replaced = row.replaced === null ? null : parse(row.replaced);
  if (missions.some((entry) => !entry) || new Set(missions.map((entry) => entry?.role)).size !== missions.length || (row.replaced !== null && (!replaced || replaced.state !== 'REPLACED')) || (replaced && !row.replacementUsed)) return null;
  return { day: row.day, missions: missions as Mission[], replaced, replacementUsed: row.replacementUsed };
}
