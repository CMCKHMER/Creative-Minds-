import { useEffect, useRef, useState } from 'react';
import { shouldAnimateNeurons } from '../lib/neuronField';

/**
 * Neurons that slowly follow the pointer when it comes near.
 *
 * Owner request (Nov 2026): "add neurons that slowly follow mouse when mouse
 * is near". A fixed canvas sits under the page content and over the page's
 * backdrop (see .cmc-neurons in src/gold.css); src/lib/neurons.ts draws it.
 *
 * The field is fetched and mounted only when the device welcomes it — this
 * is decoration, so with reduced motion, data saver, a slow connection or a
 * very small device it is simply absent. On fine-pointer devices the canvas
 * takes the pointer; on touch screens it is a calm static constellation that
 * never swallows taps.
 */
export function NeuronField() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // A read of the platform's own hints — no state to settle, so it is done
  // once on the first render. With reduced motion, data saver, a slow link
  // or little memory the canvas is simply not rendered.
  const welcome = useState(welcomeNeurons)[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    // Idle-deferred: the first paint never waits on decoration.
    const idle = typeof window.requestIdleCallback === 'function'
      ? window.requestIdleCallback(start, { timeout: 1800 })
      : window.setTimeout(start, 600);
    function start() {
      import('../lib/neurons')
        .then(({ mountNeurons }) => {
          if (!cancelled) dispose = mountNeurons({ canvas: canvas! });
        })
        .catch(() => { /* offline or blocked: the page simply has no neurons */ });
    }
    return () => {
      cancelled = true;
      if (typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      dispose?.();
    };
  }, []);

  if (!welcome) return null;
  return <canvas ref={canvasRef} className="cmc-neurons" aria-hidden="true" data-neurons />;
}

/** Whether this device welcomes the field (read once, at mount). */
function welcomeNeurons(): boolean {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  try {
    return shouldAnimateNeurons({
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      saveData: nav.connection?.saveData === true,
      deviceMemory: nav.deviceMemory,
      effectiveType: nav.connection?.effectiveType,
    });
  } catch {
    return false;
  }
}
