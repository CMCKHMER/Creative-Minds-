// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sphereSrc = readFileSync('public/hologram-navigation.html', 'utf8');
const start = sphereSrc.indexOf('/* sphere-language:start */');
const end = sphereSrc.indexOf('/* sphere-language:end */');
const blockBody = start >= 0 && end > start ? sphereSrc.slice(start, end) : '';

function runSphereLanguageScript() {
  (window as unknown as { eval: (code: string) => void }).eval(blockBody);
}

beforeEach(() => {
  window.localStorage.clear();
  document.body.innerHTML = '';
  document.documentElement.lang = 'en';
});

afterEach(() => {
  document.body.innerHTML = '';
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe('sphere language block (content pins)', () => {
  it('is present, shares the site storage key, and listens for cross-document changes', () => {
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    expect(blockBody).toContain("var LANG_KEY = 'cm-archive-language'");
    expect(blockBody).toContain("window.addEventListener('storage'");
    expect(blockBody).toContain("'CREATIVE MINDS NETWORK · WELCOME':");
    expect(blockBody).toContain("'Available experiences':");
    expect(blockBody).toContain("'EXPLORE DESTINATION':");
    // Poll insurance in case a cross-document storage event is ever missed.
    expect(blockBody).toContain('pollingLang');
    expect(blockBody).toContain('window.setInterval(function () {');
  });

  it('deliberately excludes the bi-weekly, Kid and GEP/ISEC names', () => {
    expect(blockBody).not.toContain("'TOEFL ITP planner':");
    expect(blockBody).not.toContain("'Kid 5–12 pathway':");
    expect(blockBody).not.toContain("'GEP & ISEC':");
  });
});

describe('sphere language block (runtime)', () => {
  it('translates labels, pattern counts and chrome; excluded names stay English; restores on switch', async () => {
    document.body.innerHTML = `
      <aside id="cmc-home-intro">
        <p class="cmc-home-intro__eyebrow">CREATIVE MINDS NETWORK · WELCOME</p>
        <h1>Welcome to <span>Creative Minds</span></h1>
        <p class="cmc-home-intro__tagline">Explore. Discover. Learn. Create.</p>
        <button id="cmc-home-intro-start">Start exploring <span aria-hidden="true">↗</span></button>
      </aside>
      <div class="nl-name">News &amp; Updates</div>
      <div class="nl-sub" id="sub-news">2 modules · online</div>
      <div class="nl-sub" id="sub-khmer">9 explorers · public</div>
      <button id="galaxy-toggle">Explore galaxy <span aria-hidden="true">↗</span></button>
      <p id="galaxy-horizon-status">Event Horizon · 1 of 3 crossings</p>
      <span id="galaxy-energy-chip"> · 295 Energy</span>
      <dl><div><dt>Knowledge Energy</dt><dd>295</dd></div><div><dt>Discovery Level</dt><dd id="disc">0 explored</dd></div></dl>
      <button id="mod-toefl" aria-label="Explore TOEFL ITP planner">TOEFL ITP planner</button>
      <button id="mod-kid" aria-label="Explore Kid 5\u201312 pathway">Kid 5\u201312 pathway</button>
      <section aria-label="Available experiences"><span>Available experiences</span></section>`;

    window.localStorage.setItem('cm-archive-language', 'km');
    runSphereLanguageScript();

    expect(document.querySelector('.cmc-home-intro__eyebrow')?.textContent).toBe('បណ្តាញ Creative Minds · សូមស្វាគមន៍');
    expect(document.querySelector('#cmc-home-intro h1')?.childNodes[0]?.textContent).toContain('សូមស្វាគមន៍មកកាន់');
    expect(document.querySelector('.cmc-home-intro__tagline')?.textContent).toContain('រុករក');
    expect(document.querySelector('#cmc-home-intro-start')?.textContent).toContain('ចាប់ផ្តើមរុករក');
    expect(document.querySelector('.nl-name')?.textContent).toBe('ព័ត៌មាន និងការធ្វើបច្ចុប្បន្នភាព');
    expect(document.getElementById('sub-news')?.textContent).toBe('2 ម៉ូឌុល · អនឡាញ');
    expect(document.getElementById('sub-khmer')?.textContent).toBe('9 អ្នករុករក · សាធារណៈ');
    expect(document.getElementById('galaxy-toggle')?.textContent).toContain('រុករកកាឡាក់ស៊ី');
    expect(document.getElementById('galaxy-horizon-status')?.textContent).toBe('ព្រំដែនហូរីហ្សុន · 1 នៃ ៣ ការឆ្លងកាត់');
    expect(document.getElementById('galaxy-energy-chip')?.textContent).toBe(' · 295 ថាមពល');
    expect(document.querySelector('dt')?.textContent).toBe('ថាមពលចំណេះដឹង');
    expect(document.getElementById('disc')?.textContent).toBe('0 បានរុករក');
    expect(document.querySelector('section span')?.textContent).toBe('បទពិសោធន៍ដែលមាន');

    // Excluded module names stay English; only the aria prefix translates.
    expect(document.getElementById('mod-toefl')?.textContent).toBe('TOEFL ITP planner');
    expect(document.getElementById('mod-toefl')?.getAttribute('aria-label')).toBe('រុករក TOEFL ITP planner');
    expect(document.getElementById('mod-kid')?.textContent).toBe('Kid 5–12 pathway');

    // Sphere code rewriting a count in English gets re-translated (observer).
    const sub = document.getElementById('sub-news') as HTMLElement;
    sub.textContent = '5 modules · online';
    await vi.waitFor(
      () => { expect(sub.textContent).toBe('5 ម៉ូឌុល · អនឡាញ'); },
      { timeout: 3000, interval: 50 },
    );

    // Cross-document storage event back to English restores originals.
    window.localStorage.setItem('cm-archive-language', 'en');
    window.dispatchEvent(new StorageEvent('storage', { key: 'cm-archive-language' }));
    expect(document.querySelector('.cmc-home-intro__eyebrow')?.textContent).toBe('CREATIVE MINDS NETWORK · WELCOME');
    expect(document.getElementById('sub-khmer')?.textContent).toBe('9 explorers · public');
    expect(document.querySelector('.nl-name')?.textContent).toBe('News & Updates');
  });
});
