// Pointer-tracked spotlight for cards and panels.
//
// One delegated listener per group, not one per card: a directory of 27 cards
// would otherwise register 27 independent mousemove handlers. The group finds
// the card under the pointer, writes that card's cursor position into two
// custom properties, and clears whichever card the pointer left.
//
// CSS reads the properties (see `.cmc-glow` in motion.css) to move a soft
// radial highlight and to raise the card's own edge highlight. Because the
// paint is a gradient the browser composites, nothing here reflows — the cost
// is two `style.setProperty` calls per pointer move, clamped to one per frame.
//
// Follows docs/button-motion.md:
//   · hover-capable, fine pointers only — a phone gets the touch press instead;
//   · off under prefers-reduced-motion;
//   · never writes NaN (zero-size cards are skipped).
import { useEffect, useRef } from 'react';

/** Custom properties the CSS layer reads. Coordinates are percentages. */
export const GLOW_X = '--glow-x';
export const GLOW_Y = '--glow-y';

/** True when a point-tracked highlight is worth wiring up at all. */
export function glowSupported(win: Window | undefined = typeof window === 'undefined' ? undefined : window): boolean {
  if (!win || typeof win.matchMedia !== 'function') return false;
  if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  return win.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

/**
 * Attach to the group that contains the cards:
 *
 *   const gridRef = usePointerGlow<HTMLDivElement>('.cmc-glow');
 *   <div ref={gridRef} className="grid">
 *     <a className="cmc-glow">…</a>
 *     <a className="cmc-glow">…</a>
 *   </div>
 *
 * The selector is matched with `closest`, so nested content inside a card
 * still resolves to its card.
 */
export function usePointerGlow<T extends HTMLElement = HTMLElement>(cardSelector: string) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const group = ref.current;
    if (!group || !glowSupported()) return;

    let frame = 0;
    let pending: { card: HTMLElement; x: number; y: number } | null = null;
    let lit: HTMLElement | null = null;

    const paint = () => {
      frame = 0;
      if (!pending) return;
      const { card, x, y } = pending;
      pending = null;
      card.style.setProperty(GLOW_X, `${x.toFixed(2)}%`);
      card.style.setProperty(GLOW_Y, `${y.toFixed(2)}%`);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const target = event.target as Element | null;
      const card = target?.closest?.(cardSelector) as HTMLElement | null;
      if (!card || !group.contains(card)) return;
      const bounds = card.getBoundingClientRect();
      // Zero-size (hidden, not yet laid out) — skip rather than divide by zero.
      if (!bounds.width || !bounds.height) return;
      if (lit && lit !== card) lit.removeAttribute('data-glow-on');
      if (lit !== card) {
        lit = card;
        card.setAttribute('data-glow-on', '');
      }
      pending = {
        card,
        x: ((event.clientX - bounds.left) / bounds.width) * 100,
        y: ((event.clientY - bounds.top) / bounds.height) * 100,
      };
      // Coalesce to one write per animation frame.
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const onLeave = (event: PointerEvent) => {
      const related = event.relatedTarget as Element | null;
      if (related && group.contains(related)) return;
      if (lit) {
        lit.removeAttribute('data-glow-on');
        lit.style.removeProperty(GLOW_X);
        lit.style.removeProperty(GLOW_Y);
        lit = null;
      }
    };

    group.addEventListener('pointermove', onMove, { passive: true });
    group.addEventListener('pointerleave', onLeave, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      group.removeEventListener('pointermove', onMove);
      group.removeEventListener('pointerleave', onLeave);
    };
  }, [cardSelector]);

  return ref;
}
