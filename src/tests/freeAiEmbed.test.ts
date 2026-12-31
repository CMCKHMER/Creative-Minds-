import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The site's chat AI is the Free.ai widget (@creativemindskh), but it is
// NOT loaded statically: FreeAiChatGate injects embed.js only for
// signed-in Pro accounts (5 questions/day/account). index.html must
// stay free of both the script and the #freeai-chat container (the
// container would force embed.js into inline mode, buried at the page
// foot; see FreeAiChatGate). The old Nova assistant must not return.
const root = resolve(process.cwd());
const indexHtml = readFileSync(resolve(root, 'index.html'), 'utf8');
const appTsx = readFileSync(resolve(root, 'src/App.tsx'), 'utf8');
const gateTsx = readFileSync(resolve(root, 'src/components/FreeAiChatGate.tsx'), 'utf8');
const themeTs = readFileSync(resolve(root, 'src/lib/freeAiTheme.ts'), 'utf8');
const xhrProxyTs = readFileSync(resolve(root, 'src/lib/freeAiXhrProxy.ts'), 'utf8');
const functionsIndexJs = readFileSync(resolve(root, 'functions/index.js'), 'utf8');
const proxyLogicCjs = readFileSync(resolve(root, 'functions/lib/freeAiChatProxy.cjs'), 'utf8');

describe('Free.ai chat gate replaces the Nova assistant', () => {
  it('keeps index.html free of the widget script and container', () => {
    expect(indexHtml).not.toContain('free.ai/embed.js');
    expect(indexHtml).not.toContain('id="freeai-chat"');
  });

  it('mounts the auth-gated FreeAiChatGate and not the old Nova panel', () => {
    expect(appTsx).toContain('FreeAiChatGate');
    expect(appTsx).not.toContain('PageAssistant');
    expect(existsSync(resolve(root, 'src/components/FreeAiChatGate.tsx'))).toBe(true);
    expect(existsSync(resolve(root, 'src/components/PageAssistant.tsx'))).toBe(false);
    expect(existsSync(resolve(root, 'src/lib/pageAssistant.ts'))).toBe(false);
  });

  it('opens the chat to every signed-in account (owner decision 2026-12-31)', () => {
    // Entitlement at both mounts: Pro/owner resolver OR simply signed
    // in, capped at 5/day by the gate; owner tier stays unlimited.
    expect(appTsx).toContain('freeAiEntitlement.allowed || Boolean(firebaseAuth.session?.localId)');
    // Main shell + Simple Mode shell both mount the gate.
    expect(appTsx.match(/<FreeAiChatGate/g)).toHaveLength(2);
    expect(themeTs).toContain('questions/day');
  });

  it('gives the owner tier a private unlimited version', () => {
    // App resolves the tier once: 'owner' → unlimited private chat,
    // 'pro' → the same widget capped by the gate's daily counter.
    expect(appTsx).toContain("freeAiEntitlement.tier === 'owner'");
    expect(gateTsx).toContain('unlimited');
    expect(gateTsx).toContain('freeAiLimitReached');
  });

  it('enforces the daily cap server-side via the Cloud Function proxy', () => {
    // Client: widget XHRs are rewritten to the proxy with the user's
    // Firebase token; both App mounts pass the fresh-token getter.
    expect(xhrProxyTs).toContain('cloudfunctions.net/freeAiChat');
    expect(xhrProxyTs).toContain('x-cmc-daily-limit');
    expect(gateTsx).toContain('installFreeAiXhrProxy');
    expect(appTsx).toContain('getFreeAiIdToken');
    expect(appTsx).toContain('ensureFreshSession');
    // Server: verified-token, Firestore-counted, forwards to free.ai.
    expect(functionsIndexJs).toContain('exports.freeAiChat');
    expect(functionsIndexJs).toContain('freeAiDaily');
    // API-key mode (v214): the client forwards through the counted
    // proxy (never browser-direct) and the function attaches the
    // handle API key server-side (free.ai's documented programmatic
    // owner-pays dispatch); v213 reserve actions stay server-side
    // for in-flight tabs.
    expect(xhrProxyTs).toContain('target = proxyUrl');
    expect(functionsIndexJs).toContain("action === 'reserve'");
    expect(functionsIndexJs).toContain('function_config/freeai');
    expect(functionsIndexJs).toContain('FREEAI_API_KEY');
    expect(functionsIndexJs).toContain('getFreeAiApiKey');
    expect(proxyLogicCjs).toContain('Authorization');
    // Transient upstream throttling (free.ai 429 rate_limited, seen
    // live 2026-12-31) is retried with backoff and refunded on failure.
    expect(functionsIndexJs).toContain('refundCountedQuestion');
    expect(functionsIndexJs).toContain('upstream-busy');
    expect(proxyLogicCjs).toContain('Asia/Phnom_Penh');
    expect(proxyLogicCjs).toContain('FREEAI_DAILY_LIMIT = 5');
    expect(proxyLogicCjs).toContain('UPSTREAM_MAX_ATTEMPTS = 3');
    expect(existsSync(resolve(root, 'functions/lib/freeAiChatProxy.test.cjs'))).toBe(true);
  });

  it('themes the widget into the site palette with a branded bubble', () => {
    expect(existsSync(resolve(root, 'src/lib/freeAiTheme.ts'))).toBe(true);
    // Site violet→cyan gradient (not Free.ai green) + light-theme rules.
    expect(themeTs).toContain('#7c3aed');
    expect(themeTs).toContain('#0891b2');
    // Samantha AI Phase 1: cosmic palette, avatar + welcome state.
    expect(themeTs).toContain('Samantha AI');
    expect(themeTs).toContain('Creative Minds Learning Companion');
    expect(themeTs).toContain('#0B1020');
    expect(themeTs).toContain('cmc-samantha-welcome');
    expect(themeTs).toContain('Explore Science');
    expect(themeTs).toContain('Ask AI');
    // The gate injects the theme and brands the widget DOM it creates.
    expect(gateTsx).toContain('ensureFreeAiTheme');
    expect(gateTsx).toContain('brandFreeAiWidget');
  });
});
