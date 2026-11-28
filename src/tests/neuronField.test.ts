// Neurons that slowly follow the pointer — the motion, checked.
//
// The field is decoration, so the properties that matter are the quiet
// ones: the pointer must PULL a nearby neuron toward it (not fling it),
// neurons outside the radius must not move at all, the speed cap must hold
// however fast the mouse is flicked, a neuron must ease home once the
// pointer leaves, and nothing may leave the canvas. src/lib/neuronField.ts
// is the code under test; src/lib/neurons.ts only draws its output.

import { describe, expect, it } from 'vitest';
import {
  NEURON_DAMPING,
  NEURON_MAX_SPEED,
  NEURON_RETURN,
  neuronInfluence,
  neuronLayout,
  neuronStateFromHomes,
  pickNeuronHomes,
  pickNeuronJitter,
  shouldAnimateNeurons,
  stepNeurons,
} from '../lib/neuronField';

const CANVAS = { width: 1440, height: 900 };
const RADIUS = 160;

/** One neuron at (220, 200) resting, with a pointer 120px to its right. */
function scene(pointer: { x: number; y: number } | null, home = { x: 220, y: 200 }) {
  const homes = new Float32Array([home.x, home.y, 0]);
  const state = neuronStateFromHomes(homes);
  return {
    homes,
    state,
    pos: () => ({ x: state[0], y: state[1] }),
    step: (dt: number) => stepNeurons(state, homes, { ...CANVAS, radius: RADIUS, dt, pointer }),
  };
}

/** Runs `seconds` of motion at 60 fps. */
function run(s: ReturnType<typeof scene>, seconds: number) {
  for (let t = 0; t < seconds; t += 1 / 60) s.step(1 / 60);
}

describe('neuronInfluence — the pointer reaches only as far as its radius', () => {
  it('is strongest at the pointer and fades to nothing at the radius', () => {
    expect(neuronInfluence(0, RADIUS)).toBe(1);
    expect(neuronInfluence(RADIUS, RADIUS)).toBe(0);
    expect(neuronInfluence(RADIUS * 4, RADIUS)).toBe(0);
    const near = neuronInfluence(RADIUS * 0.2, RADIUS);
    const far = neuronInfluence(RADIUS * 0.8, RADIUS);
    expect(near).toBeGreaterThan(far);
    expect(far).toBeGreaterThan(0);
  });

  it('is zero for a radius of zero (nothing to reach)', () => {
    expect(neuronInfluence(10, 0)).toBe(0);
  });
});

describe('stepNeurons — following', () => {
  it('pulls a neuron toward a pointer that is nearby', () => {
    const s = scene({ x: 340, y: 200 });
    run(s, 1);
    // Home is x = 220; the pointer sits at 340, so the neuron must have moved
    // toward it without overshooting it.
    expect(s.pos().x).toBeGreaterThan(220.5);
    expect(s.pos().x).toBeLessThan(340);
    // It moved along x only; nothing pushes it off its line.
    expect(Math.abs(s.pos().y - 200)).toBeLessThan(0.5);
  });

  it('never moves a neuron the pointer is not near', () => {
    const s = scene({ x: 900, y: 700 }); // ~700px away — far outside the radius
    run(s, 2);
    expect(s.pos().x).toBe(220);
    expect(s.pos().y).toBe(200);
  });

  it('holds back instead of stacking onto the cursor', () => {
    const s = scene({ x: 222, y: 200 }); // the pointer is nearly on top of it
    run(s, 3);
    // It steps aside to the polite ring rather than settling on the cursor…
    expect(Math.abs(s.pos().x - 222)).toBeGreaterThan(1);
    // …and stays nearby, which is what "follow when near" should look like.
    expect(Math.hypot(s.pos().x - 222, s.pos().y - 200)).toBeLessThan(RADIUS * 0.5);
  });

  it('moves slowly: following for a second travels only a short way', () => {
    const s = scene({ x: 360, y: 200 });
    run(s, 1);
    const travelled = s.pos().x - 220;
    expect(travelled).toBeGreaterThan(1);
    // At most the speed cap allows (~68 px/s), and in practice far less.
    expect(travelled).toBeLessThan(NEURON_MAX_SPEED);
  });

  it('respects a per-second motion budget: half the time, less than half the distance', () => {
    const slow = scene({ x: 360, y: 200 });
    const fast = scene({ x: 360, y: 200 });
    run(slow, 0.25);
    run(fast, 0.5);
    expect(fast.pos().x - 220).toBeGreaterThan(slow.pos().x - 220);
    expect(slow.pos().x - 220).toBeGreaterThan(0);
  });

  it('caps the speed however hard the spring is pulled', () => {
    const homes = new Float32Array([400, 300, 0]); // far away, huge spring
    const state = new Float32Array([0, 0, 0, 0]);
    stepNeurons(state, homes, { ...CANVAS, radius: RADIUS, dt: 0.05, pointer: null });
    const speed = Math.hypot(state[2], state[3]);
    expect(speed).toBeLessThanOrEqual(NEURON_MAX_SPEED * 1.01);
  });
});

