/* Render-independent Core voice. Reads presentation facts, never sets access. */
(function (root) {
  'use strict';
  var transmissions = {
    'toefl-junior-assessments': 'TOEFL World contains assessment packs. Choose a resource to explore.',
    'kid-grades': 'Student Universe located. Choose your grade to find its learning materials.',
    'teacher-command-center': 'Teacher System located. The command bridge is ready to receive you.',
    'lms-workspace': 'Teacher clearance confirmed. The Studio is ready.',
    'interactive-demo': 'AI Academy contains teaching demos. The previews do not save work or call an AI service.',
    'brain-lounge': 'Games Planet located. Its challenges are ready to explore.',
    'gep-isec': 'Research Labs located. Language lessons and practice materials are ahead.',
    'library': 'Knowledge Vault located. The reading room is ahead.',
    'announcements': 'Community Network located. Latest dispatches are available.',
    'toefl-mini-test': 'Member access confirmed. The timed practice set is available.'
  };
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
    var level = Object.prototype.hasOwnProperty.call(explanations, confidence) && explanations[confidence];
    return level && Object.prototype.hasOwnProperty.call(level, reason) ? level[reason] : undefined;
  }

  function resolve(destination, state) {
    var name = destination.name;
    if (state.mode === 'report') return { status: 'Sealed signal', message: 'Dark matter signature confirmed. This sector is sealed; no entry route is available.', action: 'View signal report' };
    if (state.mode === 'access') return {
      status: 'Clearance required',
      message: Object.prototype.hasOwnProperty.call(requirements, destination.gate) ? requirements[destination.gate] : 'Clearance has not been confirmed for this gateway.', action: 'View access'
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
    var lines = Object.prototype.hasOwnProperty.call(transmissions, destination.route) && transmissions[destination.route];
    return {
      status: state.charted ? 'Sector charted' : 'Route ready', message: lines || name + ' located. The route is ready.',
      action: 'Enter ' + name
    };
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
  function signal(state) { return Object.prototype.hasOwnProperty.call(signalCues, state) ? signalCues[state] : undefined; }
  root.CMCCoreDialogue = Object.freeze({ resolve: resolve, explain: explain, signal: signal });
})(window);
