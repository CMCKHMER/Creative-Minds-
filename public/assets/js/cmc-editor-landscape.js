/*
 * CMC-EDITOR-LANDSCAPE — the Studio Code editor opens in a wide landscape
 * layout, exactly like Excel mode's body.sheet-live takeover.
 *
 * Why a module instead of editing public/studio/index.html: mirrors
 * cmc-editor-fonts.js — the Studio page is a 630KB single file, so editor
 * features ship as small modules injected by the loader at the end of
 * cmc-auth-gate.js AFTER the page's own scripts have run. That lets this
 * file wrap the page's global selectTool() without touching the HTML:
 * a function declaration is a mutable window binding, so every caller
 * (mode tabs, welcome cards, tool rail, menus) picks up the wrapper.
 *
 * What it does — mirroring CMC-EXCEL-FULL / body.sheet-live:
 *   - body.code-live CSS snaps the page box to fill the stage (landscape on
 *     desktop; portrait full-bleed on ≤900px like Excel), hides the rulers,
 *     the canvas-only side sections and the header Import/Export buttons.
 *     The page size itself is never changed — Canvas/Docs keep their dims.
 *   - entering Code auto-collapses the side panel (remembering it), leaving
 *     Code restores it — the same memory the sheet-live handling keeps.
 *   - the #dims readout says "Landscape" in Code mode and goes back to the
 *     page dims on exit.
 * Idempotent — safe to run twice.
 */
(function () {
  'use strict';
  if (window.CMC_EDITOR_LANDSCAPE) return;
  window.CMC_EDITOR_LANDSCAPE = true;

  /* 1 ── takeover CSS — the same rules Excel gets from body.sheet-live */
  var CSS = [
    'body.code-live .canvas-wrap{transition:none}',
    'body.code-live .stage{padding:0; height:100%}',
    'body.code-live .stage-wrap{display:block}',
    'body.code-live .ruler-corner, body.code-live .ruler-x, body.code-live .ruler-y{display:none}',
    'body.code-live .stage .canvas-wrap{position:absolute; inset:0; width:auto!important; aspect-ratio:auto!important; border-radius:0; box-shadow:none}',
    'body.code-live .stage .canvas-wrap > canvas{display:none}',
    'body.code-live .panel .sec.canvas-only{display:none}',
    'body.code-live #importBtn, body.code-live #exportBtn{display:none}'
  ].join('\n');
  var style = document.createElement('style');
  style.id = 'cmc-code-live-css';
  style.textContent = CSS;
  document.head.appendChild(style);

  var panelWasOpen = false;
  var dimsBefore = null;

  function panelHidden() {
    var p = document.querySelector('.panel');
    return !(p && !p.classList.contains('hidden'));
  }

  function collapsePanel() {
    panelWasOpen = !panelHidden();
    if (panelWasOpen && typeof window.togglePanelSlide === 'function') window.togglePanelSlide();
  }

  function restorePanel() {
    if (panelWasOpen && panelHidden() && typeof window.togglePanelSlide === 'function') window.togglePanelSlide();
    panelWasOpen = false;
  }

  /* 2 ── #dims readout: "Landscape" in Code mode, the page dims on exit.
     The page's fitCanvas() never writes #dims (only setCanvasSize does), so
     remember what was shown before entering Code and put it back after. */
  function setDims(isCode) {
    var dims = document.getElementById('dims');
    if (!dims) return;
    if (isCode) {
      if (dims.textContent !== 'Landscape') dimsBefore = dims.textContent;
      dims.textContent = 'Landscape';
    } else if (dimsBefore !== null) {
      dims.textContent = dimsBefore;
      dimsBefore = null;
    }
  }

  function applyTakeover(isCode) {
    if (isCode) {
      document.body.classList.add('code-live');
      collapsePanel();
    } else {
      document.body.classList.remove('code-live');
      /* Hand the panel back to Excel untouched when switching Code → Sheet:
         the sheet's own takeover just recorded the (collapsed) panel state. */
      if (arguments.length < 2 || arguments[1] !== 'sheet') restorePanel();
      else panelWasOpen = false;
    }
    setDims(isCode);
  }

  /* 3 ── wrap the page's selectTool so every entry point is covered */
  var orig = window.selectTool;
  if (typeof orig !== 'function') return;

  window.selectTool = function (t) {
    var wasCode = document.body.classList.contains('code-live');
    orig(t);
    var isCode = t === 'code';
    if (isCode !== wasCode) applyTakeover(isCode, t);
    else if (isCode) setDims(true);
  };

  /* 4 ── if the page restored a saved project straight into Code mode before
     this module loaded, take over now */
  var codeLayer = document.getElementById('codeLayer');
  if (codeLayer && getComputedStyle(codeLayer).display !== 'none') {
    applyTakeover(true);
  }
})();