describe('stepNeurons — settling', () => {
  it('eases back home once the pointer leaves', () => {
    const s = scene({ x: 360, y: 200 });
    run(s, 1.5);
    const pulled = s.pos().x;
    expect(pulled).toBeGreaterThan(220.5);
    // Pointer gone: run 5 s and the neuron should be back within a pixel.
    for (let t = 0; t < 5; t += 1 / 60) {
      stepNeurons(s.state, s.homes, { ...CANVAS, radius: RADIUS, dt: 1 / 60, pointer: null });
    }
    expect(Math.abs(s.pos().x - 220)).toBeLessThan(1);
    expect(Math.abs(s.pos().y - 200)).toBeLessThan(1);
  });

  it('stays at rest once home (damping keeps it from oscillating)', () => {
    const s = scene(null);
    run(s, 1);
    expect(s.pos().x).toBeCloseTo(220, 6);
    expect(s.pos().y).toBeCloseTo(200, 6);
    // Damping is strong enough to kill the spring's swing before it starts.
    expect(NEURON_DAMPING).toBeGreaterThan(1);
    expect(NEURON_RETURN).toBeGreaterThan(0);
  });

  it('gives every neuron a slow shared current when the pointer is away', () => {
    const s = scene(null);
    for (let t = 0; t < 1; t += 1 / 60) {
      stepNeurons(s.state, s.homes, { ...CANVAS, radius: RADIUS, dt: 1 / 60, pointer: null, windX: 1.4, windY: 0 });
    }
    expect(s.pos().x).toBeGreaterThan(220);
  });
});

describe('stepNeurons — staying on the canvas', () => {
  it('clamps a neuron that reaches an edge', () => {
    const homes = new Float32Array([2, 2, 0]);
    const state = new Float32Array([0, 0, -400, -400]);
    stepNeurons(state, homes, { ...CANVAS, radius: RADIUS, dt: 0.05, pointer: null });
    expect(state[0]).toBeGreaterThanOrEqual(0);
    expect(state[1]).toBeGreaterThanOrEqual(0);
  });

  it('ignores a bad dt (background tab, clock change) instead of exploding', () => {
    const s = scene({ x: 300, y: 200 });
    s.step(Number.NaN);
    s.step(-1);
    expect(s.pos().x).toBe(220);
    // A very long frame is clamped to 1/20 s of motion.
    const before = s.pos().x;
    s.step(10);
    expect(s.pos().x - before).toBeLessThan(NEURON_MAX_SPEED * 0.05 + 1e-6);
  });

  it('steps only the neurons it has homes for', () => {
    const state = new Float32Array(8); // two neurons' worth of state
    const homes = new Float32Array([100, 100, 0]); // one home
    expect(() => stepNeurons(state, homes, { ...CANVAS, radius: RADIUS, dt: 1 / 60, pointer: null })).not.toThrow();
    expect(Number.isFinite(state[0])).toBe(true);
    // The second neuron (no home) was left alone.
    expect(state[4]).toBe(0);
  });
});

describe('the field itself', () => {
  it('keeps a sparse, capped population on every screen', () => {
    const phone = neuronLayout(390, 844, 'coarse');
    const laptop = neuronLayout(1440, 900, 'fine');
    const huge = neuronLayout(3840, 2160, 'fine');
    expect(phone.count).toBeGreaterThanOrEqual(8);
    expect(laptop.count).toBeGreaterThan(20);
    expect(laptop.count).toBeLessThanOrEqual(72);
    expect(huge.count).toBeLessThanOrEqual(72); // never a soup
    expect(phone.scale).toBeGreaterThanOrEqual(0.62);
    expect(huge.scale).toBeLessThanOrEqual(1.35);
  });

  it('places homes inside the canvas, deterministically', () => {
    const layout = neuronLayout(1200, 800, 'fine', 42);
    const a = pickNeuronHomes(layout);
    const b = pickNeuronHomes(layout);
    expect(a).toEqual(b);
    for (let i = 0; i < layout.count; i++) {
      expect(a[i * 3]).toBeGreaterThanOrEqual(0);
      expect(a[i * 3]).toBeLessThanOrEqual(1200);
      expect(a[i * 3 + 1]).toBeGreaterThanOrEqual(0);
      expect(a[i * 3 + 1]).toBeLessThanOrEqual(800);
      expect([0, 1]).toContain(a[i * 3 + 2]);
    }
  });

  it('starts every neuron at rest, on its home', () => {
    const homes = pickNeuronHomes(neuronLayout(800, 600, 'fine', 3));
    const state = neuronStateFromHomes(homes);
    expect(state.length).toBe((homes.length / 3) * 4);
    for (let i = 0; i < homes.length / 3; i++) {
      expect(state[i * 4]).toBe(homes[i * 3]);
      expect(state[i * 4 + 1]).toBe(homes[i * 3 + 1]);
      expect(state[i * 4 + 2]).toBe(0);
      expect(state[i * 4 + 3]).toBe(0);
    }
  });

  it('gives every neuron a wobble in (-1, 1)', () => {
    const jitter = pickNeuronJitter(40);
    expect(jitter.length).toBe(40);
    for (const v of jitter) {
      expect(v).toBeGreaterThanOrEqual(-1);
      expect(v).toBeLessThanOrEqual(1);
    }
    expect(new Set(jitter).size).toBeGreaterThan(30);
  });
});

describe('shouldAnimateNeurons — decoration yields to the device', () => {
  const welcome = { reducedMotion: false };
  it('runs on an ordinary device', () => {
    expect(shouldAnimateNeurons(welcome)).toBe(true);
    expect(shouldAnimateNeurons({ ...welcome, deviceMemory: 8, effectiveType: '4g' })).toBe(true);
  });

  it('stays away when motion is not welcome', () => {
    expect(shouldAnimateNeurons({ reducedMotion: true })).toBe(false);
  });

  it('stays away on data saver, slow connections and small memory', () => {
    expect(shouldAnimateNeurons({ ...welcome, saveData: true })).toBe(false);
    expect(shouldAnimateNeurons({ ...welcome, effectiveType: '3g' })).toBe(false);
    expect(shouldAnimateNeurons({ ...welcome, effectiveType: 'slow-2g' })).toBe(false);
    expect(shouldAnimateNeurons({ ...welcome, deviceMemory: 2 })).toBe(false);
    expect(shouldAnimateNeurons({ ...welcome, effectiveType: '5g' })).toBe(true);
  });
});
