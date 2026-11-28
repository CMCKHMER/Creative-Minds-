// HeroSceneV2 — the hero's depth stage.
//
// Feels like Apple Vision Pro without shipping a 3D engine: five depth layers
// that move at different rates against the pointer, a light rig that tracks
// the cursor across the glass, and a specular cursor light. Everything is
// transform/opacity on composited layers; the only per-frame cost is writing
// custom properties.
//
// WHY A SEPARATE COMPONENT
// The hero's DOM is pinned by tests (heroBookshelf.test.ts, titleParticles.
// test.ts, buttonMotion.test.ts). This file only *adds* a stage behind the
// existing content, so none of those contracts move.
//
// THE MOTION MODEL
//   · Depth. Each layer has `data-depth` (0.25 … 1.4). The pointer offset from
//     centre is multiplied by depth, so the near slab swings furthest and the
//     far wash barely moves. That difference *is* the 3D read — no perspective
//     maths, no per-element transforms in JS.
//   · Damping. Targets are written on pointermove; CSS eases toward them over
//     400–900ms with a custom cubic-bezier. A fast flick cannot overshoot, and
//     the scene settles instead of snapping.
//   · Light. A radial "sheen" follows the cursor inside the glass and a
//     specular highlight rides on top of everything, masked by the hero's own
//     radius so it never leaks past the board.
//
// GATES (docs/button-motion.md)
//   · hover-capable fine pointers only — a phone gets the static composition,
//     which is already the designed still;
//   · off under prefers-reduced-motion;
//   · every layer is decorative and aria-hidden;
//   · the hero's own radius clips the sheen, so no overflow.
import { useEffect, useRef, type CSSProperties } from 'react';

/** Custom properties the CSS reads. Exported so tests can assert the contract. */
export const SCENE_PROPS = {
  /** −1…1, pointer offset from the hero centre, horizontally. */
  x: '--scene-x',
  /** −1…1, pointer offset from the hero centre, vertically. */
  y: '--scene-y',
  /** 0…100, cursor position inside the hero, for the light rig. */
  lx: '--scene-lx',
  /** 0…100, cursor position inside the hero, for the light rig. */
  ly: '--scene-ly',
  /** 0/1 — lights the sheen once the pointer has entered. */
  live: '--scene-live',
  /** Drag tilt of the whole board, in degrees. */
  tiltX: '--scene-tilt-x',
  tiltY: '--scene-tilt-y',
} as const;

/** Depth of each plate. Higher = nearer = moves more. */
export const SCENE_DEPTHS = {
  wash: 0.25,
  ringFar: 0.45,
  orbMid: 0.7,
  slab: 1,
  orbNear: 1.4,
} as const;

