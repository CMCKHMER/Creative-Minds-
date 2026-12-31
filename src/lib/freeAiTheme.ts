// Free.ai widget theming — restyles the third-party embed (bubble +
// panel) into the Creative Minds look. The widget ships green defaults
// from its own <style id="freeai-embed-styles"> (#15803D bubble, green
// header/panel) — plain stylesheet rules, no inline styles, so this
// module overrides them with later, higher-specificity rules
// (`body .freeai-embed-*`) that win regardless of stylesheet order.
//
// Palette is the site's own: violet (#7c3aed→#6d28d9, the v170 purple
// accent also used on the home dock gradient) into cyan (#0891b2) on
// the site navy (#0f172a). The panel follows the site theme toggle:
// dark navy by default, clean white under `html.light`.
//
// The bubble's 💬 emoji text is swapped for a branded sparkles icon +
// "Ask AI" pill label (see brandFreeAiWidget). The widget's click
// handler lives on the button element itself and shows/hides it via
// style.display, so replacing its children is safe and these rules
// must never force `display` with !important. The launcher is lifted
// (bottom 112px + safe-area) clear of the bottom ticker and the
// sub-page dock (bottom 64px), with the panel foot aligned to the same
// line; a gleam band sweeps the pill periodically over a slowly
// panning violet→cyan gradient (owner ask, 2026-12-31).

import { FREEAI_DAILY_LIMIT } from './freeAiChat';

export const FREEAI_THEME_STYLE_ID = 'cmc-freeai-theme';

/** Sparkles mark shown inside the launcher bubble (replaces the 💬 emoji). */
export const FREEAI_BUBBLE_ICON_SVG =
  '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true" focusable="false">'
  + '<path d="M12 2 14.4 9.6 22 12 14.4 14.4 12 22 9.6 14.4 2 12 9.6 9.6Z"/>'
  + '<path d="M18 14.2 18.9 17.1 21.8 18 18.9 18.9 18 21.8 17.1 18.9 14.2 18 17.1 17.1Z"/>'
  + '</svg>';

