import { Activity, ArrowUpRight, BookOpen, ClipboardCheck, GraduationCap, Layers3 } from 'lucide-react';
import { PAGE_GROUPS, SITE_PAGES } from '../lib/sitePages';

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
        <h1 className="cmc-intelligence-title"><span className="cmc-intelligence-brand-small">CMC</span><span className="cmc-intelligence-brand-name">NEXUS</span></h1>
        <span className="cmc-intelligence-tagline">THE EDUCATION INTERNET</span>
        <span className="cmc-intelligence-subtitle">A Living Universe for Learning</span>
      </div>

      <svg className="cmc-intelligence-routes" viewBox="0 0 1440 780" preserveAspectRatio="none" aria-hidden="true">
        <g className="cmc-intelligence-orbit cmc-intelligence-orbit--cyan">
          <ellipse cx="720" cy="390" rx="336" ry="118" />
          <circle cx="720" cy="272" r="3" />
          <circle cx="1054" cy="424" r="2" />
        </g>
        <g className="cmc-intelligence-orbit cmc-intelligence-orbit--violet">
          <ellipse cx="720" cy="390" rx="405" ry="158" transform="rotate(-18 720 390)" />
          <circle cx="353" cy="319" r="2.5" />
          <circle cx="1088" cy="461" r="2.5" />
        </g>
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

      <a className="cmc-intelligence-module cmc-intelligence-module--assessment" href="#toefl-ibt-mock">
        <span className="cmc-intelligence-module__icon"><ClipboardCheck aria-hidden="true" /></span>
        <span className="cmc-intelligence-module__copy"><small>ASSESSMENT MODULE</small><strong>TOEFL iBT · 4 skills</strong></span>
        <ArrowUpRight className="cmc-intelligence-module__arrow" aria-hidden="true" />
      </a>
      <a className="cmc-intelligence-module cmc-intelligence-module--analytics" href="#live-results">
        <span className="cmc-intelligence-module__icon"><Activity aria-hidden="true" /></span>
        <span className="cmc-intelligence-module__copy"><small>CLASS ANALYTICS</small><strong>Live results</strong></span>
        <ArrowUpRight className="cmc-intelligence-module__arrow" aria-hidden="true" />
      </a>
      <div className="cmc-intelligence-telemetry" aria-label="Network map coverage">
        <span><strong>{SITE_PAGES.length}</strong> linked destinations</span>
        <i aria-hidden="true" />
        <span><strong>{PAGE_GROUPS.length}</strong> pathways</span>
      </div>

      <div className="cmc-intelligence-prompt" aria-hidden="true">
        <span className="cmc-intelligence-pulse" />
        <span>Drag to explore <b>·</b> Select a node to enter</span>
      </div>
    </aside>
  );
}
