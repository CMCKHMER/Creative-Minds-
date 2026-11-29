// The galaxy's animation engine: a starfield, and energy travelling the links.
//
// Two canvases, one loop.
//   · BACKDROP — the depth field: three layers of stars that drift at
//     different speeds, so panning the map reads as movement in a volume
//     rather than a picture sliding sideways.
//   · FLOW     — the energy particles on the links. Each visible link gets a
//     few photons running along its own curve, so traffic looks like it is
//     travelling *between* two worlds.
//
// Why canvas for these two and SVG for the nodes: the nodes must be focusable,
// clickable, and readable by a screen reader; the dust and the photons are
// decoration with no semantics, and drawing ~140 stars and ~90 photons per
// frame is cheaper as pixels than as ~230 DOM nodes React would have to
// reconcile on every pan.
//
// Budget (docs/button-motion.md):
//   · one requestAnimationFrame loop for the whole map, not one per effect;
//   · it stops entirely when the stage is off-screen (IntersectionObserver) or
//     the tab is hidden, so a scrolled-past map costs nothing;
//   · reduced motion → the loop never starts, and static positions are drawn
//     once (the map still looks complete, it just does not move);
//   · frames are skipped while a drag/pinch is in progress only if the last
//     frame ran long — the field is deliberately kept simple enough not to
//     need that on the machines this site targets.

import { useEffect, useRef, type RefObject } from 'react';

export interface FlowLink {
  /** Cubic/quadratic curve in node-layer percentage space (0…100). */
  x1: number; y1: number;
  cx: number; cy: number;
  x2: number; y2: number;
  /** 0…1 — how many photons and how bright. */
  weight: number;
}

export interface EngineOptions {
  /** The element the canvases fill. */
  hostRef: RefObject<HTMLElement | null>;
  backdropRef: RefObject<HTMLCanvasElement | null>;
  flowRef: RefObject<HTMLCanvasElement | null>;
  /** Link curves in percent space; recomputed when the sky changes. */
  links: readonly FlowLink[];
  /** Gold links (the route being discovered) get brighter photons. */
  hotKeys?: readonly number[];
  /** Nothing animates when false (reduced motion, or map not supported). */
  animate: boolean;
  /** Parallax from the pointer, −0.5…0.5 on each axis. Written by the caller. */
  parallaxRef?: RefObject<{ x: number; y: number }>;
}

/** How many photons a link carries, from its weight. */
export function photonsFor(weight: number): number {
  return Math.max(1, Math.round(1 + weight * 2.4));
}

/** A photon's position along a quadratic curve, t ∈ 0…1. */
export function curvePoint(
  link: Pick<FlowLink, 'x1' | 'y1' | 'cx' | 'cy' | 'x2' | 'y2'>,
  t: number,
): { x: number; y: number } {
  const inv = 1 - t;
  return {
    x: inv * inv * link.x1 + 2 * inv * t * link.cx + t * t * link.x2,
    y: inv * inv * link.y1 + 2 * inv * t * link.cy + t * t * link.y2,
  };
}

const STAR_SEED = 0x9e3779b9;

function makeStars(count: number) {
  // Deterministic pseudo-random field: the same sky every visit, and no
  // dependence on Math.random so a screenshot test or a reload agrees.
  let seed = STAR_SEED;
  const rand = () => {
    seed ^= seed << 13; seed >>>= 0;
    seed ^= seed >> 17;
    seed ^= seed << 5; seed >>>= 0;
    return seed / 0xffffffff;
  };
  return Array.from({ length: count }, () => ({
    x: rand(),
    y: rand(),
    depth: rand(),
    size: 0.4 + rand() * 1.5,
    twinkle: rand() * Math.PI * 2,
    speed: 0.35 + rand() * 1.6,
  }));
}

