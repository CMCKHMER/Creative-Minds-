import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import type { PortalOrigin } from '../lib/portalFlight';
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
export function IntelligenceOverlay({ onNavigate }: { onNavigate: (id: string, title?: string, origin?: PortalOrigin) => void }) {
  const nodes = useRef<Record<string, HTMLAnchorElement | null>>({});
  const timer = useRef<number | null>(null);
  const [paths, setPaths] = useState<Record<string, string>>({});
  const [active, setActive] = useState<string | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const openingRef = useRef(false);

  useLayoutEffect(() => {
    const update = () => {
      const cx = window.innerWidth / 2, cy = window.innerHeight * .48;
      const next: Record<string, string> = {};
      for (const [id, node] of Object.entries(nodes.current)) {
        if (!node) continue;
        const r = node.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        const dx = cx - x, dy = cy - y, distance = Math.hypot(dx, dy) || 1;
        const startX = x + dx / distance * r.width / 2, startY = y + dy / distance * r.height / 2;
        next[id] = `M ${startX} ${startY} Q ${(startX + cx) / 2} ${startY} ${cx} ${cy}`;
      }
      setPaths(next);
    };
    update();
    window.addEventListener('resize', update);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    Object.values(nodes.current).forEach(node => { if (node) observer?.observe(node); });
    return () => { window.removeEventListener('resize', update); observer?.disconnect(); };
  }, []);

  useEffect(() => {
    const cancel = () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = null;
      openingRef.current = false;
      setOpening(null);
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') cancel(); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', cancel);
    window.addEventListener('pagehide', cancel);
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('hashchange', cancel);
      window.removeEventListener('pagehide', cancel);
    };
  }, []);

  const open = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (openingRef.current) return;
    const r = event.currentTarget.getBoundingClientRect();
    const origin = { x: Math.max(0, Math.min(1, (r.left + r.width / 2) / window.innerWidth)), y: Math.max(0, Math.min(1, (r.top + r.height / 2) / window.innerHeight)) };
    if (document.hidden || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      onNavigate(id, undefined, origin);
      return;
    }
    openingRef.current = true;
    setOpening(id);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      openingRef.current = false;
      setOpening(null);
      onNavigate(id, undefined, origin);
    }, 480);
  };
  const orb = (id: string) => ({
    ref: (node: HTMLAnchorElement | null) => { nodes.current[id] = node; },
    onClick: (event: MouseEvent<HTMLAnchorElement>) => open(event, id),
    onFocus: () => setActive(id),
    onBlur: () => setActive(current => current === id ? null : current),
    'data-orb-active': active === id || opening === id ? 'true' : undefined,
    'data-orb-opening': opening === id ? 'true' : undefined,
  });

  return (
    <aside className="cmc-intelligence-overlay" aria-label="Creative Minds Network intelligence layer">
      <div className="cmc-intelligence-identity">
        <span className="cmc-intelligence-kicker"><i aria-hidden="true" /> CMC · KNOWLEDGE NETWORK</span>
        <p className="cmc-intelligence-title">THE EDUCATION<br />INTERNET</p>
        <span className="cmc-intelligence-subtitle">A living universe for learning</span>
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

      <svg className="cmc-orb-paths" aria-hidden="true">
        {Object.entries(paths).map(([id, d]) => (
          <g key={id}>
            <path className="cmc-orb-paths__base" d={d} />
            <path className="cmc-orb-paths__signal" d={d} pathLength="1" data-active={active === id || opening === id ? 'true' : undefined} data-opening={opening === id ? 'true' : undefined} />
          </g>
        ))}
      </svg>

      {pathways.map(({ id, label, layer, Icon }) => (
        <a key={id} className={`cmc-intelligence-node cmc-intelligence-node--${layer} ${layer !== 'ai' ? 'cmc-orb-node' : ''}`} href={`#${id}`} {...(layer !== 'ai' ? orb(id) : {})}>
          <span className="cmc-intelligence-node__icon"><Icon aria-hidden="true" /></span>
          <span className="cmc-intelligence-node__copy">
            <span className="cmc-intelligence-node__layer">{layer}</span>
            <span className="cmc-intelligence-node__label">{label}</span>
          </span>
          <ArrowUpRight className="cmc-intelligence-node__arrow" aria-hidden="true" />
        </a>
      ))}

      <a className="cmc-intelligence-module cmc-intelligence-module--assessment cmc-orb-node" href="#toefl-ibt-mock" {...orb('toefl-ibt-mock')}>
        <span className="cmc-intelligence-module__icon"><ClipboardCheck aria-hidden="true" /></span>
        <span className="cmc-intelligence-module__copy"><small>ASSESSMENT MODULE</small><strong>TOEFL iBT · 4 skills</strong></span>
        <ArrowUpRight className="cmc-intelligence-module__arrow" aria-hidden="true" />
      </a>
      <a className="cmc-intelligence-module cmc-intelligence-module--analytics cmc-orb-node" href="#live-results" {...orb('live-results')}>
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