/** True when a pointer-tracked scene is worth running at all. */
export function sceneSupported(win: Window | undefined = typeof window === 'undefined' ? undefined : window): boolean {
  if (!win || typeof win.matchMedia !== 'function') return false;
  if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  return win.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

interface HeroSceneV2Props {
  /** Max travel of the nearest layer, in px. 18 is enough to read as depth on
   *  a 1440px board without making the composition feel loose. */
  travel?: number;
  /** Max 3D tilt of the whole board, in degrees. Small on purpose: this is a
   *  board floating in a room, not a card being flipped. */
  tilt?: number;
}

export function HeroSceneV2({ travel = 18, tilt = 2.2 }: HeroSceneV2Props) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const host = root?.closest('.cmc-hero') as HTMLElement | null;
    if (!root || !host || !sceneSupported()) return;

    let frame = 0;
    let next: { x: number; y: number; lx: number; ly: number } | null = null;

    const paint = () => {
      frame = 0;
      if (!next) return;
      const { x, y, lx, ly } = next;
      next = null;
      const style = root.style;
      style.setProperty(SCENE_PROPS.x, x.toFixed(4));
      style.setProperty(SCENE_PROPS.y, y.toFixed(4));
      style.setProperty(SCENE_PROPS.lx, `${lx.toFixed(2)}%`);
      style.setProperty(SCENE_PROPS.ly, `${ly.toFixed(2)}%`);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const bounds = host.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const fx = (event.clientX - bounds.left) / bounds.width;
      const fy = (event.clientY - bounds.top) / bounds.height;
      next = {
        x: Math.max(-1, Math.min(1, (fx - 0.5) * 2)),
        y: Math.max(-1, Math.min(1, (fy - 0.5) * 2)),
        lx: Math.max(0, Math.min(1, fx)) * 100,
        ly: Math.max(0, Math.min(1, fy)) * 100,
      };
      root.style.setProperty(SCENE_PROPS.live, '1');
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const onLeave = () => {
      root.style.setProperty(SCENE_PROPS.live, '0');
      // Ease back to rest rather than freezing mid-swing.
      root.style.setProperty(SCENE_PROPS.x, '0');
      root.style.setProperty(SCENE_PROPS.y, '0');
    };

    /* ── The reward moment ────────────────────────────────────────────────
       Press-and-hold the board and drag: the whole hero tips in 3D toward the
       drag, and the plates push further apart. It is the one thing on this
       page you cannot get by reading it, so it is what makes the hero feel
       like an object rather than a picture. Released, it settles back.
       Pointer capture keeps the drag alive if the cursor leaves the board;
       Escape or pointercancel restores immediately, so it can never stick. */
    let dragging = false;

    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      const target = event.target as HTMLElement | null;
      // never steal a click from a control
      if (target?.closest('a, button, input, textarea, select, [role="button"]')) return;
      dragging = true;
      host.setAttribute('data-scene-drag', '');
      host.setPointerCapture?.(event.pointerId);
    };

    const onDragMove = (event: PointerEvent) => {
      if (!dragging) return;
      const bounds = host.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const nx = Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / bounds.width - 0.5) * 2));
      const ny = Math.max(-1, Math.min(1, ((event.clientY - bounds.top) / bounds.height - 0.5) * 2));
      root.style.setProperty(SCENE_PROPS.tiltX, `${(ny * tilt).toFixed(2)}deg`);
      root.style.setProperty(SCENE_PROPS.tiltY, `${(nx * -tilt).toFixed(2)}deg`);
    };

    const settle = () => {
      if (!dragging) return;
      dragging = false;
      host.removeAttribute('data-scene-drag');
      root.style.setProperty(SCENE_PROPS.tiltX, '0deg');
      root.style.setProperty(SCENE_PROPS.tiltY, '0deg');
    };

    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') settle(); };

    host.addEventListener('pointermove', onDragMove, { passive: true });
    host.addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('pointerleave', onLeave, { passive: true });
    host.addEventListener('pointerdown', onDown);
    host.addEventListener('pointerup', settle);
    host.addEventListener('pointercancel', settle);
    window.addEventListener('keydown', onKey);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      host.removeEventListener('pointermove', onDragMove);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('pointerup', settle);
      host.removeEventListener('pointercancel', settle);
      window.removeEventListener('keydown', onKey);
      settle();
    };
  }, []);

  // Depth is published as a multiplier the CSS reads, so the layer markup stays
  // declarative and one place owns the numbers.
  const layerStyle = (depth: number): CSSProperties => ({
    '--depth': depth,
    '--travel': `${travel}px`,
  } as CSSProperties);

  return (
    <div ref={rootRef} className="cmc-scene" aria-hidden="true">
      {/* 1 · far wash — a slow aurora that barely reacts */}
      <div className="cmc-scene-layer cmc-scene-wash" style={layerStyle(SCENE_DEPTHS.wash)}>
        <span className="cmc-scene-blob cmc-scene-blob--a" />
        <span className="cmc-scene-blob cmc-scene-blob--b" />
        <span className="cmc-scene-blob cmc-scene-blob--c" />
      </div>

      {/* 2 · a thin glass ring, tipped in 3D */}
      <div className="cmc-scene-layer cmc-scene-ringfar" style={layerStyle(SCENE_DEPTHS.ringFar)}>
        <span className="cmc-scene-ring" />
      </div>

      {/* 3 · mid orb with a caustic core */}
      <div className="cmc-scene-layer cmc-scene-orbmid" style={layerStyle(SCENE_DEPTHS.orbMid)}>
        <span className="cmc-scene-orb">
          <span className="cmc-scene-orb-core" />
          <span className="cmc-scene-orb-sheen" />
        </span>
      </div>

      {/* 4 · the near glass slab — a rounded pane that catches the light */}
      <div className="cmc-scene-layer cmc-scene-slab" style={layerStyle(SCENE_DEPTHS.slab)}>
        <span className="cmc-scene-pane">
          <span className="cmc-scene-pane-edge" />
          <span className="cmc-scene-pane-glow" />
        </span>
      </div>

      {/* 5 · the nearest orb, largest travel */}
      <div className="cmc-scene-layer cmc-scene-orbnear" style={layerStyle(SCENE_DEPTHS.orbNear)}>
        <span className="cmc-scene-orb cmc-scene-orb--near">
          <span className="cmc-scene-orb-sheen" />
        </span>
      </div>

      {/* the light rig: sheen + specular, driven by --scene-lx/ly */}
      <div className="cmc-scene-light" />
      <div className="cmc-scene-spec" />
    </div>
  );
}
