import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const sphereSrc = readFileSync('public/hologram-navigation.html', 'utf8');
const cardSrc = readFileSync('public/assets/js/cmc-sphere-announce-card.js', 'utf8');
const indexSrc = readFileSync('index.html', 'utf8');

describe('sphere announcement smart card (parent-page implementation)', () => {
  it('loads from the parent page and links the latest posts to the announcements area', () => {
    // The card brain lives in the parent page, where the welcome panel and
    // other overlays are measured natively (no cross-document guessing).
    expect(indexSrc).toContain('cmc-sphere-announce-card.js');
    expect(cardSrc).toContain("var CARD_ID = 'cmc-announce-card'");
    expect(cardSrc).toContain("setAttribute('id', 'cmc-announce-tether')");
    expect(cardSrc).toContain('cmc-announce-tether-line');
    expect(cardSrc).toContain("var FRAME_SEL = '.cmc-sphere-frame'");
    // Same public Firestore collection + ordering as AnnouncementBoard:
    // pinned first, then newest.
    expect(cardSrc).toContain('firestore.googleapis.com/v1/projects/creative-minds-cambodia');
    expect(cardSrc).toContain('/announcements?pageSize=12&orderBy=createdAt%20desc');
    // Clicking the card opens the announcements area in the parent app.
    expect(cardSrc).toContain("window.location.hash = 'announcements'");
    // Dismissal is memory-only, so a hard refresh always brings it back.
    expect(cardSrc).toContain('dismissedTopId');
    expect(cardSrc).not.toContain("sessionStorage.getItem('cmc-announce-dismissed')");
  });

  it('relocates to vacant space using parent overlays plus sphere-reported rects', () => {
    expect(cardSrc).toContain('function announceSlotRects');
    expect(cardSrc).toContain('function announceOccupiedRects');
    expect(cardSrc).toContain('function announceOccupiedOwn');
    expect(cardSrc).toContain('function announceChooseSlot');
    expect(cardSrc).toContain('function placeAnnounceCard');
    expect(cardSrc).toContain('function placeAnnounceCardIfNeeded');
    // Parent overlays that occupy space around the sphere.
    expect(cardSrc).toContain('.cmc-welcome-terminal');
    expect(cardSrc).toContain('.cmc-news-earth-slot--sphere');
    expect(cardSrc).toContain('.cmc-spotlight');
    expect(cardSrc).toContain('.cmc-nova-orb');
    expect(cardSrc).toContain('.cmc-universe-feed');
    // Placement failures are isolated and can never strand the card hidden.
    expect(cardSrc).toContain('never strand the card hidden');
    // Paint-accurate sampling catches overlays whatever their classes are.
    expect(cardSrc).toContain('document.elementFromPoint');
    expect(cardSrc).toContain('function announcePointBlocked');
    expect(cardSrc).toContain('function announceSlotBlockCount');
    // Top-right is the card's home corner (where the news-earth launcher sat).
    expect(cardSrc).toMatch(/slot\(fr\.right - effW - m, top\),\s*slot\(fr\.left \+ m, top\)/);
    // Light-theme styling follows the site's <html class="light"> signal.
    expect(cardSrc).toContain('html.light .cmc-announce-card');
    expect(cardSrc).toContain('html.light .cmc-announce-title');
    // Sphere-internal rects arrive by validated postMessage only.
    expect(cardSrc).toContain("d.type !== 'cmc-announce-occupied'");
    expect(cardSrc).toContain('e.origin !== window.location.origin');
    expect(cardSrc).toContain('e.source !== f.contentWindow');
  });

  it('keeps the iframe copy for standalone sphere and reports internal rects when embedded', () => {
    // Embedded: the iframe draws no card; it only reports occupied rects
    // (destination panel, voice panel, controls) to the parent card.
    expect(sphereSrc).toContain('function initAnnounceReporter');
    expect(sphereSrc).toContain("window.parent !== window) initAnnounceReporter();");
    expect(sphereSrc).toContain("type: 'cmc-announce-occupied'");
    expect(sphereSrc).toContain('own.slice(1)'); // center zone is the parent's job
    // Standalone keeps its own full card (parent observation best-effort).
    expect(sphereSrc).toContain('parent observation is best-effort');
    expect(sphereSrc).toContain('dismissedTopId');
  });

  it('renders its chrome in the site language via the shared archive key', () => {
    // The card is vanilla JS outside React: it reads the same
    // 'cm-archive-language' key as the archive + site toggle and re-renders
    // its labels on the toggle's event / cross-tab storage changes.
    expect(cardSrc).toContain("var LANG_KEY = 'cm-archive-language'");
    expect(cardSrc).toContain("window.addEventListener('cmc-lang-change', applyCardLanguage)");
    expect(cardSrc).toContain('if (e.key === LANG_KEY || e.key === null) applyCardLanguage();');
    expect(cardSrc).toContain("cardText('eyebrow')");
    expect(cardSrc).toContain("cardText('cta')");
    expect(cardSrc).toContain("cardText('dismiss')");
    // Static literals left the markup; CARD_STRINGS owns the wording now.
    expect(cardSrc).not.toContain('>Latest announcements</span>');
    expect(cardSrc).not.toContain('>Pinned</span>');
    expect(cardSrc).not.toContain('aria-label="Dismiss announcement card"');
    // English chrome is unchanged.
    expect(cardSrc).toContain("eyebrow: 'Latest announcements'");
    expect(cardSrc).toContain("cta: 'Open announcements");
    // Fetched headline title/body are content — never rewritten by language.
    expect(cardSrc).toContain('el.title.textContent = p.title.trim()');
  });

  it('only appears on the home view, even though the sphere stays mounted behind pages', () => {
    // The sphere frame never unmounts on route changes, so the card gates
    // on the app's route stamp (.cmc-app[data-route]) instead of the frame
    // rect alone — otherwise it floats over every page.
    expect(cardSrc).toContain('function announceHomeActive()');
    expect(cardSrc).toContain("document.querySelector('.cmc-app')");
    expect(cardSrc).toContain("app.getAttribute('data-route')");
    expect(cardSrc).toContain("return !route || route === 'home';");
    // Placement, the watchdog sweep and the mutation observer all respect
    // the gate (observer also watches data-route for instant reaction).
    expect(cardSrc).toContain("if (!announceHomeActive() || !announceFrameRect()) { hideCard(); return; }");
    expect(cardSrc).toContain("if (!announceHomeActive() || !announceFrameRect()) {\n        if (card && !card.classList.contains('cmc-announce-hidden')) hideCard();");
    expect(cardSrc).toContain("'data-route'");
  });
});
