/* Shared navigation presentation, not an authorization layer. Destination
   pages still enforce their own roles and entitlements. */
(function () {
  'use strict';
  var worlds = [
    { route: 'toefl-junior-assessments', name: 'Tests & Practice', color: '#3ff0ff', depth: 12, radius: .104, wide: [-.47,.33], narrow: [-.61,.31], bands: 1, deck: 'Assessments' },
    { route: 'library', name: 'Reading Room', color: '#65f3aa', depth: 17, radius: .083, wide: [.43,.31], narrow: [.63,.31], bands: 3, deck: 'Reading materials' },
    { route: 'interactive-demo', name: 'AI Tools', color: '#b988ff', depth: 25, radius: .063, wide: [-.79,-.01], narrow: [-.68,-.07], bands: 1, deck: 'Teaching demos' },
    { route: 'resources', name: 'Resource Library', color: '#9ceeff', depth: 19, radius: .065, wide: [.81,-.04], narrow: [.69,-.08], bands: 0, deck: 'Worksheets & handouts' },
    { route: 'kid-grades', name: 'Learning Path', color: '#ff8a9e', depth: 22, radius: .066, wide: [-.44,-.31], narrow: [-.57,-.36], bands: 2, deck: 'Kid 5–12' },
    { route: 'brain-lounge', name: 'Brain Lounge', color: '#ffcf75', depth: 14, radius: .082, wide: [.44,-.32], narrow: [.58,-.36], bands: 2 },
    { route: 'lms-workspace', name: 'Teacher Studio', color: '#73a9ff', gate: 'teacher', portal: 0, deck: 'Verified teacher access' },
    { route: 'toefl-mini-test', name: 'Mini Mock', color: '#e0a8ff', gate: 'member', portal: 1, deck: 'Member practice' },
    { route: 'teacher-command-center', name: 'Teacher Command', color: '#c4f4ff', depth: 20, radius: .057, wide: [.33,.63], narrow: [.58,.64], bands: 2, direct: true }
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
