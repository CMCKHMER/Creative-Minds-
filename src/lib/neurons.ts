// Neurons that slowly follow the pointer — the painter.
//
// Owner request (Nov 2026): "add neurons that slowly follow mouse when mouse
// is near". Mounted by src/components/NeuronField.tsx; the motion itself is
// src/lib/neuronField.ts (pure, unit-tested). This file only draws.
//
// One canvas, fixed under the page content:
//   * the neurons (soft gold cell bodies with a halo, a few small motes);
//   * synapses between neurons that drift close to each other — lines that
//     gently brighten and dim with distance, so the web looks alive;
//   * four arms around every cell body, each easing toward the nearest other
//     neuron or toward the pointer when it is inside the reach.
//
// Everything is slow: the pointer pull tops out around 60 px/s and the
// damping brings a neuron to rest within a second of the cursor leaving, so
// the field follows, then settles. Colours come from CSS variables, so the
// gold reads warmer on the light theme (see src/gold.css).

import {
  NEURON_MAX_SPEED,
  neuronLayout,
  neuronStateFromHomes,
  pickNeuronHomes,
  pickNeuronJitter,
  stepNeurons,
  type NeuronLayout,
} from './neuronField';

export interface MountNeuronsOptions {
  canvas: HTMLCanvasElement;
  /** Device pixels per CSS pixel (defaults to window.devicePixelRatio). */
  pixelRatio?: number;
  /** The seed for the resting field; same seed, same field. */
  seed?: number;
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** Reads a CSS colour into rgb channels; falls back when the value is empty. */
function readColor(raw: string, fallback: Rgb): { rgb: Rgb; alpha: number } {
  const value = raw.trim();
  if (!value) return { rgb: fallback, alpha: 1 };
  const hex = /^#([0-9a-f]{6})$/i.exec(value);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return { rgb: { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }, alpha: 1 };
  }
  const rgba = /^rgba?\(([^)]+)\)$/i.exec(value);
  if (rgba) {
    const parts = rgba[1].split(/[,/\s]+/).filter(Boolean).map(Number);
    if (parts.length >= 3 && parts.every((p) => Number.isFinite(p))) {
      return { rgb: { r: parts[0], g: parts[1], b: parts[2] }, alpha: Number.isFinite(parts[3]) ? parts[3] : 1 };
    }
  }
  return { rgb: fallback, alpha: 1 };
}

/** The colours, re-read on every mount and whenever the theme flips. */
function readPalette(canvas: HTMLCanvasElement) {
  const styles = getComputedStyle(canvas);
  const pick = (name: string, fallback: Rgb) => readColor(styles.getPropertyValue(name), fallback);
  return {
    body: pick('--neuron-body', { r: 179, g: 175, b: 143 }),
    mote: pick('--neuron-mote', { r: 200, g: 188, b: 125 }),
    web: pick('--neuron-web', { r: 151, g: 140, b: 91 }),
    reach: pick('--neuron-reach', { r: 212, g: 175, b: 55 }),
  };
}

const rgba = ({ r, g, b }: Rgb, a: number) => `rgba(${r}, ${g}, ${b}, ${a})`;

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Starts the field. Returns a cleanup function; call it on unmount.
 * Draws one static frame instead when the viewer prefers reduced motion,
 * and nothing at all when the canvas has no 2d context.
 */
