// One world on the knowledge galaxy.
//
// A node is the map's only interactive element, so it is a real <button>:
// Tab reaches it, Enter/Space selects it, arrow keys move to the nearest world
// in that direction (handled by the parent), and its accessible name is the
// page title plus its blurb. Everything drawn inside is aria-hidden decoration
// except the name.
//
// The visual hierarchy is earned, not decorative: `tier` comes from the page's
// degree in the real link graph, so the biggest worlds are the most connected
// pages. Hubs get a planet body, an orbit ring, a satellite and a heavier glow;
// minor worlds are small dots that gain detail as you zoom in.
//
// All motion here is CSS: an orbit ring turning and a soft ping on active
// learning paths. Both are transform/opacity only, and both are disabled under
// prefers-reduced-motion by galaxy.css. The engine (canvas) draws the photons;
// this file draws the worlds.

import { memo } from 'react';
import type { CSSProperties } from 'react';
import { PAGE_ICONS } from './pageIcons';
import type { SystemStar } from '../lib/knowledgeGalaxy';
import type { SitePage } from '../lib/sitePages';

export interface GalaxyNodeProps {
  star: SystemStar;
  label: string;
  active: boolean;
  lit: boolean;
  onRoute: boolean;
  dim: boolean;
  hidden: boolean;
  labelled: boolean;
  /** 0…1 observed traffic (public results), or 0 when there is none. */
  heat: number;
  /** The learner has opened this page before. */
  visited: boolean;
  /** Relative connection count, 0…1, for the hover metrics bar. */
  degreeShare: number;
  /** Position of the name relative to the node, in screen pixels. */
  labelX: number;
  labelY: number;
  labelAnchor: 'middle' | 'end' | 'start';
  onSelect: (page: SitePage) => void;
  /** Arrow keys move to the nearest world in that direction (parent owns
   *  the geometry; this file only reports the intent). */
  onArrow: (dx: number, dy: number) => void;
  onHover: (id: string | null) => void;
  registerRef: (node: HTMLButtonElement | null) => void;
}

function orbitPeriod(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return 22 + (Math.abs(h) % 19);
}

export const GalaxyNode = memo(function GalaxyNode({
  star, label, active, lit, onRoute, dim, hidden, labelled, heat, visited, degreeShare,
  labelX, labelY, labelAnchor, onSelect, onArrow, onHover, registerRef,
}: GalaxyNodeProps) {
  const { page, galaxy } = star;
  const Icon = PAGE_ICONS[page.icon];
  const hot = heat >= 0.6;
  const warm = heat > 0 && heat < 0.6;

  return (
    <button
      type="button"
      ref={registerRef}
      data-node
      data-page={page.id}
      data-galaxy={galaxy.id}
      data-hue={galaxy.hue}
      data-tier={star.tier}
      data-active={active ? 'true' : undefined}
      data-lit={lit ? 'true' : undefined}
      data-route={onRoute ? 'true' : undefined}
      data-dim={dim ? 'true' : undefined}
      data-hidden={hidden ? 'true' : undefined}
      data-heat={hot ? 'hot' : warm ? 'warm' : undefined}
      data-visited={visited ? 'true' : undefined}
      className="cmc-galaxy-node"
      style={{
        left: `${star.u * 100}%`,
        top: `${star.v * 100}%`,
        '--orbit-period': `${orbitPeriod(page.id)}s`,
        '--heat': heat.toFixed(2),
        '--label-x': `${labelX}px`,
        '--label-y': `${labelY}px`,
      } as CSSProperties}
      aria-label={`${page.title}. ${page.blurb}`}
      aria-pressed={active}
      aria-describedby={active ? 'cmc-galaxy-dossier' : undefined}
      onClick={() => onSelect(page)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          event.stopPropagation();
          onSelect(page);
          return;
        }
        const dirs: Record<string, [number, number]> = {
          ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
        };
        const dir = dirs[event.key];
        if (dir) {
          event.preventDefault();
          event.stopPropagation();
          onArrow(dir[0], dir[1]);
        }
      }}
      onPointerEnter={() => onHover(page.id)}
      onPointerLeave={() => onHover(null)}
      onFocus={() => onHover(page.id)}
      onBlur={() => onHover(null)}
    >
      {/* orbit + satellite: a world with something in orbit reads as a system */}
      {star.tier !== 'minor' && (
        <>
          <span className="cmc-galaxy-orbit" aria-hidden="true" />
          <span className="cmc-galaxy-satellite" aria-hidden="true" />
        </>
      )}

      {/* the pulse: this world sits on an active learning path */}
      <span className="cmc-galaxy-ping" aria-hidden="true" />

      <span className="cmc-galaxy-disc" aria-hidden="true">
        <Icon aria-hidden="true" />
        {heat > 0 && <span className="cmc-galaxy-heat" aria-hidden="true" />}
        {visited && <span className="cmc-galaxy-visited" aria-hidden="true" />}
      </span>

      <span
        className="cmc-galaxy-node-label"
        data-hidden={labelled ? undefined : 'true'}
        data-far={lit && !active ? undefined : undefined}
        data-anchor={labelAnchor}
        style={{ transform: `translate(${labelX}px, ${labelY}px) scale(var(--label-scale, 1))`, translate: labelAnchor === 'middle' ? '-50% 0' : labelAnchor === 'start' ? '0 0' : '-100% 0' } as CSSProperties}
      >
        {label}
      </span>

      {/* Hover/focus card. Real numbers only: degree from the link graph, heat
          from the public results feed, visited from the local record. */}
      <span className="cmc-galaxy-tip" aria-hidden="true">
        <span className="cmc-galaxy-tip-name">{page.title}</span>
        <span className="cmc-galaxy-tip-sub">{galaxy.name}</span>
        <span className="cmc-galaxy-tip-metric">
          <span>{star.degree} connections</span>
          <span className="cmc-galaxy-tip-bar">
            <span style={{ width: `${Math.round(degreeShare * 100)}%` }} />
          </span>
        </span>
        <span className="cmc-galaxy-tip-row">
          {heat > 0 ? (
            <span data-hot={hot ? 'true' : undefined}>{Math.round(heat * 100)}% live heat</span>
          ) : (
            <span data-quiet="true">no live results</span>
          )}
          <span>{visited ? 'visited' : 'not visited'}</span>
        </span>
        <span className="cmc-galaxy-tip-cta">Click to open the dossier</span>
      </span>
    </button>
  );
});
