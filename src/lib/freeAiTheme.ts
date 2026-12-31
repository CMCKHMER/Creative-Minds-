// Free.ai widget theming — restyles the third-party embed (bubble +
// panel) into the Creative Minds look. The widget ships green defaults
// from its own <style id="freeai-embed-styles"> (#15803D bubble, green
// header/panel) — plain stylesheet rules, no inline styles, so this
// module overrides them with later, higher-specificity rules
// (`body .freeai-embed-*`) that win regardless of stylesheet order.
//
// Samantha AI G2 Phase 1 (visual identity only, 2026-12-31): the
// panel wears the cosmic CMC Nexus look — deep navy #0B1020, surface
// #151B32, purple #7C3AED → indigo header, electric cyan #22D3EE
// highlights, soft violet borders, gentle glow — in BOTH site themes
// (the galaxy is dark either way). Provider, API routing and the
// Ask AI launcher are unchanged; the launcher keeps its v206/v207
// styling below.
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

/** Futuristic orb avatar beside Samantha's name (CSS/SVG placeholder
 *  until an approved avatar asset exists — no invented portrait). */
export const SAMANTHA_AVATAR_SVG =
  '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true" focusable="false">'
  + '<circle cx="12" cy="12" r="8.2" stroke="currentColor" stroke-width="1.5" opacity="0.85"/>'
  + '<circle cx="12" cy="12" r="2.7" fill="currentColor"/>'
  + '<path d="M12 3.4 12.9 6.4 15.9 7.3 12.9 8.2 12 11.2 11.1 8.2 8.1 7.3 11.1 6.4Z" fill="currentColor" opacity="0.9"/>'
  + '<circle cx="18.6" cy="15.4" r="1.3" fill="currentColor"/>'
  + '</svg>';

/**
 * Welcome-state suggested prompts. Button 1 is spec-exact; 2–3 follow
 * the site's sections (the Phase 1 spec text arrived truncated after
 * button 1) — swap labels here when confirmed. Clicking a button sends
 * `prompt` through the widget's own form (no new chatbot/API path).
 */
export const SAMANTHA_SUGGESTED_PROMPTS: ReadonlyArray<{ label: string; prompt: string }> = [
  { label: 'Explore Science', prompt: 'Explore Science' },
  { label: 'Explore Khmer History', prompt: 'Explore Khmer History' },
  { label: 'Practice TOEFL English', prompt: 'I want to practice English for TOEFL' },
];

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
  // Samantha cosmic panel (Phase 1): deep navy glass, purple→indigo
  // header, cyan highlights, soft violet borders. Always dark — the
  // CMC Nexus galaxy is dark in both site themes. The footer's
  // "Powered by Free.ai" attribution is intentionally preserved.
  'body .freeai-embed-panel{width:380px;bottom:calc(112px + env(safe-area-inset-bottom,0px));max-height:calc(100dvh - 132px - env(safe-area-inset-bottom,0px));border-radius:22px;background:linear-gradient(165deg,rgba(21,27,50,.94) 0%,rgba(11,16,32,.97) 100%);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(139,92,246,.5);box-shadow:0 0 0 1px rgba(34,211,238,.10),0 28px 64px -20px rgba(2,6,23,.75),0 18px 50px -18px rgba(124,58,237,.45);color:#F8FAFC}',
  'body .freeai-embed-header{background:linear-gradient(120deg,#7C3AED 0%,#6D28D9 42%,#4F46E5 100%);border-bottom:1px solid rgba(34,211,238,.35);padding:14px 16px}',
  'body .freeai-embed-header>div{display:flex;align-items:center;gap:11px;min-width:0}',
  'body .freeai-embed-panel .cmc-samantha-text{display:flex;flex-direction:column;min-width:0}',
  'body .freeai-embed-panel .cmc-samantha-avatar{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;flex:0 0 auto;border-radius:50%;color:#E0F2FE;background:radial-gradient(circle at 32% 28%,#22D3EE 0%,#7C3AED 58%,#312E81 100%);border:1px solid rgba(255,255,255,.4);box-shadow:0 0 0 2px rgba(124,58,237,.35),0 6px 18px -6px rgba(34,211,238,.65)}',
  'body .freeai-embed-title{font-size:15px;font-weight:700;letter-spacing:.01em;color:#F8FAFC}',
  'body .freeai-embed-sub{font-size:12px;color:#CBD5E1;opacity:.92;margin:2px 0 0 0}',
  'body .freeai-embed-msgs{background:rgba(11,16,32,.45);padding:14px}',
  'body .freeai-msg-ai .freeai-msg-bubble{background:#151B32;color:#F8FAFC;border:1px solid rgba(167,139,250,.30);border-radius:14px;border-bottom-left-radius:4px}',
  'body .freeai-msg-user .freeai-msg-bubble{background:linear-gradient(135deg,#7C3AED,#0891B2 130%);color:#fff;border-radius:14px;border-bottom-right-radius:4px}',
  'body .freeai-embed-form{background:rgba(21,27,50,.85);border-top:1px solid rgba(167,139,250,.25);padding:10px}',
  'body .freeai-embed-input{background:#151B32;border:1px solid rgba(167,139,250,.38);border-radius:12px;color:#F8FAFC}',
  'body .freeai-embed-input::placeholder{color:#8EA0BE}',
  'body .freeai-embed-input:focus{border-color:#22D3EE;box-shadow:0 0 0 2px rgba(34,211,238,.28)}',
  'body .freeai-embed-send{background:linear-gradient(135deg,#7C3AED,#0891B2 130%);border-radius:12px;padding:0 18px}',
  'body .freeai-embed-send:hover{filter:brightness(1.1)}',
  'body .freeai-embed-foot{background:#0B1020;color:#94A3B8;border-top:1px solid rgba(167,139,250,.18)}',
  'body .freeai-embed-foot a{color:#22D3EE}',
  // Samantha welcome state (shown only until the first message).
  'body .freeai-embed-panel .cmc-samantha-welcome{display:flex;flex-direction:column;gap:10px;padding:16px 4px 8px}',
  'body .freeai-embed-panel .cmc-samantha-welcome-title{font-size:17px;font-weight:700;letter-spacing:.01em;color:#F8FAFC}',
  'body .freeai-embed-panel .cmc-samantha-welcome-desc{font-size:13px;line-height:1.55;color:#CBD5E1}',
  'body .freeai-embed-panel .cmc-samantha-prompts{display:flex;flex-direction:column;align-items:flex-start;gap:8px;margin-top:4px}',
  'body .freeai-embed-panel .cmc-samantha-prompt{background:rgba(124,58,237,.14);border:1px solid rgba(167,139,250,.45);color:#EDE9FE;border-radius:999px;padding:9px 15px;font-size:13px;font-weight:600;font-family:inherit;cursor:pointer;transition:background .18s ease,border-color .18s ease,transform .18s ease}',
  'body .freeai-embed-panel .cmc-samantha-prompt:hover{background:rgba(34,211,238,.16);border-color:rgba(34,211,238,.6);transform:translateY(-1px)}',
  'body .freeai-embed-panel .cmc-samantha-prompt:focus-visible{outline:2px solid #22D3EE;outline-offset:2px}',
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
 * + "Ask AI" label (launcher unchanged in Phase 1), panel
 * "@creativemindskh" → Samantha AI identity (title, subtitle, circular
 * avatar, welcome state with suggested prompts). Runs on every
 * mutation batch but each node is branded once (dataset guard), and
 * the guard is set before touching children so our own edits can't
 * loop the observer. The welcome block additionally syncs on every
 * batch (hidden once the conversation has any message) — a display
 * toggle only, which the childList-only observer does not re-fire on.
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
    syncSamanthaWelcome(el);
    if (el.dataset.cmcBranded === 'true') return;
    el.dataset.cmcBranded = 'true';
    const title = el.querySelector('.freeai-embed-title');
    if (title) title.textContent = 'Samantha AI';
    const sub = el.querySelector('.freeai-embed-sub');
    if (sub) {
      sub.textContent = unlimited
        ? 'Creative Minds Learning Companion'
        : `Creative Minds Learning Companion · ${FREEAI_DAILY_LIMIT} questions/day`;
    }
    ensureSamanthaHeader(el);
    ensureSamanthaWelcome(el);
  });
}

