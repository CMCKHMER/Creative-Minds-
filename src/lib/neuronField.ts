// Neurons that drift after the pointer — the pure part (no DOM, no canvas).
//
// Owner request (Nov 2026): "add neurons that slowly follow mouse when mouse
// is near". This file holds the motion only: plain typed arrays in, motion
// out, so it can be unit-tested (src/tests/neuronField.test.ts). The painter
// is src/lib/neurons.ts.
//
// One Float32Array holds each neuron's state — four numbers per neuron:
//
//     [x, y, vx, vy]     CSS pixels, pixels per second
//
// and a second one holds its resting place on the page's canvas:
//
//     [x, y, kind]       kind 0 = cell body, kind 1 = drifting mote
//
// HOW IT FOLLOWS
//   Every neuron has a target, and the target is what moves — the neuron
//   eases after it with a spring and damping, so its motion is always a
//   slow glide, never a snap:
//
//   * pointer away — the target is the neuron's home (plus a shared, very
//     slow sway and its own tiny wobble), so the field breathes in place;
//   * pointer within reach — the target LEANS toward it: a fraction of the
//     way from home to the pointer, scaled by how close the pointer is,
//     strongest just inside the reach and fading to nothing at its edge, so
//     neurons outside the radius have no reason to move at all;
//   * pointer on top of a neuron — the target flips to a polite ring just
//     outside the inner zone, so a neuron never piles onto the cursor; it
//     steps aside, and comes back home afterwards.
//
//   The spring gain, damping and a hard speed cap keep all of it slow and
//   frame-rate independent: forces are per second and integrated by the
//   caller's dt, clamped so a background tab cannot explode the motion.

/** Spring gain toward the pointer-leaning target, per second² . */
export const NEURON_FOLLOW = 2.1;
/** Velocity damping, per second (higher = calmer). */
export const NEURON_DAMPING = 2.4;
/** Spring gain back to home once the pointer is away, per second² . */
export const NEURON_RETURN = 1.4;
/** Hard speed cap, pixels per second — slow, however the mouse is flicked. */
export const NEURON_MAX_SPEED = 70;
/** The most a neuron leans toward the pointer: this fraction of the way. */
export const NEURON_PULL = 0.55;
/** Inside this fraction of the radius the neuron steps aside instead. */
const NEURON_INNER = 0.34;

export interface NeuronLayout {
  /** Canvas size in CSS pixels. */
  width: number;
  height: number;
  /** Size multiplier for gap lengths, glow sizes and speeds. */
  scale: number;
  /** How many neurons to draw. */
  count: number;
  /** The seed the homes were placed with (kept so a resize keeps the feel). */
  seed: number;
}

/** Small deterministic random (mulberry32) — same seed, same field. */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * How many neurons fit this canvas, and how large they should be.
 *
 * A sparse field reads as "neurons" — dozens of dots with fine synapses
 * between them; a dense one reads as noise (and costs battery). So the count
 * follows the area with a tight cap: a laptop gets ~40, a phone a handful of
 * bigger motes. Touch screens (coarse pointers, no mouse to follow) get a
 * thinner, larger field.
 */
export function neuronLayout(width: number, height: number, pointer: 'fine' | 'coarse', seed = 1): NeuronLayout {
  const w = Math.max(0, width);
  const h = Math.max(0, height);
  const area = w * h;
  const count = pointer === 'coarse'
    ? Math.round(Math.min(16, Math.max(8, area / 85000)))
    : Math.round(Math.min(72, Math.max(18, area / 30000)));
  const scale = Math.min(1.35, Math.max(0.62, Math.sqrt(area / (1440 * 900))));
  return { width: w, height: h, scale, count, seed };
}

/** The influence of the pointer at `distance` pixels, for a given radius. */
export function neuronInfluence(distance: number, radius: number): number {
  if (radius <= 0 || distance >= radius) return 0;
  if (distance <= 0) return 1;
  const t = distance / radius;
  return 1 - t * t;
}

/** Scatters the resting places across the whole canvas. */
export function pickNeuronHomes(layout: NeuronLayout): Float32Array {
  const { width, height, count, seed } = layout;
  const next = random(seed || 1);
  const homes = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    homes[i * 3] = next() * width;
    homes[i * 3 + 1] = next() * height;
    // One in five is a small mote rather than a cell body with a halo.
    homes[i * 3 + 2] = next() < 0.2 ? 1 : 0;
  }
  return homes;
}

/** A slow, per-neuron wobble (-1…1) so a resting field still breathes. */
export function pickNeuronJitter(count: number, seed = 7): Float32Array {
  const next = random(seed || 7);
  const jitter = new Float32Array(count);
  for (let i = 0; i < count; i++) jitter[i] = next() * 2 - 1;
  return jitter;
}

