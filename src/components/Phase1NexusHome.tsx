import { useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Compass,
  ExternalLink,
  LayoutGrid,
  Minus,
  Plus,
  Radio,
  RotateCcw,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { PAGE_GROUPS, SITE_PAGES } from '../lib/sitePages';
import { WelcomePanel } from './WelcomePanel';
import './phase1-nexus-home.css';

interface GalaxyNode {
  id: string;
  name: string;
  category: string;
  stats: string;
  badge: 'CORE' | 'LIVE' | 'ARCHIVE';
  summary: string;
  route: string;
  icon: typeof BookOpen;
  action?: 'core';
}

const PHASE1_NODES: GalaxyNode[] = [
  {
    id: 'khmer-history',
    name: 'KHMER HISTORY ARCHIVE',
    category: 'Heritage & Civilization',
    stats: 'Cambodian history collection',
    badge: 'ARCHIVE',
    summary: 'Explore Cambodia’s history and heritage through the Khmer History Archive and its connected 3D exhibits.',
    route: 'khmer-history',
    icon: BookOpen,
  },
  {
    id: 'about-cmc',
    name: 'ABOUT CMC',
    category: 'Network Architecture',
    stats: 'Features, resources & programs',
    badge: 'LIVE',
    summary: 'Explore the learning tools, classroom resources, programs, and pathways available across the Creative Minds Network.',
    route: 'features',
    icon: LayoutGrid,
  },
  {
    id: 'cmc-ai-core',
    name: 'CMC AI CORE',
    category: 'Autonomous Intelligence',
    stats: 'Ask the learning assistant',
    badge: 'CORE',
    summary: 'Open the CMC Core to search the network, ask a question, or use its available voice controls.',
    route: 'features',
    icon: Zap,
    action: 'core',
  },
  {
    id: 'intelligence-systems',
    name: 'INTELLIGENCE SYSTEMS',
    category: 'Curriculum Graph',
    stats: 'Learning & assessment pathways',
    badge: 'LIVE',
    summary: 'Browse the connected assessment, learning, teacher, and knowledge pathways in the CMC network.',
    route: 'resources',
    icon: Activity,
  },
];

interface Phase1NexusHomeProps {
  onOpenCore: () => void;
  onOpenQuickLinks: () => void;
  onOpenWorldExplorer: () => void;
  onNavigate: (route: string, title?: string) => void;
}

/** The interactive home cockpit that sits over the existing live command sphere. */
export function Phase1NexusHome({ onOpenCore, onOpenQuickLinks, onOpenWorldExplorer, onNavigate }: Phase1NexusHomeProps) {
  const [activeNode, setActiveNode] = useState<GalaxyNode | null>(null);
  const [zoomLevel, setZoomLevel] = useState(100);
  const handleZoom = (delta: number) => setZoomLevel((previous) => Math.min(140, Math.max(75, previous + delta)));
  const enterNode = (node: GalaxyNode) => {
    setActiveNode(null);
    if (node.action === 'core') onOpenCore();
    else onNavigate(node.route, node.name);
  };

  return (
    <main className="cmc-phase1-home" data-inspector-open={Boolean(activeNode)} aria-label="CMC NEXUS home cockpit">
      <section className="cmc-phase1-mission" aria-label="Sector overview">
        <div className="cmc-phase1-panel">
          <div className="cmc-phase1-eyebrow"><span className="cmc-phase1-status-dot" /> CMC · KNOWLEDGE NETWORK</div>
          <h1>NEXUS</h1>
          <p className="cmc-phase1-tagline">THE EDUCATION INTERNET</p>
          <p className="cmc-phase1-summary">A living universe for learning. Navigate standard-aligned pathways, historical archives, and AI-assisted challenges.</p>
          <div className="cmc-phase1-mission__actions">
            <button type="button" className="cmc-phase1-primary" onClick={onOpenWorldExplorer}>
              <Compass size={16} aria-hidden="true" /> Explore Galaxy <ChevronRight size={14} aria-hidden="true" />
            </button>
            <button type="button" className="cmc-phase1-icon-button" onClick={onOpenQuickLinks} title="Open the CMC destination catalog" aria-label="Open destination catalog">
              <LayoutGrid size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <aside className="cmc-phase1-telemetry" aria-label="Live network telemetry">
        <div className="cmc-phase1-panel">
          <div className="cmc-phase1-telemetry__stats">
            <div><span>Linked destinations</span><strong>{SITE_PAGES.length} <small>nodes</small></strong></div>
            <div><span>Pathways</span><strong>{PAGE_GROUPS.length.toString().padStart(2, '0')} <small>tracks</small></strong></div>
          </div>
          <div className="cmc-phase1-telemetry__wire">
            <span className="cmc-phase1-live"><Radio size={13} aria-hidden="true" /> Cambodia education</span>
            <span>Live news and classroom stories</span>
          </div>
        </div>
      </aside>

      <WelcomePanel onStartExploring={onOpenQuickLinks} />

      <div className="cmc-phase1-galaxy" aria-label="Featured CMC network destinations">
        <div className="cmc-phase1-galaxy__scale" style={{ transform: `scale(${zoomLevel / 100})` }}>
          <div className="cmc-phase1-orbit cmc-phase1-orbit--outer orbit-animate" aria-hidden="true" />
          <div className="cmc-phase1-orbit cmc-phase1-orbit--middle orbit-animate" aria-hidden="true" />
          <div className="cmc-phase1-orbit cmc-phase1-orbit--inner" aria-hidden="true" />
          <div className="cmc-phase1-core" aria-hidden="true">
            <div className="cmc-phase1-core__spark"><Sparkles size={20} aria-hidden="true" /><span>NEXUS CORE</span></div>
          </div>
          {PHASE1_NODES.map((node, index) => {
            const Icon = node.icon;
            return (
              <button
                key={node.id}
                type="button"
                className={`cmc-phase1-node cmc-phase1-node--${index + 1} nexus-node-plate nexus-touch-target`}
                onClick={() => setActiveNode(node)}
                aria-label={`Open details for ${node.name.replace(/-/g, ' ')}`}
              >
                <Icon className="cmc-phase1-node__icon" size={17} aria-hidden="true" />
                <span className="cmc-phase1-node__copy">
                  <span className="cmc-phase1-node__name nexus-glow-text">{node.name}</span>
                  <span className="cmc-phase1-node__status"><i className={`cmc-phase1-badge-dot cmc-phase1-badge-dot--${node.badge.toLowerCase()}`} />{node.badge}</span>
                </span>
                <span className="cmc-phase1-node__meta">{node.stats}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeNode && (
        <aside className="cmc-phase1-inspector" aria-label="Destination details" aria-live="polite">
          <div className="cmc-phase1-inspector__heading">
            <div>
              <span>{activeNode.category}</span>
              <h2>{activeNode.name}</h2>
            </div>
            <button type="button" className="cmc-phase1-icon-button" onClick={() => setActiveNode(null)} aria-label="Close destination details">
              <X size={17} aria-hidden="true" />
            </button>
          </div>
          <p>{activeNode.summary}</p>
          <div className="cmc-phase1-inspector__footer">
            <span>{activeNode.stats}</span>
            <button type="button" className="cmc-phase1-enter" onClick={() => enterNode(activeNode)}>
              {activeNode.action === 'core' ? 'Open CMC Core' : 'Enter destination'} <ExternalLink size={14} aria-hidden="true" />
            </button>
          </div>
        </aside>
      )}

      <div className="cmc-phase1-controls" role="group" aria-label="Galaxy view controls">
        <button type="button" className="cmc-phase1-icon-button" onClick={() => handleZoom(-15)} title="Zoom out" aria-label="Zoom out">
          <Minus size={15} aria-hidden="true" />
        </button>
        <span aria-live="polite">{zoomLevel}%</span>
        <button type="button" className="cmc-phase1-icon-button" onClick={() => handleZoom(15)} title="Zoom in" aria-label="Zoom in">
          <Plus size={15} aria-hidden="true" />
        </button>
        <button type="button" className="cmc-phase1-icon-button cmc-phase1-reset" onClick={() => setZoomLevel(100)} title="Reset galaxy view" aria-label="Reset galaxy view">
          <RotateCcw size={14} aria-hidden="true" />
        </button>
        <span className="cmc-phase1-controls__divider" aria-hidden="true" />
        <button type="button" className="cmc-phase1-core-link" onClick={onOpenCore}>
          <Zap size={14} aria-hidden="true" /> Ask CMC Core <ArrowUpRight size={13} aria-hidden="true" />
        </button>
      </div>
    </main>
  );
}

export default Phase1NexusHome;