export const FREEAI_THEME_CSS = [
  "body .freeai-embed{font-family:'CMC Inter','Inter','Plus Jakarta Sans',system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}",
  // Launcher: green 60px circle → lifted violet→cyan "Ask AI" pill with
  // a slowly panning gradient (background-size 220% + keyframes) and a
  // periodic gleam sweep (::after band, clipped by overflow:hidden).
  'body .freeai-embed-bubble{width:auto;min-width:60px;height:56px;padding:0 22px 0 18px;bottom:calc(112px + env(safe-area-inset-bottom,0px));overflow:hidden;isolation:isolate;border-radius:999px;background:linear-gradient(135deg,#7c3aed 0%,#6d28d9 38%,#4f46e5 68%,#0891b2 115%);background-size:220% 220%;animation:cmc-freeai-gradient 7s ease-in-out infinite alternate;color:#fff;border:1px solid rgba(255,255,255,.35);gap:8px;font-size:15px;font-weight:700;letter-spacing:.01em;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 4px 0 #4c1d95,0 16px 36px -12px rgba(124,58,237,.7);transition:transform .18s cubic-bezier(.34,1.56,.64,1),filter .18s ease,box-shadow .18s ease}',
  '@keyframes cmc-freeai-gradient{from{background-position:0% 40%}to{background-position:90% 60%}}',
  'body .freeai-embed-bubble:hover{transform:translateY(-2px) scale(1.04);filter:brightness(1.08);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 6px 0 #4c1d95,0 22px 44px -14px rgba(124,58,237,.75)}',
  'body .freeai-embed-bubble:active{transform:translateY(1px) scale(.98)}',
  'body .freeai-embed-bubble .cmc-freeai-icon{display:inline-flex;flex:0 0 auto;position:relative;z-index:1}',
  'body .freeai-embed-bubble .cmc-freeai-label{white-space:nowrap;position:relative;z-index:1}',
  // Running gleam: a skewed light band sweeps across the pill, then
  // rests off-edge until the next pass. Behind the icon/label (z-index).
  'body .freeai-embed-bubble::after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(115deg,transparent 32%,rgba(255,255,255,.55) 48%,rgba(255,255,255,.16) 54%,transparent 68%);transform:translateX(-130%) skewX(-8deg);animation:cmc-freeai-gleam 3.4s ease-in-out infinite;pointer-events:none}',
  '@keyframes cmc-freeai-gleam{0%{transform:translateX(-130%) skewX(-8deg)}45%{transform:translateX(130%) skewX(-8deg)}100%{transform:translateX(130%) skewX(-8deg)}}',
  '@media (prefers-reduced-motion:reduce){body .freeai-embed-bubble{transition:none;animation:none}body .freeai-embed-bubble:hover{transform:none}body .freeai-embed-bubble::after{animation:none}}',
  // Panel shell (dark navy — the site's default theme).
  'body .freeai-embed-panel{width:380px;bottom:calc(112px + env(safe-area-inset-bottom,0px));max-height:calc(100dvh - 132px - env(safe-area-inset-bottom,0px));border-radius:20px;background:#0f172a;border:1px solid rgba(167,139,250,.45);box-shadow:0 28px 64px -20px rgba(2,6,23,.75),0 0 0 1px rgba(103,232,249,.10);color:#e2e8f0}',
  'body .freeai-embed-header{background:linear-gradient(135deg,#4c1d95 0%,#6d28d9 48%,#0e7490 115%);padding:16px 18px}',
  'body .freeai-embed-title{font-size:15px;font-weight:700;letter-spacing:.01em}',
  'body .freeai-embed-sub{font-size:12px;opacity:.88}',
  'body .freeai-embed-msgs{background:#0b1220;padding:14px}',
  'body .freeai-msg-ai .freeai-msg-bubble{background:#1e293b;color:#e2e8f0;border:1px solid rgba(148,163,184,.30);border-radius:14px;border-bottom-left-radius:4px}',
  'body .freeai-msg-user .freeai-msg-bubble{background:linear-gradient(135deg,#7c3aed,#0891b2 130%);color:#fff;border-radius:14px;border-bottom-right-radius:4px}',
  'body .freeai-embed-form{background:#0f172a;border-top:1px solid rgba(148,163,184,.22);padding:10px}',
  'body .freeai-embed-input{background:#1e293b;border:1px solid rgba(148,163,184,.38);border-radius:12px;color:#e2e8f0}',
  'body .freeai-embed-input::placeholder{color:#7d8aa5}',
  'body .freeai-embed-input:focus{border-color:#22d3ee;box-shadow:0 0 0 2px rgba(34,211,238,.28)}',
  'body .freeai-embed-send{background:linear-gradient(135deg,#7c3aed,#0891b2 130%);border-radius:12px;padding:0 18px}',
  'body .freeai-embed-send:hover{filter:brightness(1.1)}',
  'body .freeai-embed-foot{background:#0f172a;color:#94a3b8;border-top:1px solid rgba(148,163,184,.18)}',
  'body .freeai-embed-foot a{color:#67e8f9}',
  // Light theme (html.light) — clean white panel, same violet accents.
  'html.light body .freeai-embed-panel{background:#fff;border:1px solid rgba(124,58,237,.28);box-shadow:0 24px 56px -20px rgba(76,29,149,.35);color:#0f172a}',
  'html.light body .freeai-embed-msgs{background:#f4f6fb}',
  'html.light body .freeai-msg-ai .freeai-msg-bubble{background:#fff;color:#0f172a;border:1px solid #e2e8f0}',
  'html.light body .freeai-embed-form{background:#fff;border-top:1px solid #e5e7eb}',
  'html.light body .freeai-embed-input{background:#fff;color:#0f172a;border:1px solid #d1d5db}',
  'html.light body .freeai-embed-input::placeholder{color:#94a3b8}',
  'html.light body .freeai-embed-foot{background:#fff;color:#64748b;border-top:1px solid #f1f5f9}',
  'html.light body .freeai-embed-foot a{color:#6d28d9}',
  '',
].join('\n');

/** Inject the theme stylesheet (idempotent). Safe to call before the widget loads. */
export function ensureFreeAiTheme(): void {
  if (document.getElementById(FREEAI_THEME_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = FREEAI_THEME_STYLE_ID;
  style.textContent = FREEAI_THEME_CSS;
  (document.head || document.documentElement).appendChild(style);
}

export function removeFreeAiTheme(): void {
  document.getElementById(FREEAI_THEME_STYLE_ID)?.remove();
}

/**
 * Brand the widget DOM the embed creates: bubble emoji → sparkles icon
 * + "Ask AI" label, panel "@creativemindskh" title → "✦ Creative Minds
 * AI". Runs on every mutation batch but each node is branded once
 * (dataset guard), and the guard is set before touching children so
 * our own edits can't loop the observer.
 */
export function brandFreeAiWidget(unlimited: boolean): void {
  document.querySelectorAll('.freeai-embed-bubble').forEach((bubble) => {
    const el = bubble as HTMLElement;
    if (el.dataset.cmcBranded === 'true') return;
    el.dataset.cmcBranded = 'true';
    el.innerHTML = `<span class="cmc-freeai-icon">${FREEAI_BUBBLE_ICON_SVG}</span><span class="cmc-freeai-label">Ask AI</span>`;
    el.setAttribute('aria-label', 'Ask AI — open chat');
  });
  document.querySelectorAll('.freeai-embed-panel').forEach((panel) => {
    const el = panel as HTMLElement;
    if (el.dataset.cmcBranded === 'true') return;
    el.dataset.cmcBranded = 'true';
    const title = el.querySelector('.freeai-embed-title');
    if (title) title.textContent = '✦ Creative Minds AI';
    const sub = el.querySelector('.freeai-embed-sub');
    if (sub) {
      sub.textContent = unlimited
        ? 'Your private AI — ask anything'
        : `AI assistant · ${FREEAI_DAILY_LIMIT} questions/day`;
    }
  });
}
