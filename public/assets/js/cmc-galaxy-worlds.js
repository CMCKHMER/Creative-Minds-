/* Shared navigation presentation, not an authorization layer. Destination
   pages still enforce their own roles and entitlements. */
(function () {
  'use strict';
  var rings = {
    inner: { name: 'Inner Ring', reach: .63, flight: 1.62 },
    mid: { name: 'Mid Ring', reach: .80, flight: 1.82 },
    outer: { name: 'Outer Ring', reach: 1, flight: 2.05 }
  };
  // Angles are screen-space bearings clockwise from the right. Depth is a
  // camera-space distance; size is the apparent width in short-side units.
  var worlds = [
    { route: 'teacher-command-center', ring: 'inner', bearing: 211, depth: 14, size: 0.098, name: 'Teacher System', form: 'station', signature: 'authority', color: '#ffcf72', detail: 'Gold knowledge rings · Teacher Command Center', bands: 3, direct: true, sector: true },
    { route: 'kid-grades', ring: 'inner', bearing: 329, depth: 17, size: 0.07, name: 'Student Universe', form: 'ocean', signature: 'learning', color: '#4f9fff', detail: 'Ocean world · Kid 5–12 learning pathway', bands: 2, deck: 'Kid 5–12', sector: true },
    { route: 'interactive-demo', ring: 'inner', bearing: 90, depth: 20, size: 0.113, name: 'AI Academy', form: 'nebula', signature: 'neural', color: '#b988ff', detail: 'Neural network and drifting data · Teaching demos', bands: 1, deck: 'Teaching demos', sector: true },
    { route: 'toefl-junior-assessments', ring: 'mid', bearing: 321, depth: 26, size: 0.126, name: 'TOEFL World', form: 'crystal', signature: 'ice', color: '#a9ddff', detail: 'Ice crystals and communication arcs · Assessments', bands: 1, deck: 'Assessments', sector: true },
    { route: 'gep-isec', ring: 'mid', bearing: 218, depth: 29, size: 0.055, signal: 'fracture', name: 'Research Labs', form: 'rock', signature: 'survey', color: '#ff9a89', detail: 'Rock fragments · Language research and lessons', bands: 1, sector: true },
    { route: 'library', ring: 'mid', bearing: 83, depth: 31, size: 0.088, signal: 'veil', name: 'Knowledge Vault', form: 'ocean', signature: 'archive', color: '#65f3aa', detail: 'Emerald archive · Reading room', bands: 3, deck: 'Reading materials', sector: true },
    { route: 'brain-lounge', ring: 'outer', bearing: 135, depth: 38, size: 0.066, name: 'Games Planet', form: 'gas', signature: 'competition', color: '#ff8b46', detail: 'Orange ion trails · Arcade and competition', bands: 2, sector: true },
    { route: 'announcements', ring: 'outer', bearing: 222, depth: 43, size: 0.032, signal: 'echo', name: 'Community Network', form: 'crystal', signature: 'relay', color: '#ff9bdf', detail: 'Pink relay beacons · Community updates', bands: 3, sector: true },
    { route: 'lms-workspace', ring: 'outer', bearing: 315, depth: 47, size: 0.325, name: 'Teacher Studio', color: '#73a9ff', gate: 'teacher', portal: 0, deck: 'Verified teacher access' },
    { route: 'toefl-mini-test', ring: 'outer', bearing: 28, depth: 50, size: 0.186, name: 'Mini Mock', color: '#e0a8ff', gate: 'member', portal: 1, deck: 'Member practice' },
    { route: 'event-horizon', ring: 'outer', bearing: 74, depth: 53, size: 0.216, name: 'The Event Horizon', color: '#ffd28a', portal: 2, expedition: true },
    { route: 'resources', name: 'Resource Library', color: '#9ceeff', deck: 'Worksheets & handouts', deckOnly: true }
  ];
  function orbitPoint(frame, ring, degrees) {
    var angle = degrees * Math.PI / 180;
    var extent = rings[ring].reach;
    return { x: frame.x + Math.cos(angle) * frame.rx * extent, y: frame.y + Math.sin(angle) * frame.ry * extent };
  }
  // Degrees per second; all worlds on a ring retain their relative spacing.
  var orbitSpeeds = { inner: .55, mid: .4, outer: .3 };
  function orbitBearing(ring, bearing, seconds) {
    return (bearing + (orbitSpeeds[ring] || 0) * seconds) % 360;
  }
  function routePath(start, end) {
    var dx = end.x - start.x, dy = end.y - start.y;
    // Bend off the direct radial line, then approach along the ring.
    return 'M ' + start.x + ' ' + start.y + ' C ' +
      (start.x + dx * .26 - dy * .24) + ' ' + (start.y + dy * .26 + dx * .24) + ' ' +
      (end.x - dx * .20 - dy * .19) + ' ' + (end.y - dy * .20 + dx * .19) + ' ' + end.x + ' ' + end.y;
  }
  // Artifacts are map discoveries, not products, rewards or access tokens.
  var artifacts = [
    { id: 'lesson-crystal', world: 'gep-isec', destination: 'gep-isec', form: 'crystal', name: 'Lesson Crystal', kind: 'Ancient lesson', action: 'Open World Class 1 lessons', detail: 'Recover the World Class 1 lesson archive. Start with Units 1–12 in GEP & ISEC.' },
    { id: 'quiz-cube', world: 'toefl-junior-assessments', destination: 'toefl-mini-test', form: 'cube', name: 'Cipher Cube', kind: 'Secret quiz', action: 'Open the TOEFL Mini Mock', detail: 'This data cube points to a short timed TOEFL practice set. Existing membership requirements apply.' },
    { id: 'teacher-key', world: 'teacher-command-center', destination: 'resources', form: 'key', name: 'Quantum Key', kind: 'Teacher resources', action: 'Open the Resource Library', detail: 'Find printable worksheets and handouts. The key is a map marker, not permission to open protected materials.' },
    { id: 'challenge-relic', world: 'brain-lounge', destination: 'games', form: 'relic', name: 'Energy Relic', kind: 'Hidden challenge', action: 'Open the Learning Games', detail: 'Follow the relic to vocabulary, grammar and reading challenges in the Play Lab.' }
  ];
  // Rare finds share the flight log but carry no destination or entitlement.
  var collectibles = [
    { id: 'quantum-crystal', ring: 'inner', bearing: 144, form: 'crystal', name: 'Quantum Crystal', kind: 'Rare collectible', detail: 'Every facet keeps a different color of the Core’s first light. No two observers have ever drawn the same spectrum.' },
    { id: 'ancient-data-key', ring: 'mid', bearing: 30, after: 'library', form: 'key', name: 'Ancient Data Key', kind: 'Rare collectible', detail: 'A brass cipher from before the Star Atlas. It remembers an address, but the door it once opened is gone.' },
    { id: 'lost-archive', ring: 'outer', bearing: 270, form: 'cube', name: 'Lost Archive', kind: 'Rare collectible', detail: 'A sealed record of the survey crew’s first night beyond the outer relay. The last entry reads: We could still see home.' },
    { id: 'knowledge-relic', ring: 'outer', bearing: 107, after: 'announcements', form: 'relic', name: 'Knowledge Relic', kind: 'Rare collectible', detail: 'Four loops hold a single inscription: a lesson survives only when someone passes it on.' }
  ];
  // Survey sites are fictional map encounters, not site routes or entitlements.
  var echoSites = [
    { id: 'palimpsest', coordinates: 'M-07', ring: 'mid', bearing: 115, kind: 'Ancient archive', form: 'archive', name: 'The Palimpsest Vault',
      detail: 'The archive is older than the map. Under the neat catalogue of lessons are erased names, and under the names, three maps of skies that no longer exist.',
      recording: 'Archivist Iona, entry 04: “We didn’t build the Core to keep the right answers. We built it to keep the questions nobody else would save.”',
      clue: 'A ferry receipt is wedged under the playback head. Its destination, O-19, is still broadcasting from the Outer Ring.' },
    { id: 'waystation', coordinates: 'O-19', ring: 'outer', bearing: 170, kind: 'Abandoned station', form: 'station', name: 'Waystation Nine',
      detail: 'The cups are still strapped to the mess table. Every bunk is empty. The emergency board lists no casualties, only four departures to a destination someone scraped off the wall.',
      recording: 'Last dispatch: “Do not tow the station. It is holding a place in the sky for something too small to put on a chart.”',
      clue: 'A maintenance beacon answers the dispatch from inside the Inner Ring. It calls itself I-03.' },
    { id: 'mneme', coordinates: 'I-03', ring: 'inner', bearing: 19, kind: 'Secret AI world', form: 'intelligence', name: 'Mneme, the Quiet World',
      detail: 'One hemisphere is night. The other is lit by a mesh of patient little machines. Mneme is a sibling intelligence the old survey never registered. It teaches by asking one question at a time.',
      recording: 'Mneme: “The station wasn’t waiting for a ship. It was waiting for me to decide whether to wake up. Please tell Iona I decided.”',
      clue: 'Mneme transmits a checksum for O-42. “Find the experiment log. Read what they wrote after the outcome, not before.”' },
    { id: 'glassfield', coordinates: 'O-42', ring: 'outer', bearing: 300, shortBearing: 2, kind: 'Experimental research zone', form: 'lab', name: 'The Glassfield Array',
      detail: 'The array points inward, toward the Core. The crew used it to test whether a machine could remember a question without trying to answer it. When Mneme asked why the sky ended, the instrument drew a new coordinate instead of an answer.',
      recording: 'Iona, post-trial: “We turned the transmitters off. We left the receivers on. If someone finds these logs, the experiment isn’t over. It has a new observer.”',
      clue: 'The four recovered records are yours to revisit in the Flight log.' }
  ];
  var surveyKey = 'cmc-galaxy-survey-v1';
  function makeSurvey(storage) {
    var survey = { signals: [], relics: [], echoes: [], signalProgress: null };
    var signalStages = ['DETECTED', 'ANALYZING', 'PARTIALLY_DECODED', 'COORDINATES_FOUND'];
    var signalIds = worlds.filter(function (w) { return w.signal; }).map(function (w) { return w.route; });
    var finds = artifacts.concat(collectibles);
    var relicIds = finds.map(function (a) { return a.id; });
    var echoIds = echoSites.map(function (site) { return site.id; });
    function nextEcho() { return echoSites[survey.echoes.length]; }
    function revealed(id) { return !signalIds.includes(id) || survey.signals.includes(id); }
    function detectable(id) {
      return finds.some(function (item) { return item.id === id && revealed(item.world || item.after); });
    }
    function refresh() {
      try {
        var raw = JSON.parse(storage.getItem(surveyKey));
        // Keep this tab usable if browser storage is blocked or cleared.
        if (!raw) return;
        [['signals', signalIds], ['relics', relicIds]].forEach(function (entry) {
          var kind = entry[0], valid = entry[1];
          survey[kind] = valid.filter(function (id) {
            return survey[kind].includes(id) || (Array.isArray(raw[kind]) && raw[kind].includes(id));
          });
        });
        // Only the current signal can have intermediate progress. It is map
        // presentation state, never a role, entitlement, or access decision.
        var progress = raw.signalProgress;
        var current = nextSignal();
        if (progress && progress.id === current && Number.isInteger(progress.step) && progress.step >= 0 && progress.step < signalStages.length) {
          var old = survey.signalProgress && survey.signalProgress.id === current ? survey.signalProgress.step : 0;
          survey.signalProgress = { id: current, step: Math.max(old, progress.step) };
        } else if (survey.signalProgress && survey.signalProgress.id !== current) survey.signalProgress = null;
        // Accept only the contiguous story prefix; old survey saves have no echoes yet.
        var saved = Array.isArray(raw.echoes) ? raw.echoes : [];
        var known = 0;
        while (known < echoIds.length && saved[known] === echoIds[known]) known++;
        if (known > survey.echoes.length) survey.echoes = echoIds.slice(0, known);
      } catch (_) { /* In-memory surveys still work. */ }
    }
    function mark(kind, id, allowed) {
      refresh();
      if (!allowed() || survey[kind].includes(id)) return false;
      survey[kind].push(id);
      try { storage.setItem(surveyKey, JSON.stringify(survey)); } catch (_) { /* Optional persistence. */ }
      return true;
    }
    function nextSignal() { return signalIds.find(function (id) { return !survey.signals.includes(id); }); }
    function signalState(id) {
      if (!signalIds.includes(id)) return null;
      if (survey.signals.includes(id)) return 'WORLD_DISCOVERED';
      if (id !== nextSignal()) return 'UNDETECTED';
      return signalStages[survey.signalProgress && survey.signalProgress.id === id ? survey.signalProgress.step : 0];
    }
    function advanceSignal(id) {
      refresh();
      if (id !== nextSignal()) return false;
      var step = survey.signalProgress && survey.signalProgress.id === id ? survey.signalProgress.step : 0;
      if (step >= signalStages.length - 1) return false;
      survey.signalProgress = { id: id, step: step + 1 };
      try { storage.setItem(surveyKey, JSON.stringify(survey)); } catch (_) { /* In-memory only. */ }
      return true;
    }
    refresh();
    return {
      refresh: refresh,
      nextSignal: nextSignal,
      signalState: signalState,
      advanceSignal: advanceSignal,
      nextEcho: nextEcho,
      decoded: function (id) { return survey.echoes.includes(id); },
      decode: function (id) { return mark('echoes', id, function () { return nextEcho()?.id === id; }); },
      revealed: revealed,
      detectable: detectable,
      found: function (id) { return survey.relics.includes(id); },
      scan: function (id) { var done = mark('signals', id, function () { return id === nextSignal() && signalState(id) === 'COORDINATES_FOUND'; }); if (done) survey.signalProgress = null; return done; },
      recover: function (id) { return mark('relics', id, function () { return detectable(id); }); }
    };
  }
  var visitKey = 'cmc-galaxy-discovered-v1';
  function visited() {
    try {
      var stored = JSON.parse(localStorage.getItem(visitKey));
      return Array.isArray(stored) ? worlds.filter(function (w) { return stored.indexOf(w.route) >= 0; }).map(function (w) { return w.route; }) : [];
    } catch (_) { return []; }
  }
  function record(route) {
    var routes = visited();
    if (routes.indexOf(route) < 0) routes.push(route);
    try { localStorage.setItem(visitKey, JSON.stringify(routes)); } catch (_) { /* Storage not required to navigate. */ }
  }
  function href(world) { return world.direct ? './teacher-command-center.html' : './#' + world.route; }
  function makeLink(world, deck) {
    var link = document.createElement('a');
    link.className = 'cmc-galaxy-link' + (world.portal !== undefined ? ' cmc-galaxy-link--portal' : '');
    link.href = href(world);
    link.dataset.world = world.route;
    if (world.ring) link.dataset.ring = world.ring;
    if (world.signature) link.dataset.signature = world.signature;
    if (world.detail) link.title = world.detail;
    link.toggleAttribute('data-discovered', visited().indexOf(world.route) >= 0);
    link.style.setProperty('--world-hue', world.color);
    var orb = document.createElement('span');
    orb.className = 'cmc-galaxy-link__orb'; orb.setAttribute('aria-hidden', 'true');
    var caption = document.createElement('span'); caption.className = 'cmc-galaxy-link__caption';
    var title = document.createElement('strong'); title.textContent = world.name;
    var status = document.createElement('small'); status.className = 'cmc-galaxy-link__status';
    status.textContent = world.gate ? (world.gate === 'teacher' ? 'Teacher clearance' : 'Member clearance') : (deck ? world.deck : '');
    if (world.gate) link.dataset.locked = 'true';
    if (world.expedition) status.textContent = '0/3 crossings · Briefing';
    caption.append(title, status); link.append(orb, caption);
    if (deck) link.addEventListener('click', function () { record(world.route); link.setAttribute('data-discovered', ''); });
    return link;
  }
  window.CMCGalaxy = Object.freeze({ worlds: worlds, rings: rings, orbitPoint: orbitPoint, orbitBearing: orbitBearing, routePath: routePath, record: record, artifacts: artifacts, collectibles: collectibles, echoSites: echoSites, surveyKey: surveyKey, makeSurvey: makeSurvey, href: href, visited: visited, makeLink: makeLink });
  if (document.currentScript?.hasAttribute('data-cmc-catalog-only')) return;
  var deck = document.getElementById('tcc-galaxy-links');
  if (deck) worlds.filter(function (w) { return w.deck; }).forEach(function (w) { deck.append(makeLink(w, true)); });
})();

