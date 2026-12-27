/* CMC sphere announcement card (parent-page implementation).
 *
 * The newest announcements float on a smart card tethered to the home
 * sphere. This lives in the PARENT page — where the welcome panel, news
 * pill, spotlight dock, Nova orb and ticker actually are — so placement
 * measures real occupied space natively, with no cross-document guessing.
 * The sphere iframe reports its own internal occupied rects (destination
 * panel, voice panel, controls) via 'cmc-announce-occupied' messages.
 *
 * The card picks a vacant slot around the sphere frame and glides to
 * another vacant slot whenever its space becomes occupied. Clicking it
 * opens the announcements area. Data: the public Firestore
 * `announcements` collection, exactly like AnnouncementBoard (pinned
 * first, then newest). When the sphere is opened standalone (top-level,
 * no parent app), the iframe's own built-in copy of this card takes over.
 */
(function () {
  'use strict';
  var FIRESTORE_BASE = 'https://firestore.googleapis.com/v1/projects/creative-minds-cambodia/databases/(default)/documents';
  var CARD_ID = 'cmc-announce-card';
  var FRAME_SEL = '.cmc-sphere-frame';
  var ROTATE_MS = 6500, WATCH_MS = 900, REFRESH_MS = 300000;
  var PARENT_OVERLAY_SELS = '.cmc-welcome-terminal,.cmc-welcome-details,.cmc-news-earth-slot--sphere,.cmc-spotlight,.cmc-spotlight__panel,.cmc-nova-orb,.cmc-nova-panel,.cmc-universe-feed,#zoomInBtn,#zoomOutBtn,#resetBtn,#galaxy-route-controls,#core-voice-toggle,#core-talk-open';

  var card = null, svg = null, line = null, pulseEls = [], dotCard = null, dotSphere = null;
  var el = {};
  var posts = [], idx = 0, lastTopId = '', paused = false, built = false;
  var lastFetch = 0, tetherOn = false;
  var sphereRects = [], sphereW = 0, sphereH = 0;

  /* ---------- language (shares the Khmer Archive / site toggle key) ---------- */
  var LANG_KEY = 'cm-archive-language';
  function readCardLang() {
    try { return window.localStorage.getItem(LANG_KEY) === 'km' ? 'km' : 'en'; }
    catch (e) { return 'en'; }
  }
  var cardLang = readCardLang();
  var CARD_STRINGS = {
    en: {
      eyebrow: 'Latest announcements',
      pinned: 'Pinned',
      cta: 'Open announcements →',
      dismiss: 'Dismiss announcement card',
      prev: 'Previous announcement',
      next: 'Next announcement',
      openArea: 'Open the announcements area',
      openLatest: 'Open announcements area. Latest',
      newAnnouncement: 'New announcement'
    },
    km: {
      eyebrow: 'សេចក្ដីជូនដំណឹងថ្មីៗ',
      pinned: 'បានភ្ជាប់',
      cta: 'បើកសេចក្ដីជូនដំណឹង →',
      dismiss: 'បិទកាតសេចក្ដីជូនដំណឹង',
      prev: 'សេចក្ដីជូនដំណឹងមុន',
      next: 'សេចក្ដីជូនដំណឹងបន្ទាប់',
      openArea: 'បើកផ្នែកសេចក្ដីជូនដំណឹង',
      openLatest: 'បើកផ្នែកសេចក្ដីជូនដំណឹង។ ចុងក្រោយ',
      newAnnouncement: 'សេចក្ដីជូនដំណឹងថ្មី'
    }
  };
  function cardText(key) {
    var t = CARD_STRINGS[cardLang] || CARD_STRINGS.en;
    return t[key] || CARD_STRINGS.en[key] || key;
  }
  function applyCardLanguage() {
    cardLang = readCardLang();
    if (!card) return;
    var eb = card.querySelector('.cmc-announce-eyebrow'); if (eb) eb.textContent = cardText('eyebrow');
    var pin = card.querySelector('.cmc-announce-pin'); if (pin) pin.textContent = cardText('pinned');
    var cta = card.querySelector('.cmc-announce-cta'); if (cta) cta.textContent = cardText('cta');
    var closeBtn = card.querySelector('.cmc-announce-close'); if (closeBtn) closeBtn.setAttribute('aria-label', cardText('dismiss'));
    var prevBtn = card.querySelector('.cmc-announce-prev'); if (prevBtn) prevBtn.setAttribute('aria-label', cardText('prev'));
    var nextBtn = card.querySelector('.cmc-announce-next'); if (nextBtn) nextBtn.setAttribute('aria-label', cardText('next'));
    if (posts.length) renderCurrent();
    else card.setAttribute('aria-label', cardText('openArea'));
  }

  /* ---------- pure placement helpers (also exposed for tests) ---------- */
  function announceOverlapArea(a, b, pad) {
    var x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left) + (pad ? pad * 2 : 0));
    var y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) + (pad ? pad * 2 : 0));
    return x * y;
  }
  function announceOverlapScore(rect, occ) {
    var total = 0;
    for (var i = 0; i < occ.length; i++) total += announceOverlapArea(rect, occ[i], 8);
    return total;
  }
  function announceFrameEl() {
    try { return document.querySelector(FRAME_SEL); } catch (e) { return null; }
  }
  function announceFrameRect() {
    var f = announceFrameEl();
    if (!f || !f.getBoundingClientRect) return null;
    var r = f.getBoundingClientRect();
    return (r && r.width > 4 && r.height > 4) ? r : null;
  }
  function announceFrameCenter() {
    var fr = announceFrameRect();
    if (fr) return { x: fr.left + fr.width / 2, y: fr.top + fr.height / 2 };
    return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  }
  /* The sphere stays mounted behind every page, so a measurable frame
   * alone cannot gate the card — it belongs to the home view only. The
   * app stamps the active route on .cmc-app[data-route] ('home' whenever
   * no page body is open). Without that shell, frame rules decide. */
  function announceHomeActive() {
    var app = document.querySelector('.cmc-app');
    if (!app || !app.getAttribute) return true;
    var route = app.getAttribute('data-route');
    return !route || route === 'home';
  }
  function announceSafeTopOffset() {
    var f = announceFrameEl();
    var src = (f && f.getAttribute && f.getAttribute('src')) || '';
    return src.indexOf('embedded=1') > -1 ? 126 : 88;
  }
  function announceSlotRects(w, h) {
    var fr = announceFrameRect();
    if (!fr) return [];
    var narrow = fr.width < 700, m = narrow ? 12 : 16;
    var effW = narrow ? Math.max(0, fr.width - 24) : Math.min(w || 302, fr.width - 32);
    var top = fr.top + announceSafeTopOffset();
    var midY = Math.max(top, Math.min(Math.round(fr.top + fr.height * 0.34), fr.bottom - h - m));
    var botY = Math.max(top, fr.bottom - h - m);
    var sheetY = Math.max(top, fr.bottom - 116 - h);
    function slot(x, y) { return { left: x, top: y, width: effW, height: h, right: x + effW, bottom: y + h }; }
    if (narrow) return [slot(fr.left + m, top), slot(fr.left + m, midY), slot(fr.left + m, sheetY), slot(fr.left + m, botY)];
    /* Home corner first: top-right, where the removed news-earth launcher sat.
       The chooser still falls back to any other vacant slot. */
    return [
      slot(fr.right - effW - m, top),
      slot(fr.left + m, top),
      slot(fr.right - effW - m, midY),
      slot(fr.left + m, midY),
      slot(fr.right - effW - m, botY),
      slot(fr.left + m, botY)
    ];
  }
  /* Paint-accurate occupancy: sample the slot with elementFromPoint.
     Whatever is topmost at those points (welcome panel, header, ticker,
     any overlay — whatever its class names or visibility state) blocks
     the slot. The frame element itself means "free" (sphere-internal
     panels are covered separately by measured + reported rects). */
  function announcePointBlocked(x, y) {
    try {
      var hit = document.elementFromPoint(x, y);
      if (!hit) return true;
      if (card && (hit === card || card.contains(hit))) return false;
      if (svg && (hit === svg || svg.contains(hit))) return false;
      return hit !== announceFrameEl();
    } catch (e) { return false; }
  }
  function announceSlotBlockCount(slot) {
    var prevPe = null;
    if (card) { prevPe = card.style.pointerEvents || ''; card.style.pointerEvents = 'none'; }
    var inset = 6;
    var xs = [slot.left + inset, (slot.left + slot.right) / 2, slot.right - inset];
    var ys = [slot.top + inset, (slot.top + slot.bottom) / 2, slot.bottom - inset];
    var n = 0;
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
      if (announcePointBlocked(xs[i], ys[j])) n++;
    }
    if (card) card.style.pointerEvents = prevPe;
    return n;
  }
  function announceChooseSlot(w, h, occ) {
    var slots = announceSlotRects(w, h), best = null, bestKey = Infinity;
    for (var i = 0; i < slots.length; i++) {
      var blocked = announceSlotBlockCount(slots[i]);
      var score = announceOverlapScore(slots[i], occ);
      if (blocked === 0 && score === 0) return { slot: slots[i], score: 0 };
      var key = blocked * 1e9 + score;
      if (key < bestKey) { bestKey = key; best = slots[i]; }
    }
    return best ? { slot: best, score: bestKey } : null;
  }
  function announceOccupiedOwn(out) {
    var nodes = document.querySelectorAll(PARENT_OVERLAY_SELS);
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n === card || (svg && n === svg)) continue;
      if (n.closest && n.closest('#' + CARD_ID)) continue;
      var st = window.getComputedStyle(n);
      if (st.display === 'none' || st.visibility === 'hidden') continue;
      var b = n.getBoundingClientRect();
      if (b.width < 4 || b.height < 4) continue;
      out.push({ left: b.left, top: b.top, right: b.right, bottom: b.bottom });
    }
  }
  function announceOccupiedRects() {
    var out = [];
    try { announceOccupiedOwn(out); } catch (e) { /* keep whatever was collected */ }
    var fr = announceFrameRect();
    if (fr) {
      var c = announceFrameCenter(), rad = Math.min(fr.width, fr.height) * 0.32;
      out.push({ left: c.x - rad, top: c.y - rad, right: c.x + rad, bottom: c.y + rad });
      if (sphereRects.length) {
        var sx = sphereW ? fr.width / sphereW : 1, sy = sphereH ? fr.height / sphereH : 1;
        for (var i = 0; i < sphereRects.length; i++) {
          var r = sphereRects[i];
          out.push({ left: fr.left + r.left * sx, top: fr.top + r.top * sy, right: fr.left + r.right * sx, bottom: fr.top + r.bottom * sy });
        }
      }
    }
    return out;
  }
  window.__cmcAnnounceCard = {
    slotRects: announceSlotRects,
    overlapScore: announceOverlapScore,
    chooseSlot: announceChooseSlot,
    occupiedRects: announceOccupiedRects,
    pointBlocked: announcePointBlocked,
    slotBlocked: announceSlotBlockCount,
    place: placeAnnounceCard,
    state: function () {
      return {
        posts: posts.length,
        topId: posts[0] ? posts[0].id : '',
        dismissed: isDismissed(),
        hidden: card ? card.classList.contains('cmc-announce-hidden') : null,
        placed: !!(card && card.style.left),
        framePresent: !!announceFrameRect(),
        sphereRects: sphereRects.length,
        lang: cardLang
      };
    }
  };

  /* ---------- data ---------- */
  function safeHttp(u) {
    try { var x = new URL(u); return (x.protocol === 'http:' || x.protocol === 'https:') ? u : ''; }
    catch (e) { return ''; }
  }
  function parseDoc(doc) {
    var f = (doc && doc.fields) || {};
    var id = doc && typeof doc.name === 'string' ? doc.name.split('/').pop() || '' : '';
    if (!id) return null;
    var createdAt = f.createdAt && f.createdAt.timestampValue ? Date.parse(f.createdAt.timestampValue) : 0;
    return {
      id: id,
      title: f.title && f.title.stringValue ? f.title.stringValue : '',
      body: f.body && f.body.stringValue ? f.body.stringValue : '',
      imageUrl: f.imageUrl && f.imageUrl.stringValue ? f.imageUrl.stringValue : '',
      pinned: !!(f.pinned && f.pinned.booleanValue),
      authorName: f.authorName && f.authorName.stringValue ? f.authorName.stringValue : 'Admin',
      createdAt: createdAt
    };
  }
  function excerptOf(body) {
    var t = String(body || '')
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[#>*_`~|]/g, ' ')
      .replace(/\s+/g, ' ').trim();
    return t.length > 160 ? t.slice(0, 157) + '…' : t;
  }
  function fmtDate(ts) {
    if (!ts) return '';
    try { return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); }
    catch (e) { return ''; }
  }
  function fetchPosts() {
    return fetch(FIRESTORE_BASE + '/announcements?pageSize=12&orderBy=createdAt%20desc')
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('bad status')); })
      .then(function (data) {
        lastFetch = Date.now();
        var docs = ((data && data.documents) || []).map(parseDoc).filter(function (p) { return p && (p.title || p.body); });
        docs.sort(function (a, b) { return ((b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)) || (b.createdAt - a.createdAt); });
        return docs.slice(0, 5);
      });
  }
  /* Dismissal is memory-only: hiding lasts until a newer post arrives or
     the page reloads — a hard refresh always brings the card back. */
  var dismissedTopId = '';
  function isDismissed() { return !!(posts.length && dismissedTopId && dismissedTopId === posts[0].id); }

  /* ---------- styles + DOM ---------- */
  var ANNOUNCE_CSS = [
    '#cmc-announce-tether{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:85;overflow:visible}',
    '.cmc-announce-tether-line{stroke-width:1.7;filter:drop-shadow(0 0 5px rgba(34,211,238,.4))}',
    '.cmc-announce-tether-pulse{stroke:#c8f6ff;stroke-width:2.6;stroke-linecap:round;stroke-dasharray:4 96;stroke-dashoffset:104;filter:drop-shadow(0 0 6px rgba(34,211,238,.75));animation:cmcAnnounceTravel 3.8s linear infinite}',
    '.cmc-announce-tether-pulse--lag{animation-delay:-1.9s}',
    '@keyframes cmcAnnounceTravel{0%,10%{stroke-dashoffset:104;opacity:0}18%{opacity:.9}74%{stroke-dashoffset:0;opacity:.9}84%,100%{stroke-dashoffset:0;opacity:0}}',
    '@media (prefers-reduced-motion: reduce){.cmc-announce-tether-pulse{animation:none;opacity:0}}',
    '.cmc-announce-tether-dot{fill:#67e8f9;filter:drop-shadow(0 0 4px rgba(103,232,249,.9))}',
    '.cmc-announce-card{position:fixed;z-index:86;width:302px;max-width:calc(100vw - 24px);left:16px;top:88px;padding:13px 15px 11px;border-radius:18px;border:1px solid rgba(0,229,255,.48);background:linear-gradient(145deg,rgba(5,16,34,.94),rgba(12,11,38,.91) 58%,rgba(5,24,39,.94));box-shadow:inset 0 0 24px rgba(0,229,255,.07),0 0 24px rgba(0,229,255,.18);color:#e6f6ff;cursor:pointer;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);transition:left .55s cubic-bezier(.22,1,.36,1),top .55s cubic-bezier(.22,1,.36,1),opacity .3s ease,visibility .3s}',
    '.cmc-announce-card:hover{border-color:rgba(103,232,249,.8)}',
    '.cmc-announce-card:focus-visible{outline:2px solid #67e8f9;outline-offset:2px}',
    '.cmc-announce-hidden{opacity:0;visibility:hidden;pointer-events:none}',
    '.cmc-announce-noanim{transition:none !important}',
    '.cmc-announce-head{display:flex;align-items:center;gap:7px;margin-bottom:7px}',
    '.cmc-announce-dot{flex:none;width:8px;height:8px;border-radius:50%;background:#34d399;box-shadow:0 0 8px rgba(52,211,153,.9);animation:cmcAnnouncePulse 2s ease-in-out infinite}',
    '@keyframes cmcAnnouncePulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(.65);opacity:.55}}',
    '.cmc-announce-eyebrow{font-size:10.5px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#67e8f9}',
    '.cmc-announce-pin{font-size:10px;font-weight:700;color:#fcd34d;border:1px solid rgba(252,211,77,.45);border-radius:999px;padding:1px 7px}',
    '.cmc-announce-close{margin-left:auto;flex:none;width:22px;height:22px;border-radius:8px;border:1px solid rgba(148,197,255,.3);background:rgba(255,255,255,.05);color:#bfe9ff;font-size:11px;line-height:1;cursor:pointer}',
    '.cmc-announce-close:hover{background:rgba(255,255,255,.14);color:#fff}',
    '.cmc-announce-main{display:flex;gap:10px;align-items:flex-start}',
    '.cmc-announce-thumb{flex:none;width:56px;height:56px;object-fit:cover;border-radius:12px;border:1px solid rgba(0,229,255,.35)}',
    '.cmc-announce-title{margin:0;font-size:15.5px;line-height:1.28;font-weight:800;color:#fff;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.cmc-announce-excerpt{margin:5px 0 0;font-size:12.5px;line-height:1.45;color:rgba(203,236,255,.82);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}',
    '.cmc-announce-foot{display:flex;align-items:center;gap:8px;margin-top:10px}',
    '.cmc-announce-meta{font-size:11px;color:rgba(148,197,255,.75);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.cmc-announce-nav{display:inline-flex;align-items:center;gap:3px;margin-left:auto;flex:none}',
    '.cmc-announce-prev,.cmc-announce-next{width:22px;height:22px;border-radius:8px;border:1px solid rgba(148,197,255,.3);background:rgba(255,255,255,.05);color:#bfe9ff;font-size:13px;line-height:1;cursor:pointer}',
    '.cmc-announce-prev:hover,.cmc-announce-next:hover{background:rgba(255,255,255,.14);color:#fff}',
    '.cmc-announce-count{font-size:10.5px;color:rgba(148,197,255,.8);min-width:26px;text-align:center}',
    '.cmc-announce-cta{flex:none;font-size:11.5px;font-weight:700;color:#67e8f9}',
    'html.light .cmc-announce-card{background:linear-gradient(145deg,rgba(255,255,255,.96),rgba(243,240,255,.94) 58%,rgba(255,255,255,.96));border-color:rgba(124,58,237,.35);color:#2e1065;box-shadow:inset 0 0 24px rgba(139,92,246,.07),0 12px 32px rgba(46,16,101,.16)}',
    'html.light .cmc-announce-card:hover{border-color:rgba(124,58,237,.6)}',
    'html.light .cmc-announce-card:focus-visible{outline-color:#7c3aed}',
    'html.light .cmc-announce-eyebrow{color:#7c3aed}',
    'html.light .cmc-announce-pin{color:#b45309;border-color:rgba(217,119,6,.5)}',
    'html.light .cmc-announce-close,html.light .cmc-announce-prev,html.light .cmc-announce-next{border-color:rgba(124,58,237,.3);background:rgba(124,58,237,.06);color:#5b21b6}',
    'html.light .cmc-announce-close:hover,html.light .cmc-announce-prev:hover,html.light .cmc-announce-next:hover{background:rgba(124,58,237,.13);color:#2e1065}',
    'html.light .cmc-announce-thumb{border-color:rgba(124,58,237,.35)}',
    'html.light .cmc-announce-title{color:#241b4d}',
    'html.light .cmc-announce-excerpt{color:rgba(49,46,129,.82)}',
    'html.light .cmc-announce-meta{color:rgba(91,33,182,.72)}',
    'html.light .cmc-announce-count{color:rgba(91,33,182,.8)}',
    'html.light .cmc-announce-cta{color:#7c3aed}',
    '@media (prefers-reduced-motion:reduce){.cmc-announce-card{transition:none}.cmc-announce-tether-line{animation:none}.cmc-announce-dot{animation:none}}'
  ].join('\n');
  function injectStyle() {
    try {
      if (document.getElementById('cmc-announce-card-style')) return;
      var st = document.createElement('style');
      st.id = 'cmc-announce-card-style';
      st.textContent = ANNOUNCE_CSS;
      (document.head || document.documentElement).appendChild(st);
    } catch (e) { /* unstyled card still works */ }
  }
  function buildCard() {
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('id', 'cmc-announce-tether');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<defs><linearGradient id="cmc-announce-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d3ee" stop-opacity=".95"/><stop offset="1" stop-color="#22d3ee" stop-opacity=".12"/></linearGradient></defs>' +
      '<line class="cmc-announce-tether-line" stroke="url(#cmc-announce-grad)" stroke-width="1.5"/>' +
      '<line class="cmc-announce-tether-pulse" pathLength="100"/>' +
      '<line class="cmc-announce-tether-pulse cmc-announce-tether-pulse--lag" pathLength="100"/>' +
      '<circle class="cmc-announce-tether-dot" r="3.5"/><circle class="cmc-announce-tether-dot" r="2.5"/>';
    document.body.appendChild(svg);
    line = svg.querySelector('line');
    pulseEls = Array.prototype.slice.call(svg.querySelectorAll('.cmc-announce-tether-pulse'));
    var dots = svg.querySelectorAll('circle');
    dotSphere = dots[0]; dotCard = dots[1];

    card = document.createElement('article');
    card.className = 'cmc-announce-card cmc-announce-hidden';
    card.id = CARD_ID;
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', cardText('openArea'));
    card.innerHTML =
      '<div class="cmc-announce-head">' +
      '<span class="cmc-announce-dot" aria-hidden="true"></span>' +
      '<span class="cmc-announce-eyebrow">' + cardText('eyebrow') + '</span>' +
      '<span class="cmc-announce-pin" hidden>' + cardText('pinned') + '</span>' +
      '<button type="button" class="cmc-announce-close" aria-label="' + cardText('dismiss') + '">✕</button>' +
      '</div>' +
      '<div class="cmc-announce-main">' +
      '<img class="cmc-announce-thumb" alt="" hidden>' +
      '<div class="cmc-announce-text"><h3 class="cmc-announce-title"></h3><p class="cmc-announce-excerpt"></p></div>' +
      '</div>' +
      '<div class="cmc-announce-foot">' +
      '<span class="cmc-announce-meta"></span>' +
      '<span class="cmc-announce-nav"><button type="button" class="cmc-announce-prev" aria-label="' + cardText('prev') + '">‹</button><span class="cmc-announce-count"></span><button type="button" class="cmc-announce-next" aria-label="' + cardText('next') + '">›</button></span>' +
      '<span class="cmc-announce-cta">' + cardText('cta') + '</span>' +
      '</div>';
    document.body.appendChild(card);
    el.title = card.querySelector('.cmc-announce-title');
    el.excerpt = card.querySelector('.cmc-announce-excerpt');
    el.meta = card.querySelector('.cmc-announce-meta');
    el.pin = card.querySelector('.cmc-announce-pin');
    el.thumb = card.querySelector('.cmc-announce-thumb');
    el.count = card.querySelector('.cmc-announce-count');
    el.nav = card.querySelector('.cmc-announce-nav');

    card.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    card.addEventListener('pointerenter', function () { paused = true; });
    card.addEventListener('pointerleave', function () { paused = false; });
    card.addEventListener('focusin', function () { paused = true; });
    card.addEventListener('focusout', function () { paused = false; });
    card.querySelector('.cmc-announce-close').addEventListener('click', function (e) {
      e.stopPropagation();
      dismissedTopId = posts[0] ? posts[0].id : '';
      hideCard();
    });
    card.querySelector('.cmc-announce-prev').addEventListener('click', function (e) { e.stopPropagation(); stepPost(-1); });
    card.querySelector('.cmc-announce-next').addEventListener('click', function (e) { e.stopPropagation(); stepPost(1); });
    card.addEventListener('click', function (e) { if (!e.target.closest('button')) openAnnouncements(); });
    card.addEventListener('keydown', function (e) {
      if (e.target === card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openAnnouncements(); }
    });
    el.thumb.addEventListener('load', function () { placeAnnounceCardIfNeeded(); });
    built = true;
    applyCardLanguage();
  }
  function openAnnouncements() {
    window.location.hash = 'announcements';
  }
  function renderCurrent() {
    var p = posts[idx]; if (!p) return;
    var ex = excerptOf(p.body);
    el.title.textContent = p.title.trim() || ex.slice(0, 80) || cardText('newAnnouncement');
    el.excerpt.textContent = ex;
    el.meta.textContent = [fmtDate(p.createdAt), p.authorName].filter(Boolean).join(' · ');
    el.pin.hidden = !p.pinned;
    var img = safeHttp(p.imageUrl);
    if (img && el.thumb.getAttribute('src') !== img) el.thumb.setAttribute('src', img);
    el.thumb.hidden = !img;
    var multi = posts.length > 1;
    el.nav.style.visibility = multi ? 'visible' : 'hidden';
    el.count.textContent = multi ? (idx + 1) + ' / ' + posts.length : '';
    card.setAttribute('aria-label', cardText('openLatest') + ': ' + el.title.textContent);
  }
  function stepPost(d) {
    if (posts.length < 2) return;
    idx = (idx + d + posts.length) % posts.length;
    renderCurrent();
    window.requestAnimationFrame(placeAnnounceCardIfNeeded);
  }
  function hideCard() {
    if (!card) return;
    card.classList.add('cmc-announce-hidden');
    card.setAttribute('aria-hidden', 'true');
    if (svg) svg.style.visibility = 'hidden';
  }
  function showCard() {
    if (!card) return;
    card.classList.remove('cmc-announce-hidden');
    card.setAttribute('aria-hidden', 'false');
    if (svg) svg.style.visibility = 'visible';
    if (!tetherOn) { tetherOn = true; window.requestAnimationFrame(tetherLoop); }
  }

  /* ---------- placement ---------- */
  function applySlot(slot, instant) {
    var fr = announceFrameRect();
    var narrow = !!(fr && fr.width < 700);
    if (instant) card.classList.add('cmc-announce-noanim');
    card.style.width = narrow ? 'auto' : slot.width + 'px';
    card.style.left = slot.left + 'px';
    card.style.right = narrow ? (fr.right - slot.left - slot.width) + 'px' : 'auto';
    card.style.top = slot.top + 'px';
    if (instant) { void card.offsetHeight; card.classList.remove('cmc-announce-noanim'); }
  }
  function placeAnnounceCard() {
    if (!card || !posts.length) return;
    if (!announceHomeActive() || !announceFrameRect()) { hideCard(); return; }
    try {
      var w = card.offsetWidth, h = card.offsetHeight;
      if (!w || !h) return;
      var pick = announceChooseSlot(w, h, announceOccupiedRects());
      if (!pick) return;
      var first = card.classList.contains('cmc-announce-hidden');
      applySlot(pick.slot, first);
      if (first && !isDismissed()) showCard();
    } catch (e) {
      try {
        var slots = announceSlotRects(card.offsetWidth || 302, card.offsetHeight || 170);
        if (slots.length) { applySlot(slots[0], true); if (!isDismissed()) showCard(); }
      } catch (err) { /* never strand the card hidden because of placement */ }
    }
  }
  function placeAnnounceCardIfNeeded() {
    if (!card || card.classList.contains('cmc-announce-hidden')) return;
    var r = card.getBoundingClientRect();
    var out = r.left < -2 || r.top < -2 || r.right > window.innerWidth + 2 || r.bottom > window.innerHeight + 2;
    if (out || announceOverlapScore(r, announceOccupiedRects()) > 0 || announceSlotBlockCount(r) > 0) placeAnnounceCard();
  }
  function updateTether() {
    if (!card || !svg || !line) return;
    var vw = window.innerWidth, vh = window.innerHeight;
    if (svg.getAttribute('width') !== String(vw) || svg.getAttribute('height') !== String(vh)) {
      svg.setAttribute('width', vw); svg.setAttribute('height', vh);
    }
    var c = announceFrameCenter(), r = card.getBoundingClientRect();
    var px = Math.max(r.left, Math.min(r.right, c.x)), py = Math.max(r.top, Math.min(r.bottom, c.y));
    line.setAttribute('x1', px); line.setAttribute('y1', py);
    line.setAttribute('x2', c.x); line.setAttribute('y2', c.y);
    for (var i = 0; i < pulseEls.length; i++) {
      pulseEls[i].setAttribute('x1', px); pulseEls[i].setAttribute('y1', py);
      pulseEls[i].setAttribute('x2', c.x); pulseEls[i].setAttribute('y2', c.y);
    }
    if (dotCard) { dotCard.setAttribute('cx', px); dotCard.setAttribute('cy', py); }
    if (dotSphere) { dotSphere.setAttribute('cx', c.x); dotSphere.setAttribute('cy', c.y); }
  }
  function tetherLoop() {
    if (!card || card.classList.contains('cmc-announce-hidden')) { tetherOn = false; return; }
    updateTether();
    window.requestAnimationFrame(tetherLoop);
  }

  /* ---------- sphere-internal occupied rects (reported by the iframe) ---------- */
  function onAnnounceMessage(e) {
    try {
      if (e.origin !== window.location.origin) return;
      var f = announceFrameEl();
      if (!f || e.source !== f.contentWindow) return;
      var d = e.data;
      if (!d || d.type !== 'cmc-announce-occupied' || !Array.isArray(d.rects)) return;
      var clean = [];
      for (var i = 0; i < d.rects.length; i++) {
        var r = d.rects[i];
        if (r && isFinite(r.left) && isFinite(r.top) && isFinite(r.right) && isFinite(r.bottom) &&
            r.right > r.left && r.bottom > r.top && (r.right - r.left) < 20000 && (r.bottom - r.top) < 20000) {
          clean.push({ left: +r.left, top: +r.top, right: +r.right, bottom: +r.bottom });
        }
      }
      sphereRects = clean;
      if (isFinite(d.w) && +d.w > 0) sphereW = +d.w;
      if (isFinite(d.h) && +d.h > 0) sphereH = +d.h;
      placeAnnounceCardIfNeeded();
    } catch (err) { /* malformed reporter messages are ignored */ }
  }

  /* ---------- lifecycle ---------- */
  function refresh() {
    fetchPosts().then(function (list) {
      posts = list;
      if (!posts.length) { hideCard(); return; }
      if (!built) buildCard();
      var topId = posts[0].id;
      if (topId !== lastTopId) { idx = 0; lastTopId = topId; }
      if (idx > posts.length - 1) idx = 0;
      if (isDismissed()) { hideCard(); return; }
      renderCurrent();
      if (card.classList.contains('cmc-announce-hidden')) placeAnnounceCard();
      else window.requestAnimationFrame(placeAnnounceCardIfNeeded);
    }).catch(function () { /* announcements board still works; card stays hidden */ });
  }
  function init() {
    injectStyle();
    refresh();
    window.setInterval(refresh, REFRESH_MS);
    window.setInterval(function () {
      if (posts.length > 1 && !paused && !document.hidden) {
        idx = (idx + 1) % posts.length;
        renderCurrent();
        window.requestAnimationFrame(placeAnnounceCardIfNeeded);
      }
    }, ROTATE_MS);
    window.setInterval(function () {
      if (!announceHomeActive() || !announceFrameRect()) {
        if (card && !card.classList.contains('cmc-announce-hidden')) hideCard();
        return;
      }
      if (card && posts.length && !isDismissed() && card.classList.contains('cmc-announce-hidden')) placeAnnounceCard();
      else placeAnnounceCardIfNeeded();
    }, WATCH_MS);
    window.addEventListener('resize', function () { placeAnnounceCard(); });
    window.addEventListener('message', onAnnounceMessage);
    window.addEventListener('storage', function (e) {
      if (e.key === LANG_KEY || e.key === null) applyCardLanguage();
    });
    window.addEventListener('cmc-lang-change', applyCardLanguage);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && Date.now() - lastFetch > 60000) refresh();
    });
    window.addEventListener('focus', function () {
      if (Date.now() - lastFetch > 60000) refresh();
    });
    try {
      if (window.MutationObserver && document.body) {
        var queued = false;
        new MutationObserver(function () {
          if (queued) return;
          queued = true;
          window.requestAnimationFrame(function () {
            queued = false;
            if (!announceHomeActive()) {
              if (card && !card.classList.contains('cmc-announce-hidden')) hideCard();
              return;
            }
            placeAnnounceCardIfNeeded();
          });
        }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'data-route'] });
      }
    } catch (e) { /* observation is best-effort; the sweep still runs */ }
  }
  init();
})();
