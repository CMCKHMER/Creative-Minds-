export const PORTAL_FLIGHT_MS = 1080;
export type PortalOrigin = { x: number; y: number };
type PortalMode = 'portal' | 'wormhole' | 'warp';
interface PortalStyle { mode: PortalMode; color: string; label: string }

const ice = { mode: 'portal', color: '#a9ddff', label: 'Ice portal' } as const;
const gold = { mode: 'portal', color: '#ffcf72', label: 'Knowledge gate' } as const;
const amber = { mode: 'warp', color: '#ff8b46', label: 'Warp jump' } as const;
const styles: ReadonlyMap<string, PortalStyle> = new Map([
  ['event-horizon', { mode: 'wormhole', color: '#ffd28a', label: 'Horizon approach' }],
  ['horizon-umbra', { mode: 'wormhole', color: '#96baff', label: 'First black-hole crossing' }],
  ['horizon-echo', { mode: 'wormhole', color: '#c49cff', label: 'Second black-hole crossing' }],
  ['horizon-horizon', { mode: 'wormhole', color: '#ffd28a', label: 'Final black-hole crossing' }],
  ['teacher-command-center', gold], ['teacher-tools', gold], ['live-results', gold], ['resources', gold],
  ['interactive-demo', { mode: 'wormhole', color: '#b98bff', label: 'Neural wormhole' }],
  ['toefl-junior-assessments', ice], ['toefl-ibt-mock', ice], ['toefl-itp-planner', ice],
  ['toefl-mini-test', { mode: 'wormhole', color: '#a9ddff', label: 'Assessment wormhole' }],
  ['lms-workspace', { mode: 'wormhole', color: '#ffcf72', label: 'Studio wormhole' }],
  ['games', amber], ['brain-lounge', amber],
  ['kid-grades', { mode: 'warp', color: '#69afff', label: 'Warp jump' }],
  ['gep-isec', { mode: 'warp', color: '#ff9a89', label: 'Research jump' }],
  ['library', { mode: 'portal', color: '#65f3aa', label: 'Archive portal' }],
  ['announcements', { mode: 'portal', color: '#ff9bdf', label: 'Relay portal' }],
]);
export function portalStyle(route: string): PortalStyle {
  return styles.get(route) ?? { mode: 'warp', color: '#85bbff', label: 'Warp jump' };
}

