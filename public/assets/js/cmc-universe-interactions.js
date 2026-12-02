/* Tab-scoped interaction context shared by the app and standalone CMC pages.
   Observational only: events never navigate, award progress, or grant access. */
(function (root) {
  'use strict';
  if (root.CMCUniverseInteractions) return;
  var KEY = 'cmc-universe-interactions-v1';
  var LIMIT = 64;
  var types = new Set([
    'destination_selected', 'destination_entered', 'destination_locked', 'destination_unlocked',
    'lesson_started', 'lesson_completed', 'assessment_completed', 'achievement_unlocked',
    'artifact_discovered', 'unknown_signal_discovered', 'recommendation_accepted', 'recommendation_dismissed'
  ]);
  var sources = new Set(['map', 'app', 'core', 'atlas', 'bridge', 'standalone', 'progress', 'expedition', 'lesson', 'assessment']);
  var listeners = new Set();
  function parse(input) {
    if (!input || !types.has(input.type) || !sources.has(input.source) || typeof input.target !== 'string' ||
        !/^[a-z0-9][a-z0-9:_-]{0,79}$/.test(input.target)) return null;
    // Only machine IDs, never queries, scores, user information or free text.
    return { type: input.type, source: input.source, target: input.target };
  }
  function lastOf(events, type) {
    for (var i = events.length - 1; i >= 0; i--) if (events[i].type === type) return events[i];
    return null;
  }
  function snapshot(events) {
    return Object.freeze({
      recent: Object.freeze(events), latest: events[events.length - 1] || null,
      lastSelected: lastOf(events, 'destination_selected'),
      lastEntered: lastOf(events, 'destination_entered')
    });
  }
  function restore() {
    try {
      var saved = JSON.parse(root.sessionStorage.getItem(KEY) || '[]');
      return Array.isArray(saved) ? saved.slice(-LIMIT).flatMap(function (raw) {
        var event = parse(raw);
        return event && Number.isSafeInteger(raw.at) && raw.at >= 0 ? [Object.freeze(Object.assign(event, { at: raw.at }))] : [];
      }) : [];
    } catch (_) { return []; }
  }
  var state = snapshot(restore());
  function notify() {
    listeners.forEach(function (listener) {
      try { listener(); } catch (_) { /* A consumer cannot interrupt the original interaction. */ }
    });
  }
  root.CMCUniverseInteractions = Object.freeze({
    publish: function (input) {
      var event = parse(input);
      if (!event) return false;
      state = snapshot(state.recent.slice(1 - LIMIT).concat(Object.freeze(Object.assign(event, { at: Date.now() }))));
      try { root.sessionStorage.setItem(KEY, JSON.stringify(state.recent)); } catch (_) { /* In-memory fallback. */ }
      notify();
      return true;
    },
    getSnapshot: function () { return state; },
    subscribe: function (listener) {
      listeners.add(listener);
      return function () { listeners.delete(listener); };
    }
  });
  // A document restored with browser Back can hold an older in-memory copy.
  root.addEventListener('pageshow', function (event) {
    if (!event.persisted) return;
    var saved = restore();
    if (saved.length) { state = snapshot(saved); notify(); }
  });
})(window);