/** Header layout: circular avatar + stacked title/subtitle beside it. */
function ensureSamanthaHeader(panel: HTMLElement): void {
  const header = panel.querySelector('.freeai-embed-header');
  let titleWrap = header?.firstElementChild;
  // Defensive: if a future widget drops the wrapper div, the header
  // itself becomes the flex row (avatar, text stack, close button).
  if (titleWrap?.classList.contains('freeai-embed-title')) titleWrap = header ?? undefined;
  if (!header || !titleWrap || titleWrap.querySelector('.cmc-samantha-avatar')) return;
  const textWrap = document.createElement('div');
  textWrap.className = 'cmc-samantha-text';
  while (titleWrap.firstChild) textWrap.appendChild(titleWrap.firstChild);
  const avatar = document.createElement('span');
  avatar.className = 'cmc-samantha-avatar';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.innerHTML = SAMANTHA_AVATAR_SVG;
  titleWrap.append(avatar, textWrap);
}

/** Welcome intro + suggested prompts, injected once per fresh panel. */
function ensureSamanthaWelcome(panel: HTMLElement): void {
  const msgs = panel.querySelector('.freeai-embed-msgs');
  if (!msgs || msgs.querySelector('.cmc-samantha-welcome')) return;
  const welcome = document.createElement('div');
  welcome.className = 'cmc-samantha-welcome';
  const title = document.createElement('div');
  title.className = 'cmc-samantha-welcome-title';
  title.textContent = "Hello! I'm Samantha.";
  const desc = document.createElement('div');
  desc.className = 'cmc-samantha-welcome-desc';
  desc.textContent =
    'Your Creative Minds AI learning companion. What would you like to explore today?';
  const prompts = document.createElement('div');
  prompts.className = 'cmc-samantha-prompts';
  for (const { label, prompt } of SAMANTHA_SUGGESTED_PROMPTS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'cmc-samantha-prompt';
    button.textContent = label;
    button.addEventListener('click', () => sendSamanthaPrompt(panel, prompt));
    prompts.appendChild(button);
  }
  welcome.append(title, desc, prompts);
  msgs.appendChild(welcome);
}

/** Hide the welcome block once the conversation has any message. */
function syncSamanthaWelcome(panel: HTMLElement): void {
  const welcome = panel.querySelector('.cmc-samantha-welcome') as HTMLElement | null;
  if (!welcome) return;
  welcome.style.display = panel.querySelector('.freeai-msg') ? 'none' : '';
}

/** Send a suggested prompt through the widget's own form (same path
 *  as typing + Send: gate counting and the server proxy still apply). */
function sendSamanthaPrompt(panel: HTMLElement, text: string): void {
  const form = panel.querySelector<HTMLFormElement>('.freeai-embed-form');
  const input = panel.querySelector<HTMLInputElement>('.freeai-embed-input');
  if (!form || !input) return;
  input.value = text;
  if (typeof form.requestSubmit === 'function') {
    form.requestSubmit();
  } else {
    form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  }
}
