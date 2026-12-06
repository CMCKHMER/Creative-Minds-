/* Render-independent Core voice. Reads presentation facts, never sets access.
 * Adapts automatically when the host posts live catalog snapshots via syncCatalog(). */
(function (root) {
  'use strict';
  var hasOwn = Object.prototype.hasOwnProperty;

  // Primary public route lines (concise, warm, and under 180 characters for speech).
  var transmissions = {
    'toefl-junior-assessments': 'TOEFL World contains assessment packs. Choose a resource to explore.',
    'toefl-ibt-mock': 'Full four-section TOEFL iBT mock test with audio, speaking recording, and timer.',
    'toefl-speaking-practice': 'Dedicated TOEFL speaking practice with timed prompts and local microphone checks.',
    'toefl-itp-planner': 'Teacher clearance confirmed. The eight-week TOEFL ITP study plan is ready.',
    'daily-assessment': 'Daily assessment records are ready in one workspace for day-by-day tracking.',
    'kid-grades': 'Student Universe is ready. Pick a grade from Kid 5 to 12 for worksheets and homework.',
    'teacher-command-center': 'Teacher System is open. The command bridge brings your classroom tools together.',
    'teacher-tools': 'Classroom tools are ready — dice roller, Wheel of Names, and quick timers.',
    'live-results': 'Live class results are ahead, showing scores and trends as students finish.',
    'lms-workspace': 'Teacher clearance confirmed. The Studio is ready.',
    'interactive-demo': 'AI Academy contains teaching demos. The previews do not save work or call an AI service.',
    'games': 'Learning games are ready — short interactive rounds for vocabulary, grammar, and reading.',
    'brain-lounge': 'The Brain Lounge is open with arcade challenges for memory, logic, and reflexes.',
    'gep-isec': 'Research Labs are ready with World Class 1 units and ISEC language practice.',
    'resources': 'Resource library is ahead with printable assignments, handouts, and teacher keys.',
    'library': 'The Reading room is open with classic readers, teacher guides, and interactive workbooks.',
    'announcements': 'Community Network is ahead with the latest pinned notices and dispatches.',
    'news': 'Cambodia education news is ready with daily headlines on schools and scholarships.',
    'features': 'Overview of every live tool and pathway across Creative Minds.',
    'toolkit': 'Take a quick look inside the materials ready to use today.',
    'whats-live': 'See which Creative Minds features are finished and which are on the roadmap.',
    'practice-notes': 'Notes on the classroom previews and activities available in this build.',
    'roi-calc': 'Estimate how many marking hours you can save each week.',
    'pricing': 'Clear breakdown of what is included today, with no hidden paid checkout.',
    'faq': 'Searchable answers to common questions about practice tests, privacy, and accounts.',
    'get-started': 'Request a verified teacher account to open class assignments and member practice.',
    'toefl-mini-test': 'Member access confirmed. The timed practice set is available.',
    'khmer-history': 'Khmer History Archive is open — explore Cambodia across five eras in 3D.',
    'khmer-time-archive': 'Step inside the five-era Khmer Time Archive with 3D monuments and relief maps.',
    'khmer-origins-lab': 'Origins Data Lab covers Tonle Sap flood pulses and ten prehistoric archaeological sites.',
    'angkor-wat-3d': 'Angkor Wat 3D is ready — inspect sandstone lotus towers, bas-reliefs, and devata carvings.',
    'phnom-penh-3d': 'Phnom Penh 3D maps seven historic Chaktomuk landmarks with time layers and a guided tour.',
    'wat-phnom-3d': 'Wat Phnom 3D brings Daun Penh’s 1372 hilltop sanctuary, Naga stairway, and Ponhea Yat stupa to life.',
    'independence-monument-3d': 'Independence Monument 3D showcases Vann Molyvann’s 1958 lotus stupa, 100 Nagas, and Victory Flame.',
    'cambodia-flag-3d': 'Watch the slow-motion 3D silk Cambodian flag with golden lighting and interactive orbit.',
    'cambodia-map-3d': 'Explore Cambodia in 3D relief with rivers, province borders, and historical date layers.'
  };

  // Natural conversational alternates used only on repeat clicks (state.visitCount > 1)
  // so the Sphere feels varied without losing determinism on first open.
  var alternateTransmissions = {
    'toefl-junior-assessments': [
      'Back at TOEFL World — ready-to-use speaking, listening, and writing packs wait inside.'
    ],
    'kid-grades': [
      'Student Universe again — pick any Kid 5 to 12 grade to jump right into its sheets.'
    ],
    'teacher-command-center': [
      'Your Teacher Command Center is standing by whenever you want to launch a workspace.'
    ],
    'brain-lounge': [
      'Ready for another round? The Brain Lounge arcade is open whenever you are.'
    ],
    'games': [
      'Back to Learning games — jump into quick rounds for vocabulary, grammar, or reading.'
    ],
    'gep-isec': [
      'Research Labs ahead — Units 1 through 12 of World Class 1 and ISEC drills are ready.'
    ],
    'library': [
      'Back at the Reading room — grab a graded reader, teacher guide, or companion workbook.'
    ],
    'announcements': [
      'Checking the Community Network — pinned announcements appear right at the top.'
    ],
    'khmer-history': [
      'Returning to the Khmer History Archive — five eras and seven interactive 3D exhibits.'
    ],
    'angkor-wat-3d': [
      'Back at Angkor Wat 3D — rotate the sandstone temple-mountain or switch sun lighting inside.'
    ],
    'cambodia-map-3d': [
      'Back at the 3D Spatial Map — scrub through dates from prehistoric horizons to today.'
    ]
  };

  // Routes whose enter line confirms private account/role clearance — never auto-spoken aloud.
  var gatedClearanceRoutes = {
    'lms-workspace': true,
    'toefl-mini-test': true,
    'toefl-itp-planner': true,
    'users-admin': true
  };

  // Dynamic public-only catalog synced from the host React application.
  var syncedRoutes = Object.create(null);
  var syncedHighlights = [];
  var syncedFreshUpdates = [];
  var syncedCounts = null;
  var syncedAnnouncementTitle = null;

  function clipLine(str, maxLen) {
    var limit = maxLen || 172;
    if (typeof str !== 'string') return '';
    var clean = str.replace(/\s+/g, ' ').trim();
    if (!clean || clean.length <= limit) return clean;
    var cut = clean.slice(0, limit - 1).replace(/\s+\S*$/, '');
    return /[.!?]$/.test(cut) ? cut : cut + '.';
  }

  function syncCatalog(payload) {
    if (!payload || typeof payload !== 'object') return false;
    var safeRouteRe = /^[a-z0-9][a-z0-9-]{0,60}$/;
    if (payload.routes && typeof payload.routes === 'object') {
      var nextRoutes = Object.create(null);
      var keys = Object.keys(payload.routes);
      for (var i = 0; i < keys.length && i < 120; i++) {
        var key = keys[i];
        if (!safeRouteRe.test(key) || key === 'users-admin' || hasOwn.call(gatedClearanceRoutes, key)) continue;
        var entry = payload.routes[key];
        if (!entry || typeof entry !== 'object') continue;
        var line = clipLine(entry.line, 172);
        var title = clipLine(entry.title, 72);
        if (line && title) nextRoutes[key] = Object.freeze({ title: title, line: line });
      }
      syncedRoutes = nextRoutes;
    }
    if (Array.isArray(payload.highlights)) {
      var nextHi = [];
      for (var j = 0; j < payload.highlights.length && j < 10; j++) {
        var h = payload.highlights[j];
        if (!h || typeof h !== 'object') continue;
        var hTitle = clipLine(h.title, 72);
        var hSummary = clipLine(h.summary, 110);
        if (hTitle) nextHi.push(Object.freeze({ title: hTitle, summary: hSummary, badge: clipLine(h.badge || '', 16), routeId: typeof h.routeId === 'string' && safeRouteRe.test(h.routeId) ? h.routeId : '' }));
      }
      syncedHighlights = nextHi;
    }
    if (Array.isArray(payload.freshUpdates)) {
      var nextFresh = [];
      for (var k = 0; k < payload.freshUpdates.length && k < 4; k++) {
        var f = clipLine(payload.freshUpdates[k], 64);
        if (f) nextFresh.push(f);
      }
      syncedFreshUpdates = nextFresh;
    }
    if (payload.counts && typeof payload.counts === 'object') {
      var c = payload.counts;
      var num = function (v) { return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0; };
      syncedCounts = Object.freeze({
        pages: num(c.pages),
        khmerExplorers: num(c.khmerExplorers),
        learningGames: num(c.learningGames),
        arcadeGames: num(c.arcadeGames),
        books: num(c.books),
        assessments: num(c.assessments),
        highlights: num(c.highlights),
        announcements: num(c.announcements)
      });
    }
    syncedAnnouncementTitle = typeof payload.announcementTitle === 'string' ? clipLine(payload.announcementTitle, 72) || null : null;
    return true;
  }

  var requirements = {
    teacher: 'This gateway requires verified teacher access.',
    member: 'This gateway requires a signed-in CMC account or active membership.',
    account: 'Sign in with a verified CMC account to open this practice.',
    planner: 'The planner requires a verified CMC teacher account.',
    admin: 'This route is reserved for CMC administrators.'
  };

  // Presentation only: reason and confidence are supplied by the decision engine.
  // Unknown combinations stay silent; language never selects or changes an action.
  var explanations = Object.freeze({
    LOW: Object.freeze({
      'no-evidence': "I don't currently have a strong activity to recommend here. You can explore this world manually.",
      'sealed': 'This signal has no available destination.',
      'selected-route': 'You selected this destination. This is not a personal recommendation.',
      'requested-practice': 'You selected this practice. This is not a personal recommendation.',
      'requested-creation': 'You selected the Studio. This is not a personal recommendation.',
      'available-signal': 'The map has detected a signal. Its destination is not yet charted.'
    }),
    MEDIUM: Object.freeze({
      'missed-items': 'Your latest recorded attempt included missed answers. Review may help.',
      'recent-practice': 'You recently completed this practice. You could continue here.',
      'preferred-practice': 'Your recorded activity points to this practice as an option.',
      'requested-practice': 'This practice matches your request.',
      'related-world': 'This destination has a connection to your current context or recorded activity.',
      'requested-route': 'This destination matches your request.',
      'selected-route': 'You selected this destination.',
      'clearance-required': 'I can show the access requirements, but I cannot grant entry.',
      'expedition-briefing': 'The briefing is available; the archive has separate requirements.',
      'requested-creation': 'The Studio matches your request.'
    }),
    HIGH: Object.freeze({
      'active-task': 'This activity is still open. You can continue where you are.',
      'preferred-practice': 'You have completed this activity more than once. Continuing is an option.'
    })
  });

  function explain(reason, confidence) {
    var level = hasOwn.call(explanations, confidence) && explanations[confidence];
    return level && hasOwn.call(level, reason) ? level[reason] : undefined;
  }

  function resolve(destination, state) {
    var name = destination.name;
    var route = destination.route;
    if (state.mode === 'report') return { status: 'Sealed signal', message: 'Dark matter signature confirmed. This sector is sealed; no entry route is available.', action: 'View signal report' };
    if (state.mode === 'access') return {
      status: 'Clearance required',
      message: hasOwn.call(requirements, destination.gate) ? requirements[destination.gate] : 'Clearance has not been confirmed for this gateway.',
      action: 'View access'
    };
    if (destination.expedition) {
      var count = state.crossings;
      var verified = Number.isInteger(count) && count >= 0 && count <= 3;
      return {
        status: verified && count === 3 ? 'Archive open' : 'Expedition briefing',
        message: verified && count === 3 ? 'All three crossings logged. The Last Light archive is open.'
          : verified ? count + ' of 3 crossings logged. The Last Light archive remains sealed.' : 'The expedition briefing is open. The archive requires three completed crossings.',
        action: 'Open expedition briefing'
      };
    }

    var visitCount = state && Number.isInteger(state.visitCount) && state.visitCount > 1 ? state.visitCount : 1;
    var message = hasOwn.call(transmissions, route) ? transmissions[route] : '';
    if (message && visitCount > 1 && hasOwn.call(alternateTransmissions, route)) {
      var pool = [message].concat(alternateTransmissions[route]);
      message = pool[(visitCount - 1) % pool.length];
    }
    // Automatically adapt to newly added public routes synced from SITE_PAGES / KHMER_SUBJECT_PAGES
    if (!message && route && syncedRoutes[route]) {
      message = syncedRoutes[route].line;
    }
    return {
      status: state.charted ? 'Sector charted' : 'Route ready',
      message: message || name + ' located. The route is ready.',
      action: 'Enter ' + name
    };
  }

  /** Confirms whether a rendered destination line is approved public catalog wording safe to voice aloud. */
  function isApprovedLine(route, text) {
    if (typeof route !== 'string' || typeof text !== 'string' || !text.trim() || text.length > 180) return false;
    if (hasOwn.call(gatedClearanceRoutes, route)) return false;
    var clean = text.trim();
    if (hasOwn.call(transmissions, route) && transmissions[route] === clean) return true;
    if (hasOwn.call(alternateTransmissions, route) && alternateTransmissions[route].indexOf(clean) >= 0) return true;
    if (syncedRoutes[route] && syncedRoutes[route].line === clean) return true;
    return false;
  }

  /** Natural 1-sentence intro when focusing a 3D category node on the home sphere. */
  function describeSection(section) {
    if (!section || typeof section !== 'object' || typeof section.name !== 'string') return '';
    var count = Array.isArray(section.modules) ? section.modules.length : 0;
    if (section.id === 'khmer') {
      var exp = syncedCounts && syncedCounts.khmerExplorers ? syncedCounts.khmerExplorers : (count || 7);
      return clipLine('Khmer History Archive — ' + exp + ' interactive 3D explorers covering five eras, Angkor Wat, Phnom Penh, and the 3D map.', 172);
    }
    if (section.id === 'programs' && syncedCounts && syncedCounts.books > 0) {
      return clipLine('Programs and Materials — Kid pathways, ' + syncedCounts.books + ' Reading room books, and ' + (syncedCounts.learningGames + syncedCounts.arcadeGames) + ' games ready to open.', 172);
    }
    if (section.id === 'news' && syncedAnnouncementTitle) {
      return clipLine('News and Updates — latest notice: ' + syncedAnnouncementTitle + '.', 172);
    }
    if (section.id === 'tests') {
      return clipLine('Tests and Practice — full TOEFL iBT mock, Junior assessments, study planner, and daily records.', 172);
    }
    if (section.id === 'classroom') {
      return clipLine('Teacher Command Center — classroom tools, live results, Creative Minds Studio, and interactive demos.', 172);
    }
    if (section.id === 'about') {
      return clipLine('About CMC — platform features, pricing overview, answers to common questions, and The Event Horizon.', 172);
    }
    var tag = typeof section.tag === 'string' && section.tag.trim() ? ' — ' + section.tag.trim() : '';
    var suffix = count > 0 ? ' with ' + count + ' destinations ready to explore.' : ' is ready to explore.';
    return clipLine(section.name.trim() + tag + suffix, 172);
  }

  /** Short spoken dispatch when new features were shipped since this visitor's last visit. */
  function describeFreshUpdate() {
    if (!syncedFreshUpdates.length) return null;
    if (syncedFreshUpdates.length === 1) {
      return clipLine('New since your last visit: ' + syncedFreshUpdates[0] + '.', 172);
    }
    return clipLine('New since your last visit: ' + syncedFreshUpdates[0] + ' and ' + syncedFreshUpdates[1] + '.', 172);
  }

  function getCatalogStats() {
    return syncedCounts ? Object.freeze({
      pages: syncedCounts.pages,
      khmerExplorers: syncedCounts.khmerExplorers,
      learningGames: syncedCounts.learningGames,
      arcadeGames: syncedCounts.arcadeGames,
      books: syncedCounts.books,
      assessments: syncedCounts.assessments,
      highlights: syncedCounts.highlights,
      announcements: syncedCounts.announcements,
      latestHighlight: syncedHighlights[0] ? syncedHighlights[0].title : null
    }) : null;
  }

  // State descriptions only: this function does not advance a survey or grant access.
  var signalCues = Object.freeze({
    UNDETECTED: { status: 'No signal detected', message: 'No transmission is currently detectable.', action: '' },
    DETECTED: { status: 'Unknown signal detected', message: 'Unknown transmission detected. Its source is not yet identified.', action: 'Analyze signal' },
    ANALYZING: { status: 'Analyzing signal', message: 'Analysis is underway. A pattern may exist beyond the mapped network.', action: 'Continue analysis' },
    PARTIALLY_DECODED: { status: 'Partially decoded', message: 'Part of the transmission is readable. The destination is still unknown.', action: 'Resolve coordinates' },
    COORDINATES_FOUND: { status: 'Coordinates found', message: 'Coordinates are ready to chart. Destination access remains subject to its own requirements.', action: 'Chart sector' },
    WORLD_DISCOVERED: { status: 'Sector discovered', message: 'Coordinates resolved. A new sector has been charted; destination access is checked separately.', action: '' },
    UNLOCKED: { status: 'Access confirmed', message: 'The application has confirmed access to this destination.', action: '' }
  });
  function signal(state) { return hasOwn.call(signalCues, state) ? signalCues[state] : undefined; }

  root.CMCCoreDialogue = Object.freeze({
    resolve: resolve,
    explain: explain,
    signal: signal,
    syncCatalog: syncCatalog,
    isApprovedLine: isApprovedLine,
    describeSection: describeSection,
    describeFreshUpdate: describeFreshUpdate,
    getCatalogStats: getCatalogStats
  });
})(window);
