import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const page = readFileSync('public/mafia.html', 'utf8');

describe('Mafia Noir online access and recovery', () => {
  it('keeps leave controls reachable in the lobby and avoids covering Exit with a floating link', () => {
    expect(page).toContain('id="leaveLobbyBtn"');
    expect(page).toContain('$("#leaveLobbyBtn").onclick=exitApp');
    expect(page).toContain('id="cmc-back-to-site" href="./#top"');
    expect(page).not.toContain('z-index:2147483647');
  });

  it('returns Exit to the mode hub for local as well as online games', () => {
    const exit = page.slice(page.indexOf('function exitApp()'), page.indexOf('/* ---------- listeners ---------- */'));
    expect(exit).toContain('app.screen="hub"');
    expect(exit).not.toContain('app.screen="localSetup"');
    expect(exit).toContain('sendO({type:"leave"})');
  });

  it('keeps late leave cleanup scoped to the room that was actually exited', () => {
    const leave = page.slice(page.indexOf("if (o.type === 'leave')"), page.indexOf("if (H.E && H.code === C.code) { applyHostAction"));
    expect(leave).toContain('const leavingCode = C.code, leavingUid = C.uid || (me && me.uid)');
    expect(leave).toContain('const leavingEngine = H.E && H.code === leavingCode ? H.E : null');
    expect(leave).toContain('broadcast(leavingEngine, leavingKey, false)');
    expect(leave).toContain('C.code = null; C.uid = null; C.seatId = null');
    expect(leave).toContain('stopHostLoops()');
    expect(leave).toContain('await broadcast(leavingEngine, leavingKey, false)');
  });

  it('refreshes expired sign-in tokens and waits for resume checks before create/join', () => {
    expect(page).toContain('const expiry = storedExpiry && claimExpiry ? Math.min(storedExpiry, claimExpiry) : (storedExpiry || claimExpiry)');
    expect(page).toContain("grant_type=refresh_token&refresh_token=");
    expect(page).toContain('const token = await idToken();');
    expect(page).toContain('return Number(tokenClaims(token).exp || 0) * 1000');
    expect(page).toContain('if(!await connectO()||app.screen!=="onlineHome")return');
    expect(page).toContain('if (!me || !token) { setConn(\'off\'); onlineUnavailable(); return false; }');
    expect(page).toContain('rememberVerification(d.id_token)');
  });
});
