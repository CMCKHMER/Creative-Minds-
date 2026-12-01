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
  var surveyKey = 'cmc-galaxy-survey-v1';
  function makeSurvey(storage) {
    var survey = { signals: [], relics: [] };
    var signalIds = worlds.filter(function (w) { return w.signal; }).map(function (w) { return w.route; });
    var relicIds = artifacts.map(function (a) { return a.id; });
    function revealed(id) { return !signalIds.includes(id) || survey.signals.includes(id); }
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
    refresh();
    return {
      refresh: refresh,
      nextSignal: nextSignal,
      revealed: revealed,
      found: function (id) { return survey.relics.includes(id); },
      scan: function (id) { return mark('signals', id, function () { return id === nextSignal(); }); },
      recover: function (id) { return mark('relics', id, function () { return artifacts.some(function (artifact) { return artifact.id === id && revealed(artifact.world); }); }); }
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
  window.CMCGalaxy = Object.freeze({ worlds: worlds, rings: rings, orbitPoint: orbitPoint, routePath: routePath, record: record, artifacts: artifacts, surveyKey: surveyKey, makeSurvey: makeSurvey, href: href, visited: visited, makeLink: makeLink });
  var deck = document.getElementById('tcc-galaxy-links');
  if (deck) worlds.filter(function (w) { return w.deck; }).forEach(function (w) { deck.append(makeLink(w, true)); });
})();
