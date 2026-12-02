import { useEffect, useState } from 'react';
import { coreMemory, type MemoryScope } from '../lib/coreMemory';
import type { DecisionContext } from '../lib/coreDecision';
import { availableMissionItem, createMissionPlan, missionDetails, parseMissionPlan, reconcileMissionPlan, replaceMission, type MissionPlan, type MissionRole } from '../lib/dailyMissions';
import { dayKey } from '../lib/progress';
import { findPage } from '../lib/sitePages';
import { selectUniverseRoute } from '../lib/universeInteractions';

const STORAGE_KEY = 'cmc-daily-missions-tab-v1';
type Stored = { owner: MemoryScope; plan: MissionPlan; previous: MissionPlan | null };
function load(owner: MemoryScope): Stored | null {
  if (owner === undefined) return null;
  try {
    const data = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!data || data.owner !== owner) return null;
    const plan = parseMissionPlan(data.plan);
    const previous = data.previous === null ? null : parseMissionPlan(data.previous);
    return plan ? { owner, plan, previous } : null;
  } catch { return null; }
}

export function DailyMissions({ decisionContext, onOpenPage, onClose }: { decisionContext: () => DecisionContext; onOpenPage: (id: string) => void; onClose: () => void }) {
  const owner = coreMemory.getScope();
  const context = decisionContext();
  const [stored, setStored] = useState<Stored | null>(() => load(owner));
  const [now, setNow] = useState(Date.now);
  useEffect(() => { setStored(load(owner)); }, [owner]);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener('focus', refresh);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, []);
  useEffect(() => {
    if (owner === undefined || context.memory.learning.persistence === 'unresolved') return;
    setStored((current) => {
      let result = current?.owner === owner ? current : load(owner);
      if (!result) {
        const plan = createMissionPlan(context, now);
        return plan ? { owner, plan, previous: null } : null;
      }
      if (result.plan.day !== dayKey(new Date(now))) {
        const previous = reconcileMissionPlan(result.plan, context, now);
        const plan = createMissionPlan(context, now);
        return plan ? { owner, plan, previous } : null;
      }
      const plan = reconcileMissionPlan(result.plan, context, now);
      return JSON.stringify(plan) === JSON.stringify(result.plan) ? result : { ...result, plan };
    });
  }, [owner, context, now]);
  useEffect(() => {
    if (!stored || owner === undefined || stored.owner !== owner) return;
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stored)); } catch { /* in-memory only */ }
  }, [stored, owner]);
  if (!stored || owner === undefined || stored.owner !== owner) return null;
  const plan = reconcileMissionPlan(stored.plan, context, now);
  const current = plan.day === dayKey(new Date(now));
  function replace(role: MissionRole) {
    if (!current || coreMemory.getScope() !== owner) return;
    const fresh = decisionContext(); const time = Date.now();
    setStored((saved) => {
      if (!saved || saved.owner !== owner) return saved;
      const reconciled = reconcileMissionPlan(saved.plan, fresh, time);
      return { ...saved, plan: replaceMission(reconciled, role, fresh, time) };
    });
  }
  function openMission(role: MissionRole, contentId: string) {
    if (coreMemory.getScope() !== owner) return;
    const fresh = decisionContext(); const freshPlan = reconcileMissionPlan(stored!.plan, fresh, Date.now());
    const mission = freshPlan.missions.find((entry) => entry.role === role && entry.contentId === contentId && (entry.state === 'AVAILABLE' || entry.state === 'IN PROGRESS'));
    const item = mission && availableMissionItem(mission, fresh);
    if (!mission || !item?.route || !current) return;
    if (fresh.location !== item.route) { selectUniverseRoute(item.route, 'core'); onOpenPage(item.route); }
    onClose();
  }
  return <details className="cmc-daily-missions" aria-label="Daily missions">
    <summary>Daily missions · {plan.missions.filter((entry) => entry.state === 'COMPLETED').length}/{plan.missions.length} completed</summary>
    <p>Local day · up to three activities · one replacement per day.</p>
    {plan.missions.length === 0 && <p>No verified activity is available for a mission right now.</p>}
    {plan.missions.map((mission) => {
      const item = availableMissionItem(mission, context);
      if (!item) return <p key={mission.role}>{mission.role} · {mission.state} — content no longer available.</p>;
      const details = missionDetails(mission, item);
      const canOpen = current && (mission.state === 'AVAILABLE' || mission.state === 'IN PROGRESS');
      const canReplace = canOpen && !plan.replacementUsed && replaceMission(plan, mission.role, context, now) !== plan;
      return <section key={mission.role} aria-label={`${mission.role.toLowerCase()} mission`}>
        <strong>{mission.role} · {details.title}</strong> <span>{mission.state}</span>
        <p>{details.purpose}</p>
        <p>Destination: {findPage(item.route ?? '')?.title ?? item.world ?? 'Available destination'} · Activity: {item.title}</p>
        <p>Completion: {details.condition}{mission.role === 'DISCOVERY' && context.location === item.route ? ' If already there, leave and return.' : ''}</p>
        <p>Why: {details.why}</p><p>Reward: {details.reward}</p>
        {canOpen && <button type="button" onClick={() => openMission(mission.role, mission.contentId)}>Open {item.title}</button>}
        {canReplace && <button type="button" onClick={() => replace(mission.role)}>Replace {mission.role.toLowerCase()} mission</button>}
      </section>;
    })}
    {plan.replaced && <p>Previous {plan.replaced.role.toLowerCase()} mission: REPLACED.</p>}
    {stored.previous && <p>Previous day: {stored.previous.missions.filter((item) => item.state === 'EXPIRED').length} mission(s) EXPIRED.</p>}
  </details>;
}
