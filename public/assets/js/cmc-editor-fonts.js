/*
 * CMC-EDITOR-FONTS — 100 popular fonts shared by every Creative Minds
 * Studio editor: Canvas vector text, Docs (document + selection) and the
 * Excel-style sheet. Google-font families load on demand the first time
 * they are picked, so pages stay light; the classic system fonts need no
 * download. Loaded only on pages with an editor (see the loader at the
 * end of cmc-auth-gate.js). Idempotent — safe to run twice.
 */
(function (global) {
  'use strict';
  if (global.CMC_EDITOR_FONTS) return; /* already wired */

  /* Every family served by fonts.googleapis.com. System classics below are
     resolved locally by the browser and are never fetched. */
  var GFONTS = {'Instrument Sans':1, 'Inter':1, 'Roboto':1, 'Open Sans':1, 'Lato':1, 'Montserrat':1, 'Poppins':1, 'Raleway':1, 'Nunito':1, 'Nunito Sans':1, 'Work Sans':1, 'Rubik':1, 'Mulish':1, 'Manrope':1, 'DM Sans':1, 'Plus Jakarta Sans':1, 'Source Sans 3':1, 'IBM Plex Sans':1, 'Barlow':1, 'Karla':1, 'Outfit':1, 'Figtree':1, 'Urbanist':1, 'Jost':1, 'Space Grotesk':1, 'Lexend':1, 'Heebo':1, 'Assistant':1, 'Overpass':1, 'Public Sans':1, 'Merriweather':1, 'Playfair Display':1, 'Lora':1, 'PT Serif':1, 'Libre Baskerville':1, 'Source Serif 4':1, 'Noto Serif':1, 'Bitter':1, 'Crimson Text':1, 'Cormorant Garamond':1, 'EB Garamond':1, 'Spectral':1, 'Frank Ruhl Libre':1, 'Newsreader':1, 'Fraunces':1, 'Bodoni Moda':1, 'Zilla Slab':1, 'Arvo':1, 'Cardo':1, 'Vollkorn':1, 'Oswald':1, 'Bebas Neue':1, 'Anton':1, 'Archivo Black':1, 'Syne':1, 'Unbounded':1, 'Orbitron':1, 'Sora':1, 'Chakra Petch':1, 'Righteous':1, 'Bangers':1, 'Titan One':1, 'Abril Fatface':1, 'Cinzel':1, 'Alfa Slab One':1, 'Caveat':1, 'Dancing Script':1, 'Pacifico':1, 'Lobster':1, 'Great Vibes':1, 'Satisfy':1, 'Sacramento':1, 'Indie Flower':1, 'Shadows Into Light':1, 'Patrick Hand':1, 'Kalam':1, 'Rock Salt':1, 'Permanent Marker':1, 'Amatic SC':1, 'Gloria Hallelujah':1, 'JetBrains Mono':1, 'Fira Code':1, 'Source Code Pro':1, 'IBM Plex Mono':1, 'Roboto Mono':1, 'Space Mono':1, 'Inconsolata':1, 'Courier Prime':1, 'VT323':1, 'Chivo Mono':1};

  /* Families already delivered by the studio page's own Google Fonts link. */
  var PRELOADED = {'Syne':1, 'Instrument Sans':1, 'Inter':1, 'Roboto':1, 'Lato':1, 'Montserrat':1, 'Playfair Display':1, 'Merriweather':1, 'Source Sans 3':1, 'Oswald':1, 'Poppins':1, 'Raleway':1, 'Roboto Mono':1};
  var LOADED = {};
  for (var k in PRELOADED) LOADED[k] = 1;

  var GROUPS = [
    { g: 'Sans-serif', f: [
      ['Instrument Sans', '\'Instrument Sans\', sans-serif'],
      ['Inter', '\'Inter\', sans-serif'],
      ['Roboto', '\'Roboto\', sans-serif'],
      ['Open Sans', '\'Open Sans\', sans-serif'],
      ['Lato', '\'Lato\', sans-serif'],
      ['Montserrat', '\'Montserrat\', sans-serif'],
      ['Poppins', '\'Poppins\', sans-serif'],
      ['Raleway', '\'Raleway\', sans-serif'],
      ['Nunito', '\'Nunito\', sans-serif'],
      ['Nunito Sans', '\'Nunito Sans\', sans-serif'],
      ['Work Sans', '\'Work Sans\', sans-serif'],
      ['Rubik', '\'Rubik\', sans-serif'],
      ['Mulish', '\'Mulish\', sans-serif'],
      ['Manrope', '\'Manrope\', sans-serif'],
      ['DM Sans', '\'DM Sans\', sans-serif'],
      ['Plus Jakarta Sans', '\'Plus Jakarta Sans\', sans-serif'],
      ['Source Sans 3', '\'Source Sans 3\', sans-serif'],
      ['IBM Plex Sans', '\'IBM Plex Sans\', sans-serif'],
      ['Barlow', '\'Barlow\', sans-serif'],
      ['Karla', '\'Karla\', sans-serif'],
      ['Outfit', '\'Outfit\', sans-serif'],
      ['Figtree', '\'Figtree\', sans-serif'],
      ['Urbanist', '\'Urbanist\', sans-serif'],
      ['Jost', '\'Jost\', sans-serif'],
      ['Space Grotesk', '\'Space Grotesk\', sans-serif'],
      ['Lexend', '\'Lexend\', sans-serif'],
      ['Heebo', '\'Heebo\', sans-serif'],
      ['Assistant', '\'Assistant\', sans-serif'],
      ['Overpass', '\'Overpass\', sans-serif'],
      ['Public Sans', '\'Public Sans\', sans-serif']
    ] },
    { g: 'Serif', f: [
      ['Merriweather', '\'Merriweather\', serif'],
      ['Playfair Display', '\'Playfair Display\', serif'],
      ['Lora', '\'Lora\', serif'],
      ['PT Serif', '\'PT Serif\', serif'],
      ['Libre Baskerville', '\'Libre Baskerville\', serif'],
      ['Source Serif 4', '\'Source Serif 4\', serif'],
      ['Noto Serif', '\'Noto Serif\', serif'],
      ['Bitter', '\'Bitter\', serif'],
      ['Crimson Text', '\'Crimson Text\', serif'],
      ['Cormorant Garamond', '\'Cormorant Garamond\', serif'],
      ['EB Garamond', '\'EB Garamond\', serif'],
      ['Spectral', '\'Spectral\', serif'],
      ['Frank Ruhl Libre', '\'Frank Ruhl Libre\', serif'],
      ['Newsreader', '\'Newsreader\', serif'],
      ['Fraunces', '\'Fraunces\', serif'],
      ['Bodoni Moda', '\'Bodoni Moda\', serif'],
      ['Zilla Slab', '\'Zilla Slab\', serif'],
      ['Arvo', '\'Arvo\', serif'],
      ['Cardo', '\'Cardo\', serif'],
      ['Vollkorn', '\'Vollkorn\', serif']
    ] },
    { g: 'Display', f: [
      ['Oswald', '\'Oswald\', sans-serif'],
      ['Bebas Neue', '\'Bebas Neue\', sans-serif'],
      ['Anton', '\'Anton\', sans-serif'],
      ['Archivo Black', '\'Archivo Black\', sans-serif'],
      ['Syne', '\'Syne\', sans-serif'],
      ['Unbounded', '\'Unbounded\', sans-serif'],
      ['Orbitron', '\'Orbitron\', sans-serif'],
      ['Sora', '\'Sora\', sans-serif'],
      ['Chakra Petch', '\'Chakra Petch\', sans-serif'],
      ['Righteous', '\'Righteous\', sans-serif'],
      ['Bangers', '\'Bangers\', sans-serif'],
      ['Titan One', '\'Titan One\', sans-serif'],
      ['Abril Fatface', '\'Abril Fatface\', serif'],
      ['Cinzel', '\'Cinzel\', serif'],
      ['Alfa Slab One', '\'Alfa Slab One\', serif']
    ] },
    { g: 'Handwriting', f: [
      ['Caveat', '\'Caveat\', cursive'],
      ['Dancing Script', '\'Dancing Script\', cursive'],
      ['Pacifico', '\'Pacifico\', cursive'],
      ['Lobster', '\'Lobster\', cursive'],
      ['Great Vibes', '\'Great Vibes\', cursive'],
      ['Satisfy', '\'Satisfy\', cursive'],
      ['Sacramento', '\'Sacramento\', cursive'],
      ['Indie Flower', '\'Indie Flower\', cursive'],
      ['Shadows Into Light', '\'Shadows Into Light\', cursive'],
      ['Patrick Hand', '\'Patrick Hand\', cursive'],
      ['Kalam', '\'Kalam\', cursive'],
      ['Rock Salt', '\'Rock Salt\', cursive'],
      ['Permanent Marker', '\'Permanent Marker\', cursive'],
      ['Amatic SC', '\'Amatic SC\', cursive'],
      ['Gloria Hallelujah', '\'Gloria Hallelujah\', cursive']
    ] },
    { g: 'Monospace', f: [
      ['JetBrains Mono', '\'JetBrains Mono\', monospace'],
      ['Fira Code', '\'Fira Code\', monospace'],
      ['Source Code Pro', '\'Source Code Pro\', monospace'],
      ['IBM Plex Mono', '\'IBM Plex Mono\', monospace'],
      ['Roboto Mono', '\'Roboto Mono\', monospace'],
      ['Space Mono', '\'Space Mono\', monospace'],
      ['Inconsolata', '\'Inconsolata\', monospace'],
      ['Courier Prime', '\'Courier Prime\', monospace'],
      ['VT323', '\'VT323\', monospace'],
      ['Chivo Mono', '\'Chivo Mono\', monospace']
    ] },
    { g: 'System', f: [
      ['Arial', 'Arial, sans-serif'],
      ['Helvetica', 'Helvetica, Arial, sans-serif'],
      ['Verdana', 'Verdana, sans-serif'],
      ['Tahoma', 'Tahoma, sans-serif'],
      ['Trebuchet MS', '\'Trebuchet MS\', sans-serif'],
      ['Georgia', 'Georgia, serif'],
      ['Times New Roman', '\'Times New Roman\', serif'],
      ['Courier New', '\'Courier New\', monospace'],
      ['Impact', 'Impact, sans-serif'],
      ['Comic Sans MS', '\'Comic Sans MS\', cursive']
    ] }
  ];

  function fontName(value) {
    var m = String(value || '').match(/'([^']+)'/);
    return m ? m[1] : String(value || '').trim();
  }

  /** Fetch a Google-font family on first use, then redraw canvas text. */
  function loadFont(value) {
    var name = fontName(value);
    if (!name || !GFONTS[name] || LOADED[name]) return;
    LOADED[name] = 1;
    try {
      var link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=' +
        name.replace(/ /g, '+') + '&display=swap';
      document.head.appendChild(link);
    } catch (e) { return; }
    if (document.fonts && document.fonts.load) {
      document.fonts.load('400 16px "' + name + '"').then(function () {
        try { if (typeof renderTexts === 'function') renderTexts(); } catch (e) {}
      }).catch(function () {});
    }
  }

  /** Rebuild a font <select> from the catalog. mode: 'plain' | 'stack'. */
  function fill(select, mode, defaultVal, placeholder) {
    if (!select) return;
    var prev = select.value;
    while (select.firstChild) select.removeChild(select.firstChild);
    if (placeholder) {
      var ph = document.createElement('option');
      ph.value = ''; ph.textContent = placeholder;
      select.appendChild(ph);
    }
    GROUPS.forEach(function (grp) {
      var og = document.createElement('optgroup');
      og.label = grp.g;
      grp.f.forEach(function (fnt) {
        var o = document.createElement('option');
        o.value = mode === 'plain' ? fnt[0] : fnt[1];
        o.textContent = fnt[0];
        og.appendChild(o);
      });
      select.appendChild(og);
    });
    var has = false, i;
    for (i = 0; i < select.options.length; i++) {
      if (select.options[i].value === prev) has = true;
    }
    if (prev && has) select.value = prev;
    else if (defaultVal) select.value = defaultVal;
  }

  function addOptgroups(sel) {
    GROUPS.forEach(function (grp) {
      var og = document.createElement('optgroup');
      og.label = grp.g;
      grp.f.forEach(function (fnt) {
        var o = document.createElement('option');
        o.value = fnt[1];
        o.textContent = fnt[0];
        og.appendChild(o);
      });
      sel.appendChild(og);
    });
  }

  /* ══ SELECTION KEEPER — the "highlight text, pick a font in the header,
     nothing changed" fix ═══════════════════════════════════════════════
     Picking an option in a header <select> (or the native color picker)
     steals focus from the document, and the browser collapses the
     highlighted range to a caret — so docCmd()'s execCommand('fontName')
     ran on a bare caret and the highlighted text kept its old font.
     Fix: snapshot the range the instant a Docs-toolbar control grabs the
     pointer (capture phase, BEFORE the browser moves focus), then slide
     it back into the selection right before the command runs. Every Docs
     formatting control routes through docCmd / docFontSizePt /
     docLineSpacing, so wrapping those three page functions covers the
     font pickers, sizes, spacing, colors, paragraph style and the
     B/I/U/S buttons (whose clicks lose the range on Firefox too). */
  var docSaved = null;

  function docLayerEl() {
    return document.getElementById('docLayer');
  }

  function docCaptureSel() {
    try {
      var layer = docLayerEl();
      if (!layer) return;
      var sel = window.getSelection();
      if (!sel || !sel.rangeCount) return;
      var r = sel.getRangeAt(0);
      if (!layer.contains(r.startContainer)) return;
      docSaved = { range: r.cloneRange() };
    } catch (e) { /* keep any previous snapshot */ }
  }

  function docRestoreSel() {
    if (!docSaved) return false;
    var s = docSaved;
    docSaved = null;
    try {
      var layer = docLayerEl();
      if (!layer || !layer.isConnected) return false;
      layer.focus();
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(s.range);
      if (!sel.rangeCount || !layer.contains(sel.getRangeAt(0).startContainer)) return false;
      return true;
    } catch (e) { return false; }
  }

  /** Wrap a page function (e.g. docCmd) so the saved highlight is
      restored into the DOM selection before it runs. */
  function docWrapPageFn(name) {
    try {
      var fn = global[name];
      if (typeof fn !== 'function' || fn.__cmcSelKeep) return;
      var wrapped = function () {
        try { docRestoreSel(); } catch (e) { /* fall through to the page fn */ }
        return fn.apply(this, arguments);
      };
      wrapped.__cmcSelKeep = 1;
      global[name] = wrapped;
    } catch (e) { /* never break the host page */ }
  }

  function wireSelectionKeeper() {
    var inDocBar = function (t) {
      return !!(t && t.closest && t.closest('#quickSet-doc'));
    };
    /* pointerdown fires before the browser moves focus to the control and
       collapses the range — the only reliable moment to snapshot it. */
    document.addEventListener('pointerdown', function (e) {
      if (inDocBar(e.target)) docCaptureSel();
    }, true);
    document.addEventListener('mousedown', function (e) {
      if (inDocBar(e.target)) docCaptureSel();
    }, true);
    /* Keyboard users: Tab into the toolbar also keeps whatever range is
       live at that moment. */
    document.addEventListener('focusin', function (e) {
      if (inDocBar(e.target)) docCaptureSel();
    }, true);
    docWrapPageFn('docCmd');
    docWrapPageFn('docFontSizePt');
    docWrapPageFn('docLineSpacing');
  }

  function wire() {
    /* 0 ── keep the highlighted text while header controls are used */
    try { wireSelectionKeeper(); } catch (e) { /* isolate */ }

    /* 1 ── Docs: whole-document font */
    var docFont = document.getElementById('docFont');
    if (docFont) {
      fill(docFont, 'plain', 'Instrument Sans');
      docFont.addEventListener('change', function (e) { loadFont(e.target.value); });
    }

    /* 2 ── Docs: font for the current selection (inline onchange kept) */
    var dApply = document.querySelector('[data-tool="dFontApply"]');
    if (dApply) {
      fill(dApply, 'plain', null, 'Font\u2026');
      dApply.addEventListener('change', function (e) { loadFont(e.target.value); });
    }

    /* 3 ── Canvas: vector text font (inline onchange kept) */
    var fam = document.getElementById('fontFam');
    if (fam) {
      fill(fam, 'stack', "'Instrument Sans', sans-serif");
      fam.addEventListener('change', function (e) { loadFont(e.target.value); });
      try {
        if (typeof texts !== 'undefined' && texts && texts.forEach) {
          texts.forEach(function (t) { loadFont(t && t.family); });
        }
      } catch (e) {}
    }

    /* 4 ── Excel: sheet font (Excel had no picker at all — add one after
       the Underline button; the font cascades to every cell, like a
       spreadsheet's default font). */
    var setEl = document.getElementById('quickSet-sheet');
    if (setEl && typeof sheetCmd === 'function' && !document.getElementById('sheetFontSel')) {
      var span = document.createElement('span');
      span.setAttribute('data-tool', 'fontSel');
      span.title = 'Sheet font \u2014 applies to the whole sheet (100 fonts)';
      var sel = document.createElement('select');
      sel.id = 'sheetFontSel';
      sel.title = 'Sheet font (applies to the whole selection \u00b7 100 fonts)';
      var ph = document.createElement('option');
      ph.value = ''; ph.textContent = 'Font\u2026';
      sel.appendChild(ph);
      addOptgroups(sel);
      sel.addEventListener('change', function () {
        var v = sel.value;
        var grid = document.querySelector('.sheet-grid');
        if (grid) grid.style.fontFamily = v || '';
        if (v) loadFont(v);
        sel.selectedIndex = 0;
        try { if (typeof scheduleAutoSave === 'function') scheduleAutoSave(); } catch (e) {}
      });
      span.appendChild(sel);
      var anchor = setEl.querySelector('[data-tool="underline"]');
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(span, anchor.nextSibling);
      else setEl.insertBefore(span, setEl.firstChild);
      try {
        if (typeof SHEET_TOOL_CATALOG === 'object' && SHEET_TOOL_CATALOG) {
          SHEET_TOOL_CATALOG.fontSel = { label: 'Sheet font', glyph: 'F', group: 'style', toolbar: true, menu: false };
        }
      } catch (e) {}
    }

    /* 5 ── About box: describe the new catalog */
    var ps = document.querySelectorAll('p.about, div.about p');
    for (var i = 0; i < ps.length; i++) {
      if (/<strong>Fonts<\/strong>/.test(ps[i].innerHTML)) {
        ps[i].innerHTML = '<strong>Fonts<\/strong>: 100 popular fonts in every editor \u2014 ' +
          'Sans-serif, Serif, Display, Handwriting, Monospace and System classics ' +
          '(Inter, Poppins, Merriweather, Bebas Neue, Caveat, JetBrains Mono, Arial, ' +
          'Georgia\u2026). Google fonts load on demand the first time they are picked.';
        break;
      }
    }
  }

  function boot() { try { wire(); } catch (e) { /* isolate */ } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  global.CMC_EDITOR_FONTS = {
    groups: GROUPS,
    count: GROUPS.reduce(function (n, g) { return n + g.f.length; }, 0),
    load: loadFont,
    fontName: fontName
  };
})(typeof window !== 'undefined' ? window : this);
