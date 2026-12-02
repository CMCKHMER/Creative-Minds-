/* Read-only presentation clock. Never decides a route, grants access or plays audio. */
(function (root) {
  'use strict';
  var hold = { FINISHED: 500, LISTENING: 460, THINKING: 3400, RECOMMENDING: 1500, DISCOVERY: 2200, ACHIEVEMENT: 2300, WARNING: 1800, LOCKED: Infinity, UNLOCKED: 2200 };
  function create(now, publish) {
    var state = 'IDLE', target = null, started = now(), request = null, audio = false, deferred = null;
    function enter(next, route) {
      if (audio && next !== 'SPEAKING') { deferred = { state: next, target: route }; return; }
      if (state === next && target === route) return;
      state = next; target = route; started = now();
      publish(Object.freeze({ state: state, target: target }));
    }
    function cancel() { request = null; enter('IDLE', null); }
    return Object.freeze({
      listen: function () { request = null; enter('LISTENING', null); },
      begin: function (id, route) {
        // Background context refresh must not wipe a live unlock cue.
        if (state === 'UNLOCKED' && target === route) return;
        if (request && request.target === route) { request.id = id; request.ready = false; return; }
        request = { id: id, target: route, ready: false, recommended: false };
        enter('LISTENING', route);
      },
      resolve: function (id, recommended) {
        if (!request || request.id !== id) return;
        request.ready = true; request.recommended = recommended;
      },
      show: function (next, route) {
        if (!['LOCKED', 'WARNING', 'DISCOVERY', 'ACHIEVEMENT', 'UNLOCKED'].includes(next)) return;
        // Lower-priority observations do not cover a blocked route or a live clearance surge.
        if (['LOCKED', 'UNLOCKED'].includes(state) && ['DISCOVERY', 'ACHIEVEMENT'].includes(next)) return;
        request = null; enter(next, route || null);
      },
      speaking: function () { request = null; deferred = null; audio = true; enter('SPEAKING', null); },
      finished: function () {
        if (!audio) return;
        audio = false;
        var next = deferred; deferred = null;
        if (next) enter(next.state, next.target);
        else enter('FINISHED', null);
      },
      cancel: cancel,
      sample: function () {
        var elapsed = now() - started;
        if (request && state === 'LISTENING' && elapsed >= 460) enter('THINKING', request.target);
        else if (request && state === 'THINKING' && request.ready && elapsed >= 600) {
          var result = request;
          if (result.recommended) { request = null; enter('RECOMMENDING', result.target); }
          else cancel();
        } else if (elapsed >= (hold[state] || Infinity)) cancel();
        elapsed = now() - started;
        return { state: state, target: target, progress: Math.min(1, elapsed / (hold[state] || Infinity)) };
      }
    });
  }
  root.CMCCorePresence = Object.freeze({ create: create });
})(window);
