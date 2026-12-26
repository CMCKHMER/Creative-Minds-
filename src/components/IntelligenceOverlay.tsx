import { useEffect, useRef, useState } from 'react';
import { Activity, ArrowUpRight, BookOpen, ClipboardCheck, GraduationCap, Layers3, Sparkles } from 'lucide-react';
import { PAGE_GROUPS, SITE_PAGES } from '../lib/sitePages';
import { openAssistant } from '../lib/pageAssistant';

const pathways = [
  { id: 'teacher-tools', label: 'Teacher studio', layer: 'teacher', Icon: GraduationCap },
  { id: 'kid-grades', label: 'Learner pathways', layer: 'learning', Icon: Activity },
  { id: 'resources', label: 'Knowledge library', layer: 'knowledge', Icon: BookOpen },
  { id: 'toefl-junior-assessments', label: 'Assessment lab', layer: 'assessment', Icon: ClipboardCheck },
] as const;

/** A quiet systems overlay that frames the full-screen sphere without blocking its gestures. */
export function IntelligenceOverlay() {
  const [hovered, setHovered] = useState<HTMLAnchorElement | null>(null);
  const [focused, setFocused] = useState<HTMLAnchorElement | null>(null);
  const [link, setLink] = useState<{ path: string; x: number; y: number; captionX: number; captionY: number; label: string } | null>(null);
  const [pathwaysOpen, setPathwaysOpen] = useState(false);
  const [launcherTop, setLauncherTop] = useState<number | null>(null);
  const active = focused ?? hovered;
  const overlay = useRef<HTMLElement>(null);
  const launcher = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const measure = () => {
      const frame = document.querySelector<HTMLIFrameElement>('.cmc-sphere-frame--immersive');
      const engine = (frame?.contentWindow as (Window & { __aether?: { camera: { updateMatrixWorld: () => void }; THREE: { Vector3: new (x: number, y: number, z: number) => { project: (camera: unknown) => { x: number; y: number } } } } }) | null)?.__aether;
      const root = overlay.current;
      if (!frame || !engine || !root) return;
      const rootRect = root.getBoundingClientRect(), frameRect = frame.getBoundingClientRect();
      engine.camera.updateMatrixWorld();
      const center = new engine.THREE.Vector3(0, 0, 0).project(engine.camera);
      const edge = new engine.THREE.Vector3(1, 0, 0).project(engine.camera);
      const centerY = frameRect.top - rootRect.top + (1 - center.y) * frameRect.height / 2;
      const radius = Math.abs(edge.x - center.x) * frameRect.width / 2;
      const mobile = window.matchMedia('(max-width: 900px)').matches;
      const buttonSize = mobile ? 56 : 88;
      const tickerTop = document.querySelector<HTMLElement>("[aria-label='Live activity ticker']")?.getBoundingClientRect().top ?? rootRect.height;
      const bottomLimit = Math.min(rootRect.height - buttonSize - 18, tickerTop - buttonSize - 16);
      const headerBottom = frame.closest('.cmc-app')?.querySelector<HTMLElement>('header.cmc-nav')?.getBoundingClientRect().bottom ?? 0;
      const top = Math.max(headerBottom + 24, Math.min(bottomLimit, centerY + radius + 18));
      setLauncherTop((previous) => previous !== null && Math.abs(previous - top) < 2 ? previous : top);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !pathwaysOpen) return;
      setPathwaysOpen(false);
      launcher.current?.focus();
    };
    measure();
    const timer = window.setInterval(measure, 250);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [pathwaysOpen]);

  useEffect(() => {
    if (!active) return;
    // Use the existing WebGL camera's projection rather than guessing where the
    // globe is. This is presentation only: no route, access or memory is changed.
    const measure = () => {
      const frame = document.querySelector<HTMLIFrameElement>('.cmc-sphere-frame--immersive');
      const engine = (frame?.contentWindow as (Window & { __aether?: { camera: { updateMatrixWorld: () => void }; THREE: { Vector3: new (x: number, y: number, z: number) => { project: (camera: unknown) => { x: number; y: number } } } } }) | null)?.__aether;
      const root = overlay.current;
      if (!frame || !engine || !root || !active.isConnected) return;
      const rootRect = root.getBoundingClientRect(), frameRect = frame.getBoundingClientRect(), node = active.getBoundingClientRect();
      engine.camera.updateMatrixWorld();
      const center = new engine.THREE.Vector3(0, 0, 0).project(engine.camera);
      const cx = frameRect.left - rootRect.left + (center.x + 1) * frameRect.width / 2;
      const cy = frameRect.top - rootRect.top + (1 - center.y) * frameRect.height / 2;
      const sx = node.left - rootRect.left + node.width / 2, sy = node.top - rootRect.top + node.height / 2;
      const dx = sx - cx, dy = sy - cy, length = Math.hypot(dx, dy) || 1;
      // Stop at the near side of the globe, not at its bright centre.
      const projectedEdge = new engine.THREE.Vector3(1, 0, 0).project(engine.camera);
      const edge = Math.abs(projectedEdge.x - center.x) * frameRect.width / 2;
      const x = cx + dx / length * edge, y = cy + dy / length * edge;
      const startX = sx - dx / length * node.width * .42, startY = sy - dy / length * node.height * .42;
      const bend = Math.min(35, length * .08);
      const mx = (startX + x) / 2 - dy / length * bend, my = (startY + y) / 2 + dx / length * bend;
      setLink({ path: `M ${startX} ${startY} Q ${mx} ${my} ${x} ${y}`, x, y, captionX: cx, captionY: Math.min(rootRect.height - 42, cy + edge + 18), label: active.dataset.connectionLabel || '' });
    };
    measure();
    // Camera zoom and the slow float can move the target while a link is focused.
    const timer = window.setInterval(measure, 250);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    // Optional sound adapters may subscribe; no sound is played automatically.
    window.dispatchEvent(new CustomEvent('cmc-nexus-connection', { detail: { route: active.hash.slice(1), active: true } }));
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      window.dispatchEvent(new CustomEvent('cmc-nexus-connection', { detail: { route: active.hash.slice(1), active: false } }));
    };
  }, [active]);

  const connectionHandlers = (label: string) => ({
    'data-connection-label': label,
    onPointerEnter: (event: React.PointerEvent<HTMLAnchorElement>) => { if (event.pointerType !== 'touch') setHovered(event.currentTarget); },
    onPointerLeave: () => setHovered(null),
    onFocus: (event: React.FocusEvent<HTMLAnchorElement>) => setFocused(event.currentTarget),
    onBlur: () => setFocused(null),
  });
  return (
    <aside
      ref={overlay}
      className="cmc-intelligence-overlay"
      aria-label="Creative Minds Network intelligence layer"
      data-pathways-open={pathwaysOpen}
      style={{ '--cmc-ai-launcher-top': `${launcherTop ?? 280}px` } as React.CSSProperties}
    >
      <div className="cmc-intelligence-identity">
        <span className="cmc-intelligence-kicker"><i aria-hidden="true" /> CMC · KNOWLEDGE NETWORK</span>
        <h1 className="cmc-intelligence-title"><span className="cmc-intelligence-brand-small">CMC</span><span className="cmc-intelligence-brand-name">NEXUS</span></h1>
        <span className="cmc-intelligence-tagline">THE EDUCATION INTERNET</span>
        <span className="cmc-intelligence-subtitle">A Living Universe for Learning</span>
      </div>

      <svg className="cmc-intelligence-routes" viewBox="0 0 1440 780" preserveAspectRatio="none" aria-hidden="true">
        <g className="cmc-intelligence-orbit cmc-intelligence-orbit--cyan orbit-animate">
          <ellipse cx="720" cy="390" rx="336" ry="118" />
          <circle cx="720" cy="272" r="3" />
          <circle cx="1054" cy="424" r="2" />
        </g>
        <g className="cmc-intelligence-orbit cmc-intelligence-orbit--violet orbit-animate">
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

      <svg className="cmc-core-connection" aria-hidden="true" data-active={Boolean(active)}>
        {link && <g>
          <path className="cmc-core-connection__line" d={link.path} pathLength="100" />
          <path className="cmc-core-connection__pulse" d={link.path} pathLength="100" />
          <circle className="cmc-core-connection__response" cx={link.x} cy={link.y} r="6" />
          <text className="cmc-core-connection__caption" x={link.captionX} y={link.captionY} textAnchor="middle"><tspan x={link.captionX}>{link.label.toUpperCase()}</tspan><tspan x={link.captionX} dy="13">NEXUS LINK</tspan></text>
        </g>}
      </svg>

      <div id="cmc-intelligence-destinations" className="cmc-intelligence-destinations" role="group" aria-label="Six destination shortcuts" aria-hidden={!pathwaysOpen}>
        {pathways.map(({ id, label, layer, Icon }) => {
          const side = layer === 'teacher' || layer === 'learning' ? 'left' : 'right';
          return (
            <div key={id} data-pathway-destination="" data-orbit-side={side} className={`cmc-intelligence-destination cmc-intelligence-destination--${layer}`}>
              <a className={`cmc-intelligence-node nexus-node-plate nexus-touch-target cmc-intelligence-node--${layer}`} href={`#${id}`} {...connectionHandlers(label)} onClick={() => setPathwaysOpen(false)}>
                <span className="cmc-intelligence-node__icon"><Icon aria-hidden="true" /></span>
                <span className="cmc-intelligence-node__copy">
                  <span className="cmc-intelligence-node__layer nexus-glow-text">{layer}</span>
                  <span className="cmc-intelligence-node__label nexus-glow-text">{label}</span>
                </span>
                <ArrowUpRight className="cmc-intelligence-node__arrow" aria-hidden="true" />
              </a>
              <span className="cmc-intelligence-dust-trail" aria-hidden="true">{Array.from({ length: 6 }, (_, index) => <i key={index} />)}</span>
            </div>
          );
        })}

        <div data-pathway-destination="" data-orbit-side="left" className="cmc-intelligence-destination cmc-intelligence-destination--module-assessment">
          <a className="cmc-intelligence-module nexus-node-plate nexus-touch-target cmc-intelligence-module--assessment" href="#toefl-ibt-mock" {...connectionHandlers("TOEFL iBT")} onClick={() => setPathwaysOpen(false)}>
            <span className="cmc-intelligence-module__icon"><ClipboardCheck aria-hidden="true" /></span>
            <span className="cmc-intelligence-module__copy"><small className="nexus-glow-text">ASSESSMENT MODULE</small><strong className="nexus-glow-text">TOEFL iBT · 4 skills</strong></span>
            <ArrowUpRight className="cmc-intelligence-module__arrow" aria-hidden="true" />
          </a>
          <span className="cmc-intelligence-dust-trail" aria-hidden="true">{Array.from({ length: 6 }, (_, index) => <i key={index} />)}</span>
        </div>
        <div data-pathway-destination="" data-orbit-side="right" className="cmc-intelligence-destination cmc-intelligence-destination--module-analytics">
          <a className="cmc-intelligence-module nexus-node-plate nexus-touch-target cmc-intelligence-module--analytics" href="#live-results" {...connectionHandlers("Live results")} onClick={() => setPathwaysOpen(false)}>
            <span className="cmc-intelligence-module__icon"><Activity aria-hidden="true" /></span>
            <span className="cmc-intelligence-module__copy"><small className="nexus-glow-text">CLASS ANALYTICS</small><strong className="nexus-glow-text">Live results</strong></span>
            <ArrowUpRight className="cmc-intelligence-module__arrow" aria-hidden="true" />
          </a>
          <span className="cmc-intelligence-dust-trail" aria-hidden="true">{Array.from({ length: 6 }, (_, index) => <i key={index} />)}</span>
        </div>
      </div>

      <a
        ref={launcher}
        className="cmc-intelligence-node nexus-node-plate nexus-touch-target cmc-intelligence-node--ai"
        href="#features"
        aria-expanded={pathwaysOpen}
        aria-controls="cmc-intelligence-destinations"
        aria-label={pathwaysOpen ? 'Open Intelligence systems' : 'Show six destination shortcuts'}
        aria-describedby="cmc-ai-launcher-help"
        {...connectionHandlers("Intelligence systems")}
        onClick={(event) => {
          if (window.matchMedia('(max-width: 900px)').matches || pathwaysOpen) {
            setPathwaysOpen(false);
            return;
          }
          event.preventDefault();
          setPathwaysOpen(true);
        }}
      >
        <span className="cmc-intelligence-node__icon"><Layers3 aria-hidden="true" /></span>
        <span className="cmc-intelligence-node__copy">
          <span className="cmc-intelligence-node__layer nexus-glow-text">AI · 6 PATHWAYS</span>
          <span className="cmc-intelligence-node__label nexus-glow-text">Intelligence systems</span>
        </span>
        <span className="sr-only" id="cmc-ai-launcher-help">On desktop, activate to unfold six destination shortcuts. Activate again to open Intelligence systems. On phones and tablets the six shortcuts are hidden so the sphere stays clear and touchable.</span>
      </a>
      <div className="cmc-intelligence-telemetry nexus-node-plate" aria-label="Network map coverage">
        <span className="nexus-glow-text"><strong>{SITE_PAGES.length}</strong> linked destinations</span>
        <i aria-hidden="true" />
        <span className="nexus-glow-text"><strong>{PAGE_GROUPS.length}</strong> pathways</span>
        {/* Sphere entry point for the floating Nova assistant (app root);
            opens the same chat panel via the cmc:open-assistant event. */}
        <button
          type="button"
          onClick={() => openAssistant()}
          aria-label="Ask Nova, the AI assistant"
          className="ml-1 inline-flex cursor-pointer items-center gap-1 rounded-full border border-violet-300/50 bg-[linear-gradient(135deg,#a78bfa,#8b5cf6_55%,#7c3aed)] px-2.5 py-1 text-[10px] font-bold tracking-wide text-white transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 [font:inherit]"
        >
          <Sparkles className="h-3 w-3" aria-hidden="true" /> Ask AI
        </button>
      </div>

      <div className="cmc-intelligence-prompt" aria-hidden="true">
        <span className="cmc-intelligence-pulse" />
        <span>Drag to explore <b>·</b> Select a node to enter</span>
      </div>
    </aside>
  );
}
