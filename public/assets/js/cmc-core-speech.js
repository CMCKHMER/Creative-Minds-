/* Local, presentation-only speech. It reads a visible node verbatim; never generates dialogue. */
(function (root) {
  'use strict';
  function create(callback) {
    var mode = 'SILENT', active = null, pending = null, sequence = 0, timer = null;
    function stop() {
      sequence++; pending = null;
      if (timer !== null) { root.clearTimeout(timer); timer = null; }
      if (active) {
        active = null;
        try { root.speechSynthesis.cancel(); } catch (_) {}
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
