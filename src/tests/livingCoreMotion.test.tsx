import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { IntelligenceOverlay } from '../components/IntelligenceOverlay';

const overlay = readFileSync('src/components/IntelligenceOverlay.tsx', 'utf8');
const motion = readFileSync('src/components/core-living-motion.css', 'utf8');
const sphere = readFileSync('public/hologram-navigation.html', 'utf8');

describe('living core presentation', () => {
  it('keeps the existing links and exposes a decorative connection for hover and keyboard focus', () => {
    const html = renderToStaticMarkup(createElement(IntelligenceOverlay));
    expect(html).toContain('href="#teacher-tools"');
    expect(html).toContain('href="#toefl-ibt-mock"');
    expect(html).toContain('aria-hidden="true" data-active="false"');
    expect(overlay).toContain('onPointerEnter');
    expect(overlay).toContain('onFocus:');
    expect(overlay).toContain('cmc-nexus-connection');
    expect(overlay).toContain('project(engine.camera)');
    expect(motion).toContain('pointer-events: none');
  });
  it('restores the original pathway buttons while keeping their laser-like launch dust trail', () => {
    const html = renderToStaticMarkup(createElement(IntelligenceOverlay));
    expect(html).not.toContain('cmc-intelligence-floating-label');
    expect(html).toContain('cmc-intelligence-node__icon');
    expect(html).toContain('cmc-intelligence-node__copy');
    expect(html).toContain('cmc-intelligence-module__copy');
    expect(html).toContain('cmc-intelligence-dust-trail');
    expect(motion).not.toContain('cmc-pathway-world-spin');
    expect(motion).toContain('width: var(--cmc-rail-size,88px)');
    expect(motion).toContain('@keyframes cmc-planet-drift');
    expect(motion).toContain('background:radial-gradient(circle at 29% 20%');
    expect(motion).toContain('@keyframes cmc-pathway-star-dust');
    expect(motion).toContain('cmc-pathway-dust-trail 2.35s');
    expect(motion).toContain('--dust-x: 91%');
    expect(motion).toContain('width: 5px; height: 5px');
    expect(motion).toContain('prefers-reduced-motion: reduce');
    expect(motion).toContain('--dust-trail-length: calc(50vw - clamp(22px, 18vw, 300px) - var(--dust-button-half))');
    expect(motion).toContain('prefers-reduced-motion: reduce');
  });

  it('freezes ambient motion when reduced motion is requested and maintains light styling', () => {
    expect(motion).toContain('prefers-reduced-motion: reduce');
    expect(motion).toContain('html.light');
    expect(sphere).toContain('time += REDUCED ? 0 : dt');
    expect(sphere).toContain('document.hidden || galaxyTransiting');
    expect(sphere).toContain('(REDUCED ? 0 : dt) * s.speed');
    expect(sphere).toContain('holo.group.position.y = holoRefl.group.position.y');
    expect(sphere).toContain('float cyanArc=');
    expect(sphere).toContain('float goldArc=');
    expect(sphere).toContain('float travel=fract(uTime/14.0)');
  });
});
