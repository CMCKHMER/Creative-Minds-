import { useEffect, useRef, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { paintPortal, portalStyle, PORTAL_FLIGHT_MS } from '../lib/portalFlight';
import type { GalaxyFlight } from '../hooks/useGalaxyTransit';
import './galaxy-transit.css';

export function GalaxyTransit({ flight }: { flight: GalaxyFlight | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!flight || !canvas || !ctx) return;
    const style = portalStyle(flight.route);
    let raf = 0;
    const draw = (now: number) => {
      const width = window.innerWidth, height = window.innerHeight;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(width*scale)), h = Math.max(1, Math.round(height*scale));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ctx.setTransform(scale,0,0,scale,0,0);
      const progress = (now-flight.started)/PORTAL_FLIGHT_MS;
      paintPortal(ctx,width,height,progress,style,flight.origin);
      if (progress < 1) raf = requestAnimationFrame(draw);
    };
    draw(performance.now());
    return () => cancelAnimationFrame(raf);
  }, [flight]);
  const style = flight && portalStyle(flight.route);
  return createPortal(
    <div role="status" className={flight ? 'cmc-hyperspace' : 'sr-only'}
      style={flight && style ? { '--portal-duration': `${PORTAL_FLIGHT_MS}ms`, '--portal-hue': style.color } as CSSProperties : undefined}>
      {flight && style && <>
        <canvas ref={canvasRef} aria-hidden="true" className="cmc-hyperspace__scene" />
        <span className="cmc-hyperspace__label">{style.label} <strong>{flight.title}</strong></span>
      </>}
    </div>,
    document.body,
  );
}
