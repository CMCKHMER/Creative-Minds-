/* Render-independent Core voice. Reads presentation facts, never sets access. */
(function (root) {
  'use strict';
  var transmissions = {
    'toefl-junior-assessments': ['TOEFL World located. Ready to continue your training?', 'Choose one skill to focus on: speaking, listening, or writing.'],
    'kid-grades': ['Student Universe located. Choose your grade to find its learning materials.', 'Look for an assignment your teacher has already shared.'],
    'teacher-command-center': ['Teacher System located. The command bridge is ready to receive you.'],
    'lms-workspace': ['Teacher clearance confirmed. The Studio is ready.', 'Start with the resource you need for your next lesson.'],
    'interactive-demo': ['AI Academy located. Explore the tools before bringing them into class.'],
    'brain-lounge': ['Games Planet located. Its challenges are ready to explore.', 'Choose an arcade challenge for a short practice break.'],
    'gep-isec': ['Research Labs located. Language lessons and practice materials are ahead.'],
    'library': ['Knowledge Vault located. The reading room is ahead.'],
    'announcements': ['Community Network located. Latest dispatches are available.'],
    'toefl-mini-test': ['Member clearance confirmed. Ready for a timed practice set?', 'Set aside time to complete the mock without interruption.']
  };
  var requirements = {
    teacher: 'This gateway requires verified teacher access.',
    member: 'This gateway requires a signed-in CMC account or active membership.',
    account: 'Sign in with a verified CMC account to open this practice.',
    planner: 'The planner requires a verified CMC teacher account.',
    admin: 'This route is reserved for CMC administrators.'
  };

  function resolve(destination, state) {
    var name = destination.name;
    if (destination.sealed) return { status: 'Sealed signal', mode: 'report', message: 'Dark matter signature confirmed. This sector is sealed; no entry route is available.', action: 'View signal report' };
    if (destination.gate && state.access[destination.gate] !== true) return {
      status: 'Clearance required', mode: 'access',
      message: requirements[destination.gate] || 'Clearance has not been confirmed for this gateway.', action: 'View access'
    };
    if (destination.expedition) {
      var count = state.crossings;
      var verified = Number.isInteger(count) && count >= 0 && count <= 3;
      return {
        status: verified && count === 3 ? 'Archive open' : 'Expedition briefing', mode: 'enter',
        message: verified && count === 3 ? 'All three crossings logged. The Last Light archive is open.'
          : verified ? count + ' of 3 crossings logged. The Last Light archive remains sealed.' : 'The expedition briefing is open. The archive requires three completed crossings.',
        action: 'Open expedition briefing', suggestion: verified && count === 3 ? undefined : 'Review your next crossing requirements before you depart.'
      };
    }
    var lines = Object.prototype.hasOwnProperty.call(transmissions, destination.route) && transmissions[destination.route];
    return {
      status: state.charted ? 'Sector charted' : 'Route ready', mode: 'enter', message: lines ? lines[0] : name + ' located. The route is ready.',
      action: 'Enter ' + name, suggestion: lines && lines[1] || undefined
    };
  }

  root.CMCCoreDialogue = Object.freeze({ resolve: resolve });
})(window);
