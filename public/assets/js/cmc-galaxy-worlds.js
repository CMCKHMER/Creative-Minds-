/* Shared navigation presentation, not an authorization layer. Destination
   pages still enforce their own roles and entitlements. */
(function () {
  'use strict';
  var worlds = [
    { route: 'teacher-command-center', name: 'Teacher System', form: 'station', color: '#9bd9ff', depth: 18, radius: .073, wide: [-.48,.48], narrow: [-.61,.56], bands: 3, direct: true, sector: true },
    { route: 'kid-grades', name: 'Student Universe', form: 'ocean', color: '#4f9fff', depth: 22, radius: .084, wide: [.43,.41], narrow: [.61,.51], bands: 2, deck: 'Kid 5–12', sector: true },
    { route: 'interactive-demo', name: 'AI Academy', form: 'nebula', color: '#b988ff', depth: 25, radius: .123, wide: [-.76,.17], narrow: [-.63,.22], bands: 1, deck: 'Teaching demos', sector: true },
    { route: 'toefl-junior-assessments', name: 'TOEFL World', form: 'crystal', color: '#3ff0ff', depth: 12, radius: .096, wide: [.73,.13], narrow: [.63,.17], bands: 1, deck: 'Assessments', sector: true },
    { route: 'gep-isec', name: 'Research Labs', form: 'rock', color: '#ff9a89', depth: 27, radius: .081, wide: [-.75,-.18], narrow: [-.62,-.15], bands: 1, sector: true },
    { route: 'library', name: 'Knowledge Vault', form: 'ocean', color: '#65f3aa', depth: 17, radius: .078, wide: [.76,-.21], narrow: [.62,-.20], bands: 3, deck: 'Reading materials', sector: true },
    { route: 'brain-lounge', name: 'Games Planet', form: 'gas', color: '#ffcf75', depth: 14, radius: .091, wide: [-.41,-.47], narrow: [-.64,-.52], bands: 2, sector: true },
    { route: 'announcements', name: 'Community Network', form: 'crystal', color: '#ff9bdf', depth: 24, radius: .073, wide: [.38,-.50], narrow: [.63,-.53], bands: 3, sector: true },
    { route: 'lms-workspace', name: 'Teacher Studio', color: '#73a9ff', gate: 'teacher', portal: 0, deck: 'Verified teacher access' },
    { route: 'toefl-mini-test', name: 'Mini Mock', color: '#e0a8ff', gate: 'member', portal: 1, deck: 'Member practice' },
    { route: 'resources', name: 'Resource Library', color: '#9ceeff', deck: 'Worksheets & handouts', deckOnly: true }
  ];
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
    link.toggleAttribute('data-discovered', visited().indexOf(world.route) >= 0);
    link.style.setProperty('--world-hue', world.color);
    var orb = document.createElement('span');
    orb.className = 'cmc-galaxy-link__orb'; orb.setAttribute('aria-hidden', 'true');
    var caption = document.createElement('span'); caption.className = 'cmc-galaxy-link__caption';
    var title = document.createElement('strong'); title.textContent = world.name;
    var status = document.createElement('small'); status.className = 'cmc-galaxy-link__status';
    status.textContent = world.gate ? (world.gate === 'teacher' ? 'Teacher clearance' : 'Member clearance') : (deck ? world.deck : '');
    if (world.gate) link.dataset.locked = 'true';
    caption.append(title, status); link.append(orb, caption);
    link.addEventListener('click', function () { record(world.route); link.setAttribute('data-discovered', ''); });
    return link;
  }
  window.CMCGalaxy = Object.freeze({ worlds: worlds, visited: visited, makeLink: makeLink });
  var deck = document.getElementById('tcc-galaxy-links');
  if (deck) worlds.filter(function (w) { return w.deck; }).forEach(function (w) { deck.append(makeLink(w, true)); });
})();