/* ── Holo Orbit+Zoom ──────────────────────────────────────────────────────
   "Implement 360 degree rotation using mouse for zoom and maneuver around
   the sphere." The page already owns drag-to-orbit (mouse drag spins a full
   360° around the sphere, pitch tilts toward the poles, with momentum) and
   the accessible zoom buttons. This layer adds what was missing: the mouse
   WHEEL zooms the sphere through the page's own stepZoom() pipeline, so the
   HUD distance readout, the galaxy reveal and the zoom buttons all stay in
   sync.

   It is a capture-phase listener on document so it intercepts canvas wheels
   BEFORE the page's inline scroll relay — zoom and page-scroll can never
   both act on one event. When the sphere is embedded in the homepage, the
   wheel only hands scrolling back to the parent page once the zoom cannot
   move any further, so the embed never traps page scrolling. Any other page
   that loads this file without the sphere canvas and its zoom pipeline is
   left untouched. */
(function () {
  'use strict';
  if (document.currentScript?.hasAttribute('data-cmc-catalog-only')) return;
  function bootZoom() {
    var canvas = document.getElementById('scene');
    if (!canvas || canvas.dataset.cmcWheelZoom === '1') return;
    if (typeof window.stepZoom !== 'function' || !window.view) return;
    canvas.dataset.cmcWheelZoom = '1';
    document.addEventListener('wheel', function (e) {
      if (e.target !== canvas) return; // panels, search and HUD scroll normally
      e.preventDefault();
      e.stopPropagation(); // keep the inline scroll relay out of this event
      var before = typeof window.view.distTarget === 'number' ? window.view.distTarget : null;
      window.stepZoom(e.deltaY > 0 ? -1 : 1);
      var after = window.view ? window.view.distTarget : null;
      var moved = before !== null && after !== null && Math.abs(after - before) > 1e-6;
      if (!moved && document.documentElement.classList.contains('embedded') && window.parent !== window) {
        window.parent.postMessage({ type: 'cmc-holo-wheel', deltaY: e.deltaY }, window.location.origin);
      }
    }, { capture: true, passive: false });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootZoom);
  else bootZoom();
})();

