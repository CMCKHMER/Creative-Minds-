import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const voice = readFileSync('public/assets/css/cmc-galaxy.css', 'utf8');
const html = readFileSync('public/hologram-navigation.html', 'utf8');
const account = readFileSync('src/components/readable-shell.css', 'utf8');
const auth = readFileSync('src/components/auth-glass.css', 'utf8');

function luminance(hex: string) {
  const [r,g,b] = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255).map(c => c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
function contrast(a: string, b: string) {
  const [lo,hi] = [luminance(a),luminance(b)].sort((x,y) => x-y);
  return (hi+.05)/(lo+.05);
}

describe('themed voice and account surfaces', () => {
  it('gives the voice link a decorative Spotlight frame without changing its controls or status', () => {
    expect(html).toContain('class="core-voice-frame"');
    expect(html).toContain('aria-label="CMC Core voice" hidden');
    expect(html).toContain('id="core-voice-caption" role="status" aria-live="polite"');
    for (const id of ['core-talk-open', 'core-voice-toggle', 'core-voice-mode']) expect(html).toContain(`id="${id}"`);
    expect(voice).toContain('clip-path:polygon(2.5% 0,97.5% 0');
    expect(voice).toContain('html.light #core-voice-panel');
    expect(voice).toContain('pointer-events:none; opacity:.62');
    expect(voice).toContain('overflow-y:auto');
  });
  it('uses smoked, dimensional dark and light account and sign-in surfaces', () => {
    expect(account).toContain('.cmc-account-menu .cmc-knowledge-profile');
    expect(account).toContain('html.light .cmc-app .cmc-account-menu');
    expect(account).toContain('backdrop-filter:none');
    expect(account).toContain(':focus-visible');
    expect(auth).toContain('html.light .cmc-auth-overlay .cmc-auth-glass');
    for (const [fg,bg] of [['#f2f8ff','#0d2035'], ['#17314a','#edf8ff'], ['#c5d9e7','#253c53'], ['#38566b','#deedf6']]) expect(contrast(fg,bg)).toBeGreaterThan(4.5);
  });
});
