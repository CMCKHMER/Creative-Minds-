import { Activity, ArrowUpRight, BookOpen, ClipboardCheck, GraduationCap, Layers3 } from 'lucide-react';

const pathways = [
  { id: 'teacher-tools', label: 'Teacher studio', layer: 'teacher', Icon: GraduationCap },
  { id: 'kid-grades', label: 'Learner pathways', layer: 'learning', Icon: Activity },
  { id: 'resources', label: 'Knowledge library', layer: 'knowledge', Icon: BookOpen },
  { id: 'toefl-junior-assessments', label: 'Assessment lab', layer: 'assessment', Icon: ClipboardCheck },
  { id: 'features', label: 'Intelligence systems', layer: 'ai', Icon: Layers3 },
] as const;

/** A quiet systems overlay that frames the full-screen sphere without blocking its gestures. */
export function IntelligenceOverlay() {
  return (
    <aside className="cmc-intelligence-overlay" aria-label="Creative Minds Network intelligence layer">
      <div className="cmc-intelligence-identity">
        <span className="cmc-intelligence-kicker"><i aria-hidden="true" /> CMC · KNOWLEDGE NETWORK</span>
        <p className="cmc-intelligence-title">THE EDUCATION<br />INTERNET</p>
        <span className="cmc-intelligence-subtitle">A living universe for learning</span>
      </div>

      <svg className="cmc-intelligence-routes" viewBox="0 0 1440 780" preserveAspectRatio="none" aria-hidden="true">
        <path d="M188 232 C350 245 415 315 535 362" />
        <path d="M180 510 C360 500 420 438 535 406" />
        <path d="M1252 220 C1090 240 1030 310 905 360" />
        <path d="M1260 512 C1090 500 1030 438 905 406" />
        <path d="M720 120 C720 220 720 272 720 330" />
      </svg>

      {pathways.map(({ id, label, layer, Icon }) => (
        <a key={id} className={`cmc-intelligence-node cmc-intelligence-node--${layer}`} href={`#${id}`}>
          <span className="cmc-intelligence-node__icon"><Icon aria-hidden="true" /></span>
          <span className="cmc-intelligence-node__copy">
            <span className="cmc-intelligence-node__layer">{layer}</span>
            <span className="cmc-intelligence-node__label">{label}</span>
          </span>
          <ArrowUpRight className="cmc-intelligence-node__arrow" aria-hidden="true" />
        </a>
      ))}

      <div className="cmc-intelligence-prompt" aria-hidden="true">
        <span className="cmc-intelligence-pulse" />
        <span>Drag to explore <b>·</b> Select a node to enter</span>
      </div>
    </aside>
  );
}