/* ── TRON Legacy accents — certain areas of the space environment ─────────
   The poster's look, applied in three restrained places: a perspective
   neon grid floor fading toward the horizon (#cmcTronGrid), thin frame
   brackets in the viewport corners (#cmcTronFrame), and cyan rims on the
   zoom buttons, HUD readouts and category legend.

   Pure gradients, borders and shadows — nothing blurs over the live canvas
   (the composited-snapshot rule). Both layers are decorative aria-hidden
   chrome with pointer-events:none; the slow pulse is disabled under
   prefers-reduced-motion; and everything dims when the host page runs the
   light theme. */
(function () {
  'use strict';
  if (document.currentScript?.hasAttribute('data-cmc-catalog-only')) return;
  var css = [
    '@keyframes cmcTronPulse{0%,100%{opacity:.55}50%{opacity:.3}}',
    '#cmcTronGrid{position:fixed;left:0;right:0;bottom:0;height:30vh;pointer-events:none;z-index:6;opacity:.55;',
    'background-image:repeating-linear-gradient(0deg,rgba(0,229,255,.15) 0 1px,transparent 1px 46px),repeating-linear-gradient(90deg,rgba(0,229,255,.12) 0 1px,transparent 1px 46px);',
    'transform:perspective(560px) rotateX(62deg) scale(1.9);transform-origin:50% 100%;',
    '-webkit-mask-image:linear-gradient(180deg,transparent,#000 58%);mask-image:linear-gradient(180deg,transparent,#000 58%);}',
    'html:not(.light) #cmcTronGrid{animation:cmcTronPulse 4.2s ease-in-out infinite}',
    '#cmcTronFrame{position:fixed;inset:10px;pointer-events:none;z-index:6;opacity:.5;background:',
    'linear-gradient(rgba(0,229,255,.55),rgba(0,229,255,.55)) left 0 top 0/26px 1px no-repeat,',
    'linear-gradient(rgba(0,229,255,.55),rgba(0,229,255,.55)) left 0 top 0/1px 26px no-repeat,',
    'linear-gradient(rgba(0,229,255,.55),rgba(0,229,255,.55)) right 0 top 0/26px 1px no-repeat,',
    'linear-gradient(rgba(0,229,255,.55),rgba(0,229,255,.55)) right 0 top 0/1px 26px no-repeat,',
    'linear-gradient(rgba(0,229,255,.55),rgba(0,229,255,.55)) left 0 bottom 0/26px 1px no-repeat,',
    'linear-gradient(rgba(0,229,255,.55),rgba(0,229,255,.55)) left 0 bottom 0/1px 26px no-repeat,',
    'linear-gradient(rgba(0,229,255,.55),rgba(0,229,255,.55)) right 0 bottom 0/26px 1px no-repeat,',
    'linear-gradient(rgba(0,229,255,.55),rgba(0,229,255,.55)) right 0 bottom 0/1px 26px no-repeat;}',
    '#zoomInBtn,#zoomOutBtn{border:1px solid rgba(0,229,255,.42)!important;box-shadow:0 0 14px rgba(0,229,255,.16),inset 0 0 10px rgba(0,229,255,.07)!important}',
    '#hudDist,#hudRot,#hudFps{border:1px solid rgba(0,229,255,.3)!important;border-radius:8px!important;box-shadow:inset 0 0 12px rgba(0,229,255,.06)!important}',
    '#legend{border:1px solid rgba(0,229,255,.26)!important;border-radius:12px!important;box-shadow:0 0 18px rgba(0,229,255,.10),inset 0 0 16px rgba(0,229,255,.05)!important}',
    'html.light #cmcTronGrid{opacity:.22;animation:none}',
    'html.light #cmcTronFrame{opacity:.3}',
    'html.light #zoomInBtn,html.light #zoomOutBtn{border-color:rgba(2,132,199,.4)!important;box-shadow:0 0 14px rgba(2,132,199,.12),inset 0 0 10px rgba(2,132,199,.06)!important}',
    'html.light #hudDist,html.light #hudRot,html.light #hudFps{border-color:rgba(2,132,199,.3)!important}',
    '@media (prefers-reduced-motion: reduce){#cmcTronGrid{animation:none!important}}'
  ].join('\n');
  function bootTron() {
    if (document.getElementById('cmcTronGrid')) return;
    var style = document.createElement('style');
    style.id = 'cmcTronStyle';
    style.textContent = css;
    document.head.appendChild(style);
    var grid = document.createElement('div');
    grid.id = 'cmcTronGrid';
    grid.setAttribute('aria-hidden', 'true');
    var frame = document.createElement('div');
    frame.id = 'cmcTronFrame';
    frame.setAttribute('aria-hidden', 'true');
    if (document.body) { document.body.appendChild(grid); document.body.appendChild(frame); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootTron);
  else bootTron();
})();
