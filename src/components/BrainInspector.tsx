/* Development-only diagnostic surface. Never send snapshots, IDs, or credentials to a service. */
import { buildContentIndex, validateContentIndex } from '../lib/coreContent';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { coreMemory, createCoreMemory, type CoreMemorySnapshot } from '../lib/coreMemory';
import { decideCore, type DecisionContext, type DecisionTrace } from '../lib/coreDecision';
import { explainCoreEvidence } from '../lib/coreDecisionVoice';
import { getCoreInteractionContext, subscribeCoreInteractions, type UniverseEventType } from '../lib/universeInteractions';
import { graphKey } from '../lib/universeGraph';
import { findPage } from '../lib/sitePages';

type Store = ReturnType<typeof createCoreMemory>;
const panelStyle: React.CSSProperties = { position: 'fixed', zIndex: 100000, right: 12, bottom: 12, width: 'min(560px, calc(100vw - 24px))', maxHeight: 'min(80vh, 760px)', overflow: 'auto', background: '#0a1425', color: '#e8f3ff', border: '1px solid #7da6c7', borderRadius: 12, padding: 14, boxShadow: '0 8px 32px #000a', font: '13px/1.45 system-ui' };
const buttonStyle: React.CSSProperties = { color: '#e8f3ff', background: '#17324d', border: '1px solid #7098b8', borderRadius: 6, padding: '7px 9px', margin: '3px', cursor: 'pointer' };
function sandbox(): Store {
  const values = new Map<string, unknown>(); let time = Date.now();
  return createCoreMemory({ read: (area, key) => values.get(`${area}:${key}`), write: (area, key, value) => values.set(`${area}:${key}`, value), now: () => time += 1000 });
}
const routeName = (id: string | null | undefined) => !id ? 'Unknown' : id === 'home' ? 'Home' : findPage(id)?.title ?? (id === 'teacher-command-center' ? 'Teacher Command Center' : id === 'toefl-speaking-practice' ? 'TOEFL iBT Speaking practice' : id === 'dark-matter-planet' ? 'Sealed signal' : 'Unknown / redacted');
function activityName(id: string, context: DecisionContext) {
  for (const kind of ['activity', 'lesson', 'assessment'] as const) {
    const item = context.catalog.graph.get(graphKey(kind, id)); if (item) return item.title;
  }
  return 'Unknown activity / redacted';
}
function names(items: readonly { id: string; count: number }[] | null | undefined, lookup: (id: string) => string) {
  return items?.length ? items.slice(0, 8).map((item) => `${lookup(item.id)} (${item.count})`).join(', ') : 'None recorded';
}
function readSphere() {
  try {
    const frame = document.querySelector<HTMLIFrameElement>('iframe[src*="hologram-navigation"]');
    const doc = frame?.contentDocument;
    const raw = doc?.documentElement.dataset.corePresence;
    const valid = ['IDLE', 'LISTENING', 'THINKING', 'RECOMMENDING', 'DISCOVERY', 'ACHIEVEMENT', 'WARNING', 'LOCKED', 'UNLOCKED'];
    const controls = doc?.getElementById('galaxy-route-controls');
    const mode = controls && !controls.hidden ? controls.dataset.mode : undefined;
    return { presence: raw && valid.includes(raw) ? raw : 'Unavailable', dialogue: mode && ['enter', 'access', 'report'].includes(mode) ? mode : controls?.hidden ? 'Closed' : 'Unavailable' };
  } catch { return { presence: 'Unavailable', dialogue: 'Unavailable' }; }
}

