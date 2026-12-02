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

  // Wording only. Each reason is chosen by application policy. This table has
  // no routes, action handlers, score inputs, or write capabilities.
  var explanations = {
    'active-task': 'A practice activity is still open. Pick it up where you left off.',
    'missed-items': 'Your recorded attempt has items to revisit. Go over this practice before moving on.',
    'recent-practice': 'This follows your recent practice. Try another short round while it is fresh.',
    'preferred-practice': 'You have returned to this kind of practice before. Another round is ready.',
    'requested-practice': 'A practice route matches your request. Choose one skill to focus on.',
    'related-world': 'This destination connects to activity or interests already on your chart.',
    'requested-route': 'This destination matches what you asked for.',
    'expedition-briefing': 'Check the next crossing requirements before setting out.',
    'requested-creation': 'The Studio is ready. Start with the resource you need for your next lesson.',
    'clearance-required': 'Clearance is required. You can review the existing access requirements.',
    'available-signal': 'An uncharted signal is detectable. Open the map to locate it.'
  };
  function explain(reason) {
    return Object.prototype.hasOwnProperty.call(explanations, reason) ? explanations[reason] : undefined;
  }

  function resolve(destination, state, reason) {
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
        action: 'Open expedition briefing', suggestion: verified && count === 3 ? undefined : reason === 'expedition-briefing' ? explain(reason) : undefined
      };
    }
    var lines = Object.prototype.hasOwnProperty.call(transmissions, destination.route) && transmissions[destination.route];
    return {
      status: state.charted ? 'Sector charted' : 'Route ready', message: lines || name + ' located. The route is ready.',
      action: 'Enter ' + name, suggestion: explain(reason)
    };
  }

  root.CMCCoreDialogue = Object.freeze({ resolve: resolve, explain: explain });
})(window);
