import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const sphereSrc = readFileSync('public/hologram-navigation.html', 'utf8');

describe('sphere announcement smart card', () => {
  it('tethers the latest announcements to the sphere and links them to the announcements area', () => {
    // Card + tether are built by the injected script at the end of the
    // sphere page (the minified core stays untouched).
    expect(sphereSrc).toContain("var CARD_ID = 'cmc-announce-card'");
    expect(sphereSrc).toContain("setAttribute('id', 'cmc-announce-tether')");
    expect(sphereSrc).toContain('cmc-announce-tether-line');
    // Same public Firestore collection + ordering as AnnouncementBoard:
    // pinned first, then newest.
    expect(sphereSrc).toContain('firestore.googleapis.com/v1/projects/creative-minds-cambodia');
    expect(sphereSrc).toContain('/announcements?pageSize=12&orderBy=createdAt%20desc');
    // Clicking the card flies to the announcements page with the same
    // validated message the sphere modules use.
    expect(sphereSrc).toContain("route: 'announcements'");
    expect(sphereSrc).toContain("type: 'cmc-holo-navigate'");
    // Dismissal is remembered per newest post.
    // Dismissal is memory-only, so a hard refresh always brings the card back.
    expect(sphereSrc).toContain('dismissedTopId');
    expect(sphereSrc).not.toContain("sessionStorage.getItem('cmc-announce-dismissed')");
    // Placement failures are isolated per source and can never strand the
    // card hidden; the watchdog re-places a hidden card.
    expect(sphereSrc).toContain('announceOccupiedOwn');
    expect(sphereSrc).toContain('never strand the card hidden');
    expect(sphereSrc).toContain('parent observation is best-effort');
  });

  it('relocates the card to vacant space when its slot becomes occupied', () => {
    expect(sphereSrc).toContain('function announceSlotRects');
    expect(sphereSrc).toContain('function announceOccupiedRects');
    expect(sphereSrc).toContain('function announceChooseSlot');
    expect(sphereSrc).toContain('function placeAnnounceCard');
    expect(sphereSrc).toContain('function placeAnnounceCardIfNeeded');
    // Occupancy sources: the destination panel, other shown overlays, the
    // always-on controls, and the sphere's own center zone.
    expect(sphereSrc).toContain('#panel.show');
    expect(sphereSrc).toContain('#core-voice-panel');
    expect(sphereSrc).toContain('#zoomInBtn');
    // The card and its tether never count as their own obstacles.
    expect(sphereSrc).toContain("n.closest('#' + CARD_ID)");
    // Parent-page overlays (welcome card, news pill, spotlight dock, Nova
    // orb, ticker) count as occupied too: the card reads them same-origin
    // and converts their rects into iframe coordinates via frameElement.
    expect(sphereSrc).toContain('function announceParentRects');
    expect(sphereSrc).toContain('frameElement');
    expect(sphereSrc).toContain('.cmc-welcome-terminal');
    expect(sphereSrc).toContain('.cmc-news-earth-slot--sphere');
    expect(sphereSrc).toContain('.cmc-spotlight');
    expect(sphereSrc).toContain('.cmc-nova-orb');
  });
});