export function BrainInspector({ decisionContext }: { decisionContext: () => DecisionContext }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'live' | 'new' | 'returning'>('live');
  const [failure, setFailure] = useState(false); const [offline, setOffline] = useState(false);
  const [sandboxVersion, setSandboxVersion] = useState(0);
  const test = useRef<Store | null>(null);
  const [sphere, setSphere] = useState({ presence: 'Unavailable', dialogue: 'Unavailable' });
  const [event, setEvent] = useState<UniverseEventType | null>(null);
  const live = useSyncExternalStore(coreMemory.subscribe, coreMemory.getSnapshot, coreMemory.getSnapshot);
  useEffect(() => {
    if (!open) return;
    setSphere(readSphere());
    const id = window.setInterval(() => setSphere(readSphere()), 750);
    const last = getCoreInteractionContext().latest; setEvent(last?.type ?? null);
    const unsubscribe = subscribeCoreInteractions((next) => { if (next) setEvent(next.type); });
    return () => { window.clearInterval(id); unsubscribe(); };
  }, [open]);
  // This component is never imported in production; this guard also protects direct use.
  if (!import.meta.env.DEV) return null;
  function simulate(next: 'new' | 'returning') {
    const store = sandbox(); store.setScope('firebase:inspector-test');
    if (next === 'returning') { store.arrive('games'); store.complete('game:affix-architect'); store.complete('game:affix-architect'); }
    test.current = store; setSandboxVersion((v) => v + 1); setMode(next); setFailure(false); setOffline(false);
  }
  if (!open) return <button style={{ ...buttonStyle, position: 'fixed', bottom: 12, right: 12, zIndex: 100000 }} onClick={() => setOpen(true)}>Brain Inspector · DEV</button>;
  const context = decisionContext();
  const memory: CoreMemorySnapshot = mode === 'live' ? live : test.current?.getSnapshot() ?? live;
  const inspected: DecisionContext = mode === 'live' ? { ...context, memory } : { ...context, memory, location: 'home', access: { account: true }, survey: offline ? null : { charted: [], signal: { ring: 'mid', signal: 'fracture' } } };
  const trace: DecisionTrace[] = [];
  const decision = decideCore(inspected, { type: 'next' }, trace);
  const activities = memory.learning.completedActivities;
  const accepted = memory.preferences.recommendationsAccepted; const dismissed = memory.preferences.recommendationsDismissed;
  const selected = memory.session.recentSelections[0];
  const checks = inspected.catalog.destinations.map((item) => ({ item, decision: decideCore(inspected, { type: 'selected', route: item.id }) }));
  const locked = checks.filter(({ decision: result }) => result.kind === 'UNLOCK').map(({ item }) => item);
  const selectable = checks.filter(({ decision: result }) => result.action?.type === 'open-route').map(({ item }) => routeName(item.id));
  const charted = inspected.survey?.charted ?? [];
  const orderedTrace = [...trace.filter((item) => item.rank !== undefined), ...trace.filter((item) => item.rank === undefined)];
  const feedback = memory.preferences.feedback ?? [];
  const issues = validateContentIndex(buildContentIndex(inspected.catalog), inspected.catalog, memory, inspected.access, inspected.survey, decision.content);
  const dangling = inspected.catalog.graph.edges.filter((edge) => !inspected.catalog.graph.get(edge.from) || !inspected.catalog.graph.get(edge.to)).length;
  const counts = { completed: activities?.length ?? 0, visits: memory.session.recentDestinations.length, helpful: feedback.filter((v) => v.response === 'helpful').length, notForMe: feedback.filter((v) => v.response === 'not-for-me').length };
  function exportReport() {
    // Explicit allowlist: no event targets, activity history, raw evidence, IDs, scores, tokens or prompts.
    const safe = { schema: 'cmc-brain-inspector-v1', source: mode === 'live' ? 'live aggregate' : 'synthetic sandbox', retention: memory.learning.persistence,
      session: { visitedCount: counts.visits, completedCount: counts.completed },
      decision: { kind: decision.kind, confidence: decision.confidence, reason: decision.reason, evidenceTypes: decision.evidence.map((e) => e.type), consideredCount: trace.length },
      universe: { chartedCount: charted.length, lockedCount: locked.length, artifactCount: memory.learning.artifactsDiscovered?.length ?? 0, catalogCount: inspected.catalog.destinations.length, danglingGraphReferences: dangling, contentIssues: issues.length },
      feedback: { helpfulCount: counts.helpful, notForMeCount: counts.notForMe },
      health: { ai: 'No external AI in Core decision path', responseTime: 'Not instrumented', requests: 'Not instrumented', failures: 'Not instrumented', duplicates: 'Not instrumented', invalidMemory: 'Not instrumented', simulatedFailure: mode !== 'live' && failure, simulatedOffline: mode !== 'live' && offline } };
    const url = URL.createObjectURL(new Blob([JSON.stringify(safe, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = 'cmc-brain-diagnostics.json'; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const label = (text: string, value: React.ReactNode) => <div style={{ margin: '4px 0', overflowWrap: 'anywhere' }}><strong>{text}:</strong> {value}</div>;
  return <aside style={panelStyle} role="region" aria-label="Development Brain Inspector" data-testid="brain-inspector" data-sandbox-version={sandboxVersion}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2 style={{ margin: 0, fontSize: 17 }}>Brain Inspector · DEV</h2><button style={buttonStyle} onClick={() => setOpen(false)} aria-label="Close Brain Inspector">Close</button></div>
    <p>Development only · {mode === 'live' ? 'Live read-only diagnostics' : `Isolated ${mode} test user`} · no credentials, learner scores or raw records shown.</p>
    <details open><summary>Current interaction</summary>
      {label('Current world', memory.session.currentPathway ?? 'Unknown')}{label('Selected destination', routeName(selected))}{label('Previous destination', routeName(memory.session.previousDestination))}
      {label('Latest event', mode === 'live' ? event ?? 'Unknown' : 'Not recorded (sandbox)')}{label('Sphere visual state', mode === 'live' ? sphere.presence : 'Not connected (sandbox)')}{label('Current dialogue state', mode === 'live' ? sphere.dialogue : 'Not connected (sandbox)')}
      <small>The latest event is tab-wide and is not proof of account ownership.</small>
    </details>
    <details><summary>Memory</summary>
      {label('Session memory', `${memory.session.recentDestinations.length} visited destinations; ${memory.session.currentTask ? 'task active' : 'no active task'}`)}
      {label('Persistent learning memory', `${memory.learning.persistence}; ${counts.completed} distinct completed activities`)}
      {label('Preference signals', memory.preferences.apparentInterests?.join(', ') || 'None recorded')}
      {label('Recent session completions', memory.session.recentLearningActivities.filter((item) => item.phase === 'finished').slice(0, 8).map((item) => activityName(item.id, inspected)).join(', ') || 'None recorded')}
      {label('Persistent completion summary (not chronological)', names(activities, (id) => activityName(id, inspected)))}
      {label('Recently visited worlds', memory.session.recentDestinations.slice(0, 8).map(routeName).join(', ') || 'None recorded')}
      {label('Accepted recommendations', names(accepted, routeName))}{label('Dismissed recommendations', names(dismissed, routeName))}
      {label('Explicit ratings', `${counts.helpful} helpful · ${counts.notForMe} not for me`)}
    </details>
    <details open><summary>Decision</summary>
      {label('Recommended action', decision.action?.type ?? 'None')}{label('Recommendation target', decision.action?.type === 'open-route' || decision.action?.type === 'view-access' ? routeName(decision.action.route) : decision.action?.type === 'show-survey' ? 'Unknown signal' : decision.action?.type === 'stay' ? 'Current activity' : 'None')}
      {label('Evidence used', decision.evidence.map((item) => item.type).join(', ') || 'None')}{label('Confidence', decision.confidence)}
      {mode !== 'live' && label('Simulated dialogue', failure ? 'Voice unavailable; decision and navigation are unaffected.' : 'Voice available (deterministic local presentation).')}
      {label('Why selected', explainCoreEvidence(decision))}
      {label('Other candidates considered', trace.length ? <ul>{orderedTrace.slice(0, 80).map((entry, i) => <li key={i}>{routeName(entry.route)} — {entry.outcome}{entry.score === undefined ? '' : ` · score ${entry.score}`}{entry.rank === undefined ? '' : ` · rank ${entry.rank}`}</li>)}</ul> : 'No alternatives evaluated before the priority decision; no inferred rankings.')}
      <small>Only candidates actually evaluated by the next-step policy are shown. Earlier priorities can stop evaluation.</small>
    </details>
    <details><summary>Universe state</summary>
      {label('Observed unlocked destinations', memory.learning.worldsUnlocked?.map(routeName).join(', ') || 'None recorded')}
      {label('Locked destinations (current decision checks)', locked.map((item) => routeName(item.id)).join(', ') || 'None confirmed; unresolved checks are not listed as unlocked')}
      {label('Unlock requirements', inspected.catalog.destinations.filter((item) => item.requirements?.length).map((item) => `${routeName(item.id)}: ${item.requirements!.map((r) => r.type).join(', ')}`).join(' · '))}
      {label('Discovered signals', charted.map(routeName).join(', ') || 'None or unavailable')}
      {label('Artifacts found', memory.learning.artifactsDiscovered?.map((id) => inspected.catalog.graph.get(graphKey('artifact', id))?.title ?? 'Unknown artifact / redacted').join(', ') || 'None recorded')}
      {label('Directly selectable content', selectable.join(', ') || 'None confirmed')}
      {label('Available content', `${inspected.catalog.destinations.length} catalog destinations; direct selection and catalog listing are not access grants`)}
    </details>
    <details><summary>System health</summary>
      {label('AI request status', 'No external AI service in Core decision path')}{label('Last response time', 'Not instrumented')}{label('AI requests this session', 'Not instrumented; local deterministic decisions only')}{label('Failed requests', 'Not instrumented')}{label('Duplicate events', 'Not instrumented (journal is not globally deduplicated)')}
      {label('Missing content references', `${dangling} dangling graph edges`)}{label('Content validation', `${issues.length} issues (duplicate IDs, missing content, broken routes, removed history or stale/locked recommendation)`)}{label('Invalid memory entries', 'Not instrumented; invalid entries are discarded by parser')}
      {label('Simulated failure / offline', mode === 'live' ? 'Not active' : `${failure ? 'failure on' : 'failure off'}; ${offline ? 'offline on' : 'offline off'} — isolated scenario only; no network or real Core changes`)}
    </details>
    <h3 style={{ marginBottom: 3 }}>Controls</h3>
    <p>Simulation controls only affect an isolated in-memory test user. Offline removes the sandbox survey; AI failure hides sandbox voice. Neither changes the real network, Sphere or live recommendation.</p>
    <button style={buttonStyle} onClick={() => { if (mode === 'live') { if (window.confirm('Clear the live tab session memory? Account learning and progress will be kept.')) coreMemory.clearSessionForDevelopment(); } else { test.current?.clearSessionForDevelopment(); setSandboxVersion((v) => v + 1); } }}>Clear session memory</button>
    <button style={buttonStyle} onClick={() => simulate('new')}>Reset test-user memory</button>
    <button style={buttonStyle} onClick={() => simulate('new')}>Simulate new user</button>
    <button style={buttonStyle} onClick={() => simulate('returning')}>Simulate returning user</button>
    <button style={buttonStyle} disabled={mode === 'live'} onClick={() => setFailure((v) => !v)}>Trigger AI failure (simulation)</button>
    <button style={buttonStyle} disabled={mode === 'live'} onClick={() => setOffline((v) => !v)}>Trigger offline mode (simulation)</button>
    <button style={buttonStyle} onClick={() => { setMode('live'); test.current = null; setFailure(false); setOffline(false); }}>Return to live</button>
    <button style={buttonStyle} onClick={exportReport}>Export diagnostic report</button>
  </aside>;
}
