// @vitest-environment jsdom
// Regression: the announcement smart card must disappear when the user
// navigates away from home. The sphere stays mounted behind every page
// (App.tsx), so the frame-rect check alone always passes — the card is
// gated on the app's .cmc-app[data-route] stamp instead ('home' only).

import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const cardSrc = readFileSync('public/assets/js/cmc-sphere-announce-card.js', 'utf8');

const fakeDoc = {
  name: 'projects/creative-minds-cambodia/databases/(default)/documents/announcements/abc123',
  fields: {
    title: { stringValue: 'School reopens Monday' },
    body: { stringValue: 'Term two begins for all classes.' },
    authorName: { stringValue: 'Admin' },
    pinned: { booleanValue: false },
    createdAt: { timestampValue: '2026-12-01T00:00:00Z' },
  },
};

/* jsdom reports no layout: give the sphere frame a 1200x800 rect and the
 * card its top-right slot rect/size so placement can proceed. */
const FRAME_RECT = { x: 0, y: 0, left: 0, top: 0, right: 1200, bottom: 800, width: 1200, height: 800 };
const CARD_RECT = { x: 882, y: 88, left: 882, top: 88, right: 1184, bottom: 258, width: 302, height: 170 };
const ZERO_RECT = { x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };

let origGCR: typeof Element.prototype.getBoundingClientRect;
let origOW: PropertyDescriptor | undefined;
let origOH: PropertyDescriptor | undefined;

beforeAll(() => {
  origGCR = Element.prototype.getBoundingClientRect;
  // jsdom defines offsetWidth/Height as own props of HTMLElement.prototype.
  origOW = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
  origOH = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
  Object.defineProperty(Element.prototype, 'getBoundingClientRect', {
    configurable: true,
    value: function (this: Element) {
      if (this.classList?.contains('cmc-sphere-frame')) return { ...FRAME_RECT, toJSON: () => ({}) };
      if (this.id === 'cmc-announce-card') return { ...CARD_RECT, toJSON: () => ({}) };
      return { ...ZERO_RECT, toJSON: () => ({}) };
    },
  });
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    configurable: true,
    get(this: Element) { return this.id === 'cmc-announce-card' ? 302 : 0; },
  });
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get(this: Element) { return this.id === 'cmc-announce-card' ? 170 : 0; },
  });
});

afterAll(() => {
  Element.prototype.getBoundingClientRect = origGCR;
  if (origOW) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', origOW);
  if (origOH) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', origOH);
});

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: true,
    json: async () => ({ documents: [fakeDoc] }),
  })));
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
  window.localStorage.clear();
});

describe('announcement card home gate', () => {
  it('shows on home, hides on other pages, and returns on home', async () => {
    document.body.innerHTML =
      '<div class="cmc-app" data-route="home"><iframe class="cmc-sphere-frame"></iframe></div>';
    (window as unknown as { eval: (code: string) => void }).eval(cardSrc);

    await vi.waitFor(() => {
      expect(document.getElementById('cmc-announce-card')).not.toBeNull();
    }, { timeout: 4000, interval: 50 });
    const card = document.getElementById('cmc-announce-card');
    await vi.waitFor(() => {
      expect(card?.classList.contains('cmc-announce-hidden')).toBe(false);
    }, { timeout: 4000, interval: 50 });
    // Placed in its top-right home slot.
    expect(card?.style.left).toBe('882px');

    // Navigating to another page: the card + tether disappear even though
    // the sphere frame stays mounted (and measurable) behind the page.
    const app = document.querySelector('.cmc-app');
    app?.setAttribute('data-route', 'kid-grades');
    await vi.waitFor(() => {
      expect(card?.classList.contains('cmc-announce-hidden')).toBe(true);
    }, { timeout: 4000, interval: 50 });
    expect(card?.getAttribute('aria-hidden')).toBe('true');
    const svg = document.getElementById('cmc-announce-tether');
    expect(svg?.style.visibility).toBe('hidden');

    // Back home: the card returns.
    app?.setAttribute('data-route', 'home');
    await vi.waitFor(() => {
      expect(card?.classList.contains('cmc-announce-hidden')).toBe(false);
    }, { timeout: 4000, interval: 50 });
    expect(card?.getAttribute('aria-hidden')).toBe('false');
    expect(svg?.style.visibility).toBe('visible');
  });
});