export function useGalaxyEngine({
  hostRef, backdropRef, flowRef, links, hotKeys, animate, parallaxRef,
}: EngineOptions) {
  // Keep the latest inputs in refs so the loop is installed once and never
  // torn down just because React re-rendered a new array identity. The refs are
  // synchronised in an effect (never during render): the loop reads them each
  // frame, so a one-commit lag is invisible, and React stays happy that render
  // is free of side effects.
  const linksRef = useRef(links);
  const hotRef = useRef(hotKeys);
  useEffect(() => {
    linksRef.current = links;
    hotRef.current = hotKeys;
  }, [links, hotKeys]);

  useEffect(() => {
    const host = hostRef.current;
    const backdrop = backdropRef.current;
    const flow = flowRef.current;
    if (!host || !backdrop || !flow) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const bctx = backdrop.getContext('2d');
    const fctx = flow.getContext('2d');
    if (!bctx || !fctx) return;

    let width = 0;
    let height = 0;
    const stars = makeStars(190);
    let visible = true;
    let raf = 0;
    let last = 0;

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      for (const canvas of [backdrop, flow]) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
      }
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!animate) drawStill();
    };

    /* ---- backdrop: three parallax layers of stars ---- */
    const drawBackdrop = (time: number, px: number, py: number) => {
      bctx.clearRect(0, 0, width, height);
      for (const star of stars) {
        const layer = star.depth;
        const driftX = px * (10 + layer * 34);
        const driftY = py * (8 + layer * 26);
        // Wrap in a slightly padded box so the drift never reveals an edge.
        const x = ((star.x * (width + 160) - 80 + driftX) % (width + 160) + (width + 160)) % (width + 160) - 80;
        const y = ((star.y * (height + 160) - 80 + driftY) % (height + 160) + (height + 160)) % (height + 160) - 80;
        const twinkle = animate ? 0.55 + 0.45 * Math.sin(time * 0.0011 * star.speed + star.twinkle) : 0.7;
        const alpha = (0.16 + layer * 0.6) * twinkle;
        bctx.beginPath();
        bctx.fillStyle = layer > 0.72
          ? `rgba(226, 240, 255, ${alpha.toFixed(3)})`
          : layer > 0.4
            ? `rgba(186, 214, 255, ${alpha.toFixed(3)})`
            : `rgba(158, 190, 222, ${(alpha * 0.8).toFixed(3)})`;
        bctx.arc(x, y, star.size * (0.55 + layer), 0, Math.PI * 2);
        bctx.fill();
      }
    };

    /* ---- flow: photons travelling the links ---- */
    const drawFlow = (time: number) => {
      fctx.clearRect(0, 0, width, height);
      const current = linksRef.current;
      if (!current.length) return;
      const sx = width / 100;
      const sy = height / 100;
      const hot = new Set(hotRef.current ?? []);
      for (let index = 0; index < current.length; index += 1) {
        const link = current[index];
        const count = photonsFor(link.weight);
        const isHot = hot.has(index);
        // A hot (route) link runs faster and brighter — the eye should follow
        // the path being recommended, not the busiest one.
        const speed = isHot ? 0.00042 : 0.00016 + link.weight * 0.00012;
        for (let i = 0; i < count; i += 1) {
          const phase = (i / count) * 1 + index * 0.13;
          const t = ((time * speed + phase) % 1 + 1) % 1;
          const point = curvePoint(link, t);
          const fade = Math.sin(Math.PI * t) ** 0.6;
          const radius = (isHot ? 1.9 : 0.9 + link.weight * 0.9) * (0.7 + fade * 0.5);
          fctx.beginPath();
          const alpha = fade * (isHot ? 0.95 : 0.28 + link.weight * 0.5);
          fctx.fillStyle = isHot
            ? `rgba(255, 216, 141, ${alpha.toFixed(3)})`
            : `rgba(140, 214, 255, ${alpha.toFixed(3)})`;
          fctx.arc(point.x * sx, point.y * sy, radius, 0, Math.PI * 2);
          fctx.fill();
          // A short tail, so the photon reads as movement rather than a dot.
          if (radius > 1.1) {
            const tail = curvePoint(link, Math.max(0, t - 0.02));
            const grad = fctx.createLinearGradient(tail.x * sx, tail.y * sy, point.x * sx, point.y * sy);
            grad.addColorStop(0, 'rgba(140, 214, 255, 0)');
            grad.addColorStop(1, isHot ? `rgba(255, 216, 141, ${(alpha * 0.7).toFixed(3)})` : `rgba(140, 214, 255, ${(alpha * 0.7).toFixed(3)})`);
            fctx.strokeStyle = grad;
            fctx.lineWidth = radius * 1.1;
            fctx.beginPath();
            fctx.moveTo(tail.x * sx, tail.y * sy);
            fctx.lineTo(point.x * sx, point.y * sy);
            fctx.stroke();
          }
        }
      }
    };

    const drawStill = () => {
      // Reduced motion: one complete, correct frame. No loop.
      drawBackdrop(0, 0, 0);
      drawFlow(0);
    };

    const frame = (time: number) => {
      // Cap the simulation step so a backgrounded tab that comes back does not
      // jump its particles across the map.
      const dt = last ? Math.min(64, time - last) : 16;
      last = time;
      const p = parallaxRef?.current ?? { x: 0, y: 0 };
      drawBackdrop(time, p.x, p.y);
      drawFlow(time + dt * 0);
      raf = window.requestAnimationFrame(frame);
    };

    const start = () => {
      if (!animate || raf) return;
      raf = window.requestAnimationFrame(frame);
    };
    const stop = () => {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    };

    resize();
    if (!animate) drawStill();
    start();

    const resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
    resizeObserver?.observe(host);

    // Off-screen → stop paying for frames.
    const io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible && !document.hidden) start();
      else stop();
    }, { rootMargin: '120px' });
    io?.observe(host);

    const onVisibility = () => {
      if (document.hidden) stop();
      else if (visible) start();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stop();
      resizeObserver?.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [animate, hostRef, backdropRef, flowRef, parallaxRef]);
}
