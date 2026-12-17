import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const card = readFileSync(resolve('src/components/TOEFLiBTCard.tsx'), 'utf8');
const page = readFileSync(resolve('public/toefl-ibt/index.html'), 'utf8');
const appCss = readFileSync(resolve('src/index.css'), 'utf8');

describe('TOEFL iBT Aii-blue theme', () => {
  it('matches the planner card surface and uses a solid brand title', () => {
    expect(card).toContain('bg-[#0a0f1f]');
    expect(card).toContain('cmc-ibt-brand-title');
    expect(card).not.toContain('cmc-gradient-text');
    expect(card).not.toContain('bg-[linear-gradient(to_right');
    expect(appCss).toContain('#toefl-ibt-mock .cmc-ibt-brand-title { color: #3a8fce; }');
    expect(appCss).toContain('html.light #toefl-ibt-mock .cmc-ibt-brand-title { color: #155f9b; }');
  });

  it('overrides legacy dark dashboard rules in light mode', () => {
    expect(page).toContain('id="next-step-label"');
    expect(page).toContain('html[data-theme="light"] #dashboard-screen #next-step-banner');
    expect(page).toContain('html[data-theme="light"] #dashboard-screen #next-step-text { color:#334155!important; }');
    expect(page).toContain('html[data-theme="light"] #dashboard-screen .section-card {');
    expect(page).toContain('html[data-theme="light"] #dashboard-screen .section-card h3');
    expect(page).toContain('html[data-theme="light"] #dashboard-screen .section-card::after { display:none!important; }');
  });

  it('removes page-level login/dashboard background images and themes entry headings blue', () => {
    expect(page).not.toContain("url('img/login-bg.png')");
    expect(page).not.toContain("url('img/hero-bg.jpg')");
    expect(page).toMatch(/body::after,\.login-page-bg::after,#login-screen::after\{display:none!important\}/);
    expect(page).toContain('html:not([data-theme="light"]) :is(#login-screen .login-card h1,#dashboard-screen .glass-frame h1)');
    expect(page).toContain('color:#3a8fce!important');
    expect(page).toContain('html[data-theme="light"] :is(#login-screen .login-card h1,#dashboard-screen .glass-frame h1)');
    expect(page).toContain('color:#155f9b!important');
  });
});