export function mountNeurons({ canvas, pixelRatio, seed = 0x6e657572 }: MountNeuronsOptions): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const ratio = Math.max(1, Math.min(2.5, pixelRatio ?? window.devicePixelRatio ?? 1));
  const pointerKind = window.matchMedia('(pointer: coarse)').matches ? 'coarse' as const : 'fine' as const;

  let palette = readPalette(canvas);
  let layout: NeuronLayout = { width: 0, height: 0, scale: 1, count: 0, seed };
  // ArrayBufferLike: the lib types (TS 5.7+) hand back SharedArrayBuffer
  // flavours from these helpers; the painter only reads and writes them.
  let homes: Float32Array<ArrayBufferLike> = new Float32Array(0);
  let state: Float32Array<ArrayBufferLike> = new Float32Array(0);
  let jitter: Float32Array<ArrayBufferLike> = new Float32Array(0);
  let frame = 0;
  let last = 0;
  let elapsed = 0;
  let running = false;

  // The pointer, in CSS pixels. `active` drops to false shortly after the
  // pointer leaves the window or goes idle, so the field settles again.
  const pointer = { x: 0, y: 0, active: false };
  let leaveTimer = 0;

  const reset = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    layout = neuronLayout(width, height, pointerKind, seed);
    homes = pickNeuronHomes(layout);
    state = neuronStateFromHomes(homes);
    jitter = pickNeuronJitter(layout.count);
  };

  const drawLinks = (reachLimit: number) => {
    const count = layout.count;
    // A light web: each neuron looks only at the few after it, so the cost
    // stays linear-ish even with 70 neurons.
    for (let i = 0; i < count; i++) {
      const ax = state[i * 4];
      const ay = state[i * 4 + 1];
      for (let j = i + 1; j < count && j <= i + 4; j++) {
        const bx = state[j * 4];
        const by = state[j * 4 + 1];
        const dx = bx - ax;
        const dy = by - ay;
        const d = Math.hypot(dx, dy);
        if (d > reachLimit) continue;
        const strength = 1 - d / reachLimit;
        const alpha = strength * strength * 0.5 * palette.web.alpha;
        if (alpha < 0.02) continue;
        ctx.strokeStyle = rgba(palette.web.rgb, alpha);
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
    }

    if (!pointer.active) return;
    // The pointer's own synapse: the closest neurons link to it.
    for (let i = 0; i < count; i++) {
      const dx = pointer.x - state[i * 4];
      const dy = pointer.y - state[i * 4 + 1];
      const d = Math.hypot(dx, dy);
      if (d > reachLimit) continue;
      const alpha = (1 - d / reachLimit) * 0.32 * palette.web.alpha;
      if (alpha < 0.02) continue;
      ctx.strokeStyle = rgba(palette.mote.rgb, alpha);
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(state[i * 4], state[i * 4 + 1]);
      ctx.lineTo(pointer.x, pointer.y);
      ctx.stroke();
    }
  };

  const drawArms = (reachLimit: number) => {
    const count = layout.count;
    for (let i = 0; i < count; i++) {
      if (homes[i * 3 + 2] === 1) continue; // motes have no arms
      const x = state[i * 4];
      const y = state[i * 4 + 1];
      // Four arms at a deliberate, slightly irregular angle per neuron.
      const base = (jitter[i] * 0.9 + i * 0.37) % (Math.PI * 2);
      for (let k = 0; k < 4; k++) {
        const angle = base + (k * Math.PI) / 2 + jitter[i] * 0.35;
        let target = reachLimit * 0.55;
        if (pointer.active) {
          const pd = Math.hypot(pointer.x - x, pointer.y - y);
          if (pd < reachLimit) target = Math.max(target, Math.min(reachLimit, pd));
        }
        const tipX = x + Math.cos(angle) * target;
        const tipY = y + Math.sin(angle) * target;
        const grad = ctx.createLinearGradient(x, y, tipX, tipY);
        grad.addColorStop(0, rgba(palette.reach.rgb, 0.5 * palette.reach.alpha));
        grad.addColorStop(1, rgba(palette.reach.rgb, 0));
        ctx.strokeStyle = grad;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();
      }
    }
  };

  const drawBodies = () => {
    const count = layout.count;
    const s = layout.scale;
    for (let i = 0; i < count; i++) {
      const x = state[i * 4];
      const y = state[i * 4 + 1];
      const mote = homes[i * 3 + 2] === 1;
      if (mote) {
        ctx.fillStyle = rgba(palette.mote.rgb, 0.55 * palette.mote.alpha);
        ctx.beginPath();
        ctx.arc(x, y, 1.6 * s, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      // A soft halo so the cell body glows rather than sits.
      const glowRadius = 16 * s;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, glowRadius);
      glow.addColorStop(0, rgba(palette.body.rgb, 0.2 * palette.body.alpha));
      glow.addColorStop(0.55, rgba(palette.body.rgb, 0.07 * palette.body.alpha));
      glow.addColorStop(1, rgba(palette.body.rgb, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, glowRadius, 0, Math.PI * 2);
      ctx.fill();
      // The nucleus.
      ctx.fillStyle = rgba(palette.body.rgb, 0.95 * palette.body.alpha);
      ctx.beginPath();
      ctx.arc(x, y, (2.6 + jitter[i] * 0.5) * s, 0, Math.PI * 2);
      ctx.fill();
      // A faint rim, drawn just outside the nucleus.
      ctx.strokeStyle = rgba(palette.mote.rgb, 0.38 * palette.mote.alpha);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(x, y, 5.4 * s, 0, Math.PI * 2);
      ctx.stroke();
    }
  };

  const paint = (dt: number) => {
    elapsed += dt;
    const windX = Math.sin(elapsed * 0.13) * 1.4;
    const windY = Math.cos(elapsed * 0.093) * 1.1;
    if (dt > 0) {
      stepNeurons(state, homes, {
        width: layout.width,
        height: layout.height,
        radius: 172 * layout.scale,
        dt,
        pointer: pointer.active ? pointer : null,
        windX,
        windY,
        jitter,
      });
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const reachLimit = 150 * layout.scale;
    drawLinks(reachLimit);
    drawArms(reachLimit);
    drawBodies();
  };

  const tick = (now: number) => {
    if (!running) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    paint(dt);
    frame = window.requestAnimationFrame(tick);
  };

  const start = () => {
    if (running || reducedMotion()) return;
    running = true;
    last = 0;
    frame = window.requestAnimationFrame(tick);
  };

  const stop = () => {
    running = false;
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
  };

  const onPointerMove = (event: PointerEvent) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
    if (leaveTimer) window.clearTimeout(leaveTimer);
    // A mouse that stops moving is still "near" for a while; only after a
    // pause does the field ease back home. 2.6 s is long enough to feel alive
    // and short enough that the page calms down when left alone.
    leaveTimer = window.setTimeout(() => { pointer.active = false; }, 2600);
  };
  const onPointerOut = () => {
    if (leaveTimer) window.clearTimeout(leaveTimer);
    leaveTimer = window.setTimeout(() => { pointer.active = false; }, 600);
  };

  const resize = () => {
    reset();
    palette = readPalette(canvas);
    if (reducedMotion()) { running = false; paint(0); }
  };

  reset();
  palette = readPalette(canvas);

  if (reducedMotion()) {
    // One calm, static field — no rAF loop, no pointer wiring.
    paint(0);
    window.addEventListener('resize', resize, { passive: true });
    return () => window.removeEventListener('resize', resize);
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerMove, { passive: true });
  document.addEventListener('pointerleave', onPointerOut);
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('blur', () => { pointer.active = false; });
  const onMotionChange = () => { if (reducedMotion()) { stop(); paint(0); } else { start(); } };
  motionQuery.addEventListener?.('change', onMotionChange);

  // Only run while the field is on screen and the tab is visible.
  const intersection = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) start();
      else stop();
    })
    : null;
  intersection?.observe(canvas);
  const onVisibility = () => { if (document.hidden) stop(); else start(); };
  document.addEventListener('visibilitychange', onVisibility);

  start();

  return () => {
    stop();
    intersection?.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerdown', onPointerMove);
    document.removeEventListener('pointerleave', onPointerOut);
    window.removeEventListener('resize', resize);
    motionQuery.removeEventListener?.('change', onMotionChange);
    if (leaveTimer) window.clearTimeout(leaveTimer);
  };
}

/** Kept for the canvas sizing notes in NeuronField.tsx. */
export const NEURON_MAX_SPEED_PX = NEURON_MAX_SPEED;
