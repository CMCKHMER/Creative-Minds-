/* Local, presentation-only speech. It reads a visible node verbatim; never generates dialogue.
 *
 * Welcome greeting clip: the exact caption "Welcome to CMC Universe. Choose a destination to
 * explore." is voiced by a pre-rendered ElevenLabs clip (voice: Sarah — Approachable and
 * Informative) stored under assets/audio/greeting-sarah/ as base64 text parts. The engine
 * fetches the parts once on first use, decodes them into a same-origin blob URL, and plays
 * the clip through the same active/pending slot as a regular utterance, so stop(),
 * checkCaption(), mute handling and the watchdog behave exactly as before. Every other
 * caption keeps using the browser speechSynthesis voice. If the clip cannot be loaded or
 * played (missing parts, decode failure, autoplay block) the device voice reads the same
 * caption, so the greeting is never silently skipped.
 */
(function (root) {
  'use strict';
  var GREETING_TEXT = 'Welcome to CMC Universe. Choose a destination to explore.';
  var GREETING_PARTS_DIR = './assets/audio/greeting-sarah/';
  var GREETING_PARTS = ['part1.b64', 'part2.b64', 'part3.b64', 'part4.b64', 'part5.b64', 'part6.b64', 'part7.b64', 'part8.b64'];

  /* Bundled clip loader: fetches the base64 text parts, decodes them to a blob URL and
     memoizes the outcome (failures memoize too, so a broken clip never retries all page
     long — the device voice covers the session instead). Returns a promise that resolves
     to an object URL, or null when the browser lacks the required pieces. */
  function defaultGreetingMake() {
    if (typeof root.fetch !== 'function' || typeof root.Promise !== 'function' ||
        typeof root.atob !== 'function' || typeof root.Blob !== 'function' ||
        typeof root.Audio !== 'function' || !root.URL || typeof root.URL.createObjectURL !== 'function') return null;
    var memo = null;
    return function () {
      if (!memo) {
        memo = root.Promise.all(GREETING_PARTS.map(function (name) {
          return root.fetch(GREETING_PARTS_DIR + name).then(function (response) {
            if (!response.ok) throw new Error('greeting part unavailable: ' + name);
            return response.text();
          });
        })).then(function (parts) {
          var b64 = parts.join('').replace(/\s+/g, '');
          if (!/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) throw new Error('greeting clip payload corrupt');
          var binary = root.atob(b64);
          var bytes = new Uint8Array(binary.length);
          for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
          return root.URL.createObjectURL(new root.Blob([bytes], { type: 'audio/mpeg' }));
        }).catch(function () {
          return null; // Clip unusable — the device voice handles the greeting instead.
        });
      }
      return memo;
    };
  }

  function create(callback, options) {
    var mode = 'SILENT', active = null, pending = null, sequence = 0, timer = null;
    // A page may pass { greetingText, greetingAudio } to voice its own clip; by default the
    // bundled CMC Universe welcome clip above is used for its exact caption.
    var greetingText = options && typeof options.greetingText === 'string' ? options.greetingText : GREETING_TEXT;
    var greetingMake = options && 'greetingAudio' in options
      ? (typeof options.greetingAudio === 'function' ? options.greetingAudio : null)
      : defaultGreetingMake();
    var greetingBroken = false;
    function stop() {
      sequence++; pending = null;
      if (timer !== null) { root.clearTimeout(timer); timer = null; }
      if (active) {
        var leaving = active; active = null;
        if (leaving.audio) { try { leaving.audio.pause(); } catch (_) {} }
        else { try { root.speechSynthesis.cancel(); } catch (_) {} }
        callback('finished');
      }
    }
    function setMode(next) {
      var previous = mode;
      mode = next === 'GUIDE' || next === 'ESSENTIAL' ? next : 'SILENT';
      if (mode !== previous) stop();
    }
    function speak(node, category) {
      if (mode === 'SILENT' || (category === 'guide' && mode !== 'GUIDE') || !['guide', 'essential'].includes(category)) return false;
      if (!node || !node.isConnected || node.closest('[hidden]')) return false;
      var text = node.textContent && node.textContent.trim();
      if (!text || text.length > 180) return false; // Do not truncate or read long explanations.
      stop();
      if (greetingMake && !greetingBroken && text === greetingText) {
        speakClip(node, text, category);
        return true;
      }
      try {
        if (!root.speechSynthesis || typeof root.SpeechSynthesisUtterance !== 'function') { callback('unavailable'); return false; }
        var utterance = new root.SpeechSynthesisUtterance(text);
        utterance.lang = 'en'; utterance.rate = 0.94; utterance.pitch = 1; utterance.volume = 0.7;
        var voices = root.speechSynthesis.getVoices ? root.speechSynthesis.getVoices() : [];
        var local = voices.find(function (voice) { return voice.localService && /^en([_-]|$)/i.test(voice.lang); });
        if (local) utterance.voice = local;
        var id = ++sequence; active = { utterance: utterance, node: node, text: text };
        utterance.onstart = function () { if (id === sequence && active) { checkCaption(); if (active && id === sequence) callback('speaking'); } };
        utterance.onend = function () {
          if (id !== sequence || !active) return;
          active = null; if (timer !== null) root.clearTimeout(timer); timer = null; callback('finished');
          var next = pending; pending = null;
          if (next && next.node.isConnected && !next.node.closest('[hidden]') && next.node.textContent.trim() === next.text) speak(next.node, next.category);
        };
        utterance.onerror = function () { if (id === sequence && active) { active = null; pending = null; if (timer !== null) root.clearTimeout(timer); timer = null; callback('finished'); callback('unavailable'); } };
        timer = root.setTimeout(function () { if (id === sequence && active) { stop(); callback('unavailable'); } }, 20000);
        root.speechSynthesis.speak(utterance);
        return true;
      } catch (_) { stop(); callback('unavailable'); return false; }
    }
    /* The pre-rendered welcome clip. The loader is asynchronous, so the attempt carries a
       ticket: if anything else speaks, stops or mutes while the parts load, the clip quietly
       bows out. On any failure the same caption falls back to the device voice. */
    function speakClip(node, text, category) {
      var ticket = sequence;
      root.Promise.resolve(greetingMake()).then(function (url) {
        if (ticket !== sequence) return; // replaced, muted or stopped while the clip loaded
        if (!url) { greetingBroken = true; speak(node, category); return; }
        if (mode === 'SILENT' || !node.isConnected || node.closest('[hidden]') || !node.textContent || node.textContent.trim() !== text) return;
        try {
          var audio = new root.Audio(url);
          var id = ++sequence; active = { audio: audio, node: node, text: text };
          audio.onplaying = function () { if (id === sequence && active) { checkCaption(); if (active && id === sequence) callback('speaking'); } };
          audio.onended = function () {
            if (id !== sequence || !active) return;
            active = null; if (timer !== null) root.clearTimeout(timer); timer = null; callback('finished');
            var next = pending; pending = null;
            if (next && next.node.isConnected && !next.node.closest('[hidden]') && next.node.textContent.trim() === next.text) speak(next.node, next.category);
          };
          audio.onerror = function () { clipFailed(id, node, text, category); };
          timer = root.setTimeout(function () { if (id === sequence && active) { stop(); callback('unavailable'); } }, 20000);
          var played = audio.play();
          if (played && typeof played.catch === 'function') {
            played.catch(function () { clipFailed(id, node, text, category); });
          }
        } catch (_) {
          greetingBroken = true;
          speak(node, category);
        }
      });
      return true;
    }
    /* Clip could not play: drop the slot, mark the clip broken for this session and re-run
       speak() — greetingBroken now routes the same caption to the device voice. */
    function clipFailed(id, node, text, category) {
      if (id !== sequence || !active) return;
      active = null; pending = null;
      if (timer !== null) { root.clearTimeout(timer); timer = null; }
      greetingBroken = true;
      callback('finished');
      if (!node.isConnected || node.closest('[hidden]') || !node.textContent || node.textContent.trim() !== text) return;
      speak(node, category);
    }
    function speakWhenIdle(node, category) {
      if (mode !== 'GUIDE' || category !== 'guide' || !node || !node.isConnected || node.closest('[hidden]')) return false;
      var text = node.textContent && node.textContent.trim();
      if (!text || text.length > 180) return false;
      if (!active) return speak(node, category);
      pending = { node: node, category: category, text: text };
      return true;
    }
    // Stop immediately if the visible caption changes or disappears.
    function checkCaption() { if (active && (!active.node.isConnected || active.node.closest('[hidden]') || active.node.textContent.trim() !== active.text)) stop(); }
    return Object.freeze({ setMode: setMode, speak: speak, speakWhenIdle: speakWhenIdle, stop: stop, checkCaption: checkCaption });
  }
  root.CMCCoreSpeech = Object.freeze({ create: create });
})(window);