/** Starts every neuron at home, at rest — the copy the painter animates. */
export function neuronStateFromHomes(homes: Float32Array<ArrayBufferLike>): Float32Array<ArrayBufferLike> {
  const state = new Float32Array((homes.length / 3) * 4);
  for (let i = 0, n = homes.length / 3; i < n; i++) {
    state[i * 4] = homes[i * 3];
    state[i * 4 + 1] = homes[i * 3 + 1];
  }
  return state;
}

export interface StepOptions {
  width: number;
  height: number;
  /** Distance from the pointer at which the pull begins. */
  radius: number;
  /** Seconds since the previous step (clamped to 0…0.05). */
  dt: number;
  /** Pointer position in CSS pixels, or null when it is away. */
  pointer?: { x: number; y: number } | null;
  /** Gentle shared sway of the resting targets, in pixels. */
  windX?: number;
  windY?: number;
  /** Per-neuron wobble (-1…1), from pickNeuronJitter. */
  jitter?: Float32Array | null;
}

/** Advances the field by `dt` seconds. Writes into `state` in place. */
export function stepNeurons(
  state: Float32Array<ArrayBufferLike>,
  homes: Float32Array<ArrayBufferLike>,
  options: StepOptions,
): void {
  const { width, height, radius, pointer } = options;
  const dt = Number.isFinite(options.dt) ? Math.min(0.05, Math.max(0, options.dt)) : 0;
  if (dt === 0) return;
  const windX = options.windX ?? 0;
  const windY = options.windY ?? 0;
  const jitter = options.jitter ?? null;
  const count = Math.min(state.length >> 2, homes.length / 3);
  const radius2 = radius * radius;
  const inner = radius * NEURON_INNER;
  const damping = Math.exp(-NEURON_DAMPING * dt);

  for (let i = 0; i < count; i++) {
    const s = i * 4;
    let x = state[s];
    let y = state[s + 1];
    let vx = state[s + 2];
    let vy = state[s + 3];
    const wobble = jitter ? jitter[i] : 0;

    // The neuron's resting place, breathing slowly.
    let tx = homes[i * 3] + windX + wobble * 3;
    let ty = homes[i * 3 + 1] + windY + wobble * 2;
    let gain = NEURON_RETURN;

    if (pointer) {
      const dx = pointer.x - x;
      const dy = pointer.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < radius2 * 0.99) {
        gain = NEURON_FOLLOW;
        if (d2 > inner * inner) {
          // Lean toward the pointer — a fraction of the way, fading out at
          // the edge of the reach.
          const d = Math.sqrt(d2);
          const lean = neuronInfluence(d, radius) * NEURON_PULL;
          tx += (pointer.x - tx) * lean;
          ty += (pointer.y - ty) * lean;
        } else {
          // Too close: step aside to the ring just outside the inner zone.
          const d = Math.sqrt(d2);
          const sign = wobble >= 0 ? 1 : -1;
          const ux = d > 0.5 ? (x - pointer.x) / d : sign;
          const uy = d > 0.5 ? (y - pointer.y) / d : 0;
          tx = pointer.x + ux * inner * 1.1;
          ty = pointer.y + uy * inner * 1.1;
        }
      }
    }

    const fx = (tx - x) * gain;
    const fy = (ty - y) * gain;

    vx = (vx + fx * dt) * damping;
    vy = (vy + fy * dt) * damping;

    const speed = Math.hypot(vx, vy);
    if (speed > NEURON_MAX_SPEED) {
      const cap = NEURON_MAX_SPEED / speed;
      vx *= cap;
      vy *= cap;
    }

    x += vx * dt;
    y += vy * dt;

    // Never let a neuron leave the canvas — it would wait off-screen until
    // the spring brought it back, and meanwhile its synapses would still be
    // drawn to the edge.
    if (x < 0) { x = 0; vx = Math.abs(vx) * 0.4; } else if (x > width) { x = width; vx = -Math.abs(vx) * 0.4; }
    if (y < 0) { y = 0; vy = Math.abs(vy) * 0.4; } else if (y > height) { y = height; vy = -Math.abs(vy) * 0.4; }

    state[s] = x;
    state[s + 1] = y;
    state[s + 2] = vx;
    state[s + 3] = vy;
  }
}

/**
 * Whether the field is welcome here: no reduced motion, no data saver, no
 * very slow connection, no very small device memory. Same bar as the title
 * particles (see shouldAnimateTitle).
 */
export function shouldAnimateNeurons(hints: {
  reducedMotion: boolean;
  saveData?: boolean;
  deviceMemory?: number;
  effectiveType?: string;
}): boolean {
  if (hints.reducedMotion || hints.saveData) return false;
  if (typeof hints.deviceMemory === 'number' && hints.deviceMemory <= 2) return false;
  if (hints.effectiveType && /(^|-)2g$|^3g$/.test(hints.effectiveType)) return false;
  return true;
}
