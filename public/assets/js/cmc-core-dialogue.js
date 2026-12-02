/* Render-independent Core voice. Reads presentation facts, never sets access. */
(function (root) {
  'use strict';
  var transmissions = {
    'toefl-junior-assessments': 'TOEFL World located. Ready to continue your training?',
    'kid-grades': 'Student Universe located. Choose your grade to find its learning materials.',
    'teacher-command-center': 'Teacher System located. The command bridge is ready to receive you.',
    'lms-workspace': 'Teacher clearance confirmed. The Studio is ready.',
    'interactive-demo': 'AI Academy located. Explore the tools before bringing them into class.',
    'brain-lounge': 'Games Planet located. Its challenges are ready to explore.',
    'gep-isec': 'Research Labs located. Language lessons and practice materials are ahead.',
    'library': 'Knowledge Vault located. The reading room is ahead.',
    'announcements': 'Community Network located. Latest dispatches are available.',
    'toefl-mini-test': 'Member clearance confirmed. Ready for a timed practice set?'
  };
  var requirements = {
    teacher: 'This gateway requires verified teacher access.',
    member: 'This gateway requires a signed-in CMC account or active membership.',
    account: 'Sign in with a verified CMC account to open this practice.',
    planner: 'The planner requires a verified CMC teacher account.',
    admin: 'This route is reserved for CMC administrators.'
  };

  // Confidence changes wording only. It cannot change the selected action.
  function explain(reason, confidence) {
    if (confidence === 'LOW') return "I don't have enough activity yet to make a strong recommendation. Explore the universe and I'll gradually learn what helps you.";
    if (confidence === 'HIGH' && reason === 'active-task') return 'This activity is still open. Continuing here is your strongest next step.';
    if (confidence === 'HIGH' && reason === 'preferred-practice') {
      return "You've been working through this pathway. Continuing here is your strongest next step.";
    }
    if (confidence !== 'MEDIUM') return undefined;
    if (reason === 'missed-items') return 'Revisiting this practice may be useful before you move on.';
    if (reason === 'clearance-required') return 'I can show you the access requirements, but cannot grant entry.';
    return 'This may be a useful area to explore next.';
  }

  function resolve(destination, state) {
    var name = destination.name;
    if (state.mode === 'report') return { status: 'Sealed signal', message: 'Dark matter signature confirmed. This sector is sealed; no entry route is available.', action: 'View signal report' };
    if (state.mode === 'access') return {
      status: 'Clearance required',
      message: requirements[destination.gate] || 'Clearance has not been confirmed for this gateway.', action: 'View access'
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