export function readPortalOrigin(value: unknown): PortalOrigin | undefined {
  if (!value || typeof value !== 'object') return;
  const { x, y } = value as { x?: unknown; y?: unknown };
  if (typeof x !== 'number' || typeof y !== 'number' || !(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return;
  return { x, y };
}

const clamp = (n: number) => Math.max(0, Math.min(n, 1));
const mix = (a: number, b: number, t: number) => a + (b-a)*t;
const smooth = (value: number) => { const t = clamp(value); return t*t*(3-2*t); };
const TAU = Math.PI*2;
const PORTALS = [12, 18, 25, 34, 44, 55, 66, 77, 89, 100, 111, 121, 131];

export function portalCamera(progress: number, origin: PortalOrigin = { x: .5, y: .5 }) {
  const p = clamp(progress);
  const steer = smooth(p/.44);
  const z = p < .32 ? 20*(p/.32)**2 : p < .86 ? mix(20, 129, (p-.32)/.54) : mix(129, 143, (p-.86)/.14);
  return { z, x: mix(origin.x, .5, steer), y: mix(origin.y, .48, steer) };
}

const dust = Array.from({ length: 110 }, (_, i) => {
  const a = i*2.39996, r = 4 + (i*23%61)/3;
  return { x: Math.cos(a)*r, y: Math.sin(a)*r, z: 8 + (i*59%149), size: 1+i%3 };
});

/** Draw the world-space tunnel and stars through a perspective camera. Rings
 * grow as the eye approaches and are clipped once it crosses their plane. */
export function paintPortal(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, style: PortalStyle, launch?: PortalOrigin) {
  const p = clamp(time);
  const camera = portalCamera(p, launch);
  const cx = width*camera.x, cy = height*camera.y, focal = Math.min(width,height)*.82;
  const tint = style.color;
  const bend = style.mode === 'wormhole' ? 5 : style.mode === 'warp' ? 1.7 : 2.7;
  const tunnelX = (z: number) => Math.sin(z*.066)*bend;
  const tunnelY = (z: number) => Math.sin(z*.051+1.2)*bend*.53;
  const lean = smooth(p/.23);
  const eyeX = mix(tunnelX(12),tunnelX(camera.z),lean), eyeY = mix(tunnelY(12),tunnelY(camera.z),lean);
  const aim = (x: number, y: number, z: number) => {
    const scale = focal / Math.max(.7, z-camera.z);
    return [cx+(x-eyeX)*scale, cy+(y-eyeY)*scale, scale] as const;
  };
  const [exitX, exitY, exitScale] = aim(tunnelX(155), tunnelY(155), 155);
  ctx.clearRect(0, 0, width, height);
  const shade = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(width,height)*.65);
  shade.addColorStop(0,'#090d20'); shade.addColorStop(.48,'#111a32'); shade.addColorStop(1,'#040611');
  ctx.fillStyle = shade; ctx.globalAlpha = smooth(p/.3); ctx.fillRect(0,0,width,height); ctx.globalAlpha = 1;

  // The far aperture resolves into a lit world as the eye clears the tunnel.
  const worldRadius = 2.85*exitScale;
  const disc = ctx.createRadialGradient(exitX-worldRadius*.34, exitY-worldRadius*.37, worldRadius*.08, exitX, exitY, worldRadius);
  disc.addColorStop(0, '#e6edff'); disc.addColorStop(.45,tint); disc.addColorStop(.93,'#1c2443'); disc.addColorStop(1,'#435980');
  ctx.globalAlpha = .25 + .64*smooth((p-.63)/.32);
  ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(exitX,exitY,worldRadius,0,TAU); ctx.fill(); ctx.globalAlpha = 1;

  ctx.lineCap = 'round';
  dust.forEach((star) => {
    const depth = star.z-camera.z;
    if (depth < 2) return;
    const [x,y,scale] = aim(star.x,star.y,star.z);
    if (x < -100 || x > width+100 || y < -100 || y > height+100) return;
    const stretch = style.mode === 'warp' ? .48 : .23;
    const tail = Math.min(stretch, (style.mode === 'warp' ? 6 : 3)/depth)*smooth((p-.12)/.38);
    ctx.globalAlpha = Math.min(.68, .16+scale*.027)*smooth(depth/9);
    ctx.strokeStyle = star.size === 2 ? '#dbe9ff' : tint;
    ctx.lineWidth = Math.min(2.5,.68+scale*.025*star.size);
    ctx.beginPath(); ctx.moveTo(mix(x,cx,tail)-.4,mix(y,cy,tail)); ctx.lineTo(x,y); ctx.stroke();
  });

  for (let i = PORTALS.length-1; i >= 0; i--) {
    const z = PORTALS[i];
    const depth = z-camera.z;
    if (depth < 2) continue;
    const [x,y,scale] = aim(tunnelX(z),tunnelY(z),z);
    const ignite = i === 0 ? mix(.18,1,smooth(p/.17)) : 1;
    const radius = (style.mode === 'warp' ? 6.3 : 5.4)*scale*ignite;
    const tilt = Math.sin(z*.06)*.21;
    const alpha = smooth(depth/9)*(i === 0 ? .96 : Math.min(.74, .18+scale*.019)*smooth(p/.19));
    const segments = style.mode === 'portal' || i === 0 ? 3 : 5;
    if (i === 0) {
      const mist = ctx.createRadialGradient(x,y,radius*.69,x,y,radius*1.21);
      mist.addColorStop(0,'transparent'); mist.addColorStop(.59,tint); mist.addColorStop(1,'transparent');
      ctx.globalAlpha = .26*alpha;
      ctx.fillStyle = mist; ctx.fillRect(x-radius*1.3,y-radius*1.3,radius*2.6,radius*2.6);
    }
    for (let j = 0; j < segments; j++) {
      const phase = TAU*j/segments + i*.37 + p*(style.mode === 'wormhole' ? 2.3 : .43);
      ctx.globalAlpha = alpha*(style.mode === 'warp' && i > 0 ? .53 : .95);
      ctx.strokeStyle = tint;
      ctx.lineWidth = Math.min(9, Math.max(1,scale*.09));
      ctx.beginPath(); ctx.ellipse(x,y,radius,radius*.84,tilt,phase,phase+TAU/segments*.86); ctx.stroke();
      if (i === 0 || style.mode === 'portal') {
        ctx.globalAlpha = alpha*.47;
        ctx.lineWidth = Math.max(.75,ctx.lineWidth*.29);
        ctx.beginPath(); ctx.ellipse(x,y,radius*1.09,radius*.92,tilt,phase+.06,phase+TAU/segments*.7); ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
}
