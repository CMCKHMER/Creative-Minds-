/* Collection-wide English / Khmer draft switch for linked history archive routes. */
(() => {
  'use strict';

  const STORAGE_KEY = 'cm-archive-language';
  const ATTRIBUTE_NAMES = ['aria-label', 'title', 'alt', 'placeholder', 'value'];
  const nativeToggleSelector = '#lang-toggle-btn, #btn-lang-toggle, #langBtn';
  const ownText = new WeakMap();
  const renderedText = new WeakMap();
  const ownAttributes = new WeakMap();
  const renderedAttributes = new WeakMap();
  const internalTextWrites = new WeakSet();
  const internalAttributeWrites = new WeakSet();

  const normalize = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
  const routeName = window.location.pathname.split('/').filter(Boolean).pop();
  const scriptUrl = document.currentScript?.src || new URL('./archive-language-toggle.js', window.location.href).href;

  function skipNode(node) {
    const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    return !element || Boolean(element.closest(
      'script, style, noscript, svg, template, [aria-hidden="true"], [contenteditable="true"], [data-archive-language]'
    )) || Boolean(element.closest('[data-en][data-kh]'));
  }

  function paddedReplacement(original, replacement) {
    const match = String(original).match(/^(\s*)([\s\S]*?)(\s*)$/);
    return `${match?.[1] || ''}${replacement}${match?.[3] || ''}`;
  }

  function applyTextNode(node, language, englishToKhmer) {
    if (!node || node.nodeType !== Node.TEXT_NODE || skipNode(node)) return;
    const value = node.nodeValue ?? '';
    const rendered = renderedText.get(node);
    if (language === 'km') {
      if (rendered === value) return;
      const pair = englishToKhmer.get(normalize(value));
      if (!pair) return;
      ownText.set(node, value);
      const translated = paddedReplacement(value, pair);
      internalTextWrites.add(node);
      node.nodeValue = translated;
      renderedText.set(node, translated);
      return;
    }
    if (rendered && rendered === value && ownText.has(node)) {
      const original = ownText.get(node);
      internalTextWrites.add(node);
      node.nodeValue = original;
    }
    renderedText.delete(node);
  }

  function applyAttribute(element, attribute, language, englishToKhmer, khmerToEnglish) {
    if (!element || skipNode(element) || !element.hasAttribute(attribute)) return;
    const value = element.getAttribute(attribute) ?? '';
    let saved = ownAttributes.get(element);
    let rendered = renderedAttributes.get(element);
    if (!saved) { saved = new Map(); ownAttributes.set(element, saved); }
    if (!rendered) { rendered = new Map(); renderedAttributes.set(element, rendered); }

    if (language === 'km') {
      if (rendered.get(attribute) === value) return;
      const translated = englishToKhmer.get(normalize(value));
      if (!translated) return;
      saved.set(attribute, value);
      internalAttributeWrites.add(element);
      element.setAttribute(attribute, translated);
      rendered.set(attribute, translated);
      return;
    }
    if (rendered.has(attribute) && rendered.get(attribute) === value && saved.has(attribute)) {
      internalAttributeWrites.add(element);
      element.setAttribute(attribute, saved.get(attribute));
    }
    rendered.delete(attribute);
  }

  function applyPage(language, englishToKhmer, khmerToEnglish) {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) applyTextNode(walker.currentNode, language, englishToKhmer);
    document.body.querySelectorAll('*').forEach((element) => {
      for (const attribute of ATTRIBUTE_NAMES) applyAttribute(element, attribute, language, englishToKhmer, khmerToEnglish);
    });
    document.documentElement.lang = language;
    document.body.classList.toggle('archive-lang-km', language === 'km');
  }

  function addControls(notice) {
    const style = document.createElement('style');
    style.dataset.archiveLanguage = 'style';
    style.textContent = `
      #cm-archive-language { position: fixed; z-index: 2147483000; right: 12px; bottom: 12px; width: min(350px, calc(100vw - 24px));
        box-sizing: border-box; padding: 10px 12px; border: 1px solid #607080; border-radius: 12px; background: #101a26; color: #fff;
        box-shadow: 0 4px 20px #0008; font: 14px/1.4 system-ui, sans-serif; }
      #cm-archive-language .cm-language-row { display: flex; align-items: center; gap: 9px; }
      #cm-archive-language label { font-weight: 700; white-space: nowrap; }
      #cm-archive-language select { min-width: 0; flex: 1; padding: 6px 8px; border: 1px solid #8796a5; border-radius: 7px; background: #fff; color: #17212c; font: inherit; }
      #cm-archive-language .cm-language-hide, #cm-archive-language-launcher { border: 1px solid #8796a5; border-radius: 7px; background: #26384a; color: #fff; cursor: pointer; font: inherit; }
      #cm-archive-language .cm-language-hide { width: 32px; height: 32px; flex: 0 0 32px; font-size: 20px; line-height: 1; }
      #cm-archive-language .cm-language-note { margin: 7px 0 0; color: #ffdf8b; font-size: 12px; }
      #cm-archive-language .cm-language-note[hidden], #cm-archive-language-launcher[hidden] { display: none; }
      #cm-archive-language :focus-visible, #cm-archive-language-launcher:focus-visible { outline: 3px solid #ffd166; outline-offset: 2px; }
      #cm-archive-language-launcher { position: fixed; z-index: 2147483000; right: 12px; bottom: 12px; min-width: 38px; min-height: 34px; padding: 4px 7px; border-radius: 18px; box-shadow: 0 2px 12px #0008; font-size: 11px; }
      @media (max-width: 520px) { #cm-archive-language { right: 8px; bottom: 8px; width: min(330px, calc(100vw - 16px)); } #cm-archive-language-launcher { right: 8px; bottom: 8px; } }
    `;
    document.head.appendChild(style);

    const panel = document.createElement('aside');
    panel.id = 'cm-archive-language';
    panel.dataset.archiveLanguage = 'controls';
    panel.setAttribute('aria-label', 'Archive language / ភាសាបណ្ណសារ');
    panel.innerHTML = `
      <div class="cm-language-row">
        <label for="cm-archive-language-select">Language / ភាសា</label>
        <select id="cm-archive-language-select" aria-describedby="cm-archive-language-note">
          <option value="en">English</option>
          <option value="km">ខ្មែរ — Khmer draft</option>
        </select>
        <button class="cm-language-hide" type="button" aria-label="Hide language panel" title="Hide panel">×</button>
      </div>
      <p class="cm-language-note" id="cm-archive-language-note" role="status" aria-live="polite"></p>
    `;
    const launcher = document.createElement('button');
    launcher.id = 'cm-archive-language-launcher';
    launcher.type = 'button';
    launcher.dataset.archiveLanguage = 'launcher';
    launcher.setAttribute('aria-label', 'Show language panel / បង្ហាញផ្ទាំងភាសា');
    launcher.title = 'Show language panel';
    document.body.append(panel, launcher);
    const select = panel.querySelector('select');
    const note = panel.querySelector('.cm-language-note');
    const hideButton = panel.querySelector('.cm-language-hide');
    const setHidden = (hidden, moveFocus = true) => {
      panel.hidden = hidden;
      launcher.hidden = !hidden;
      try { localStorage.setItem('cm-archive-language-panel-hidden', hidden ? 'true' : 'false'); } catch (_) { /* storage is optional */ }
      if (moveFocus) (hidden ? launcher : select).focus();
    };
    hideButton.addEventListener('click', () => setHidden(true));
    launcher.addEventListener('click', () => setHidden(false));
    // Keep the panel out of the way on first visit; the small launcher remains available.
    let initiallyHidden = true;
    try {
      const savedHidden = localStorage.getItem('cm-archive-language-panel-hidden');
      if (savedHidden !== null) initiallyHidden = savedHidden === 'true';
    } catch (_) { /* private browsing */ }
    setHidden(initiallyHidden, false);
    select.addEventListener('change', () => window.setArchiveLanguage(select.value));
    return { select, note, disclosure: notice, launcher };
  }

  window.__archiveLanguageReady = (async () => {
    try {
      const response = await fetch(new URL('../data/khmer-archive-translations.json', scriptUrl), { credentials: 'same-origin' });
      if (!response.ok) throw new Error(`Catalog request failed (${response.status})`);
      const catalog = await response.json();
      const page = catalog.pages.find((item) => item.route.split('#', 1)[0].split('/').pop() === routeName);
      if (!page) throw new Error(`No translation catalog entry for ${routeName}`);

      const sharedPairs = new Map();
      const pagePairs = new Map();
      const ambiguousPagePhrases = new Set();
      const allPairs = [
        ...Object.values(catalog.phrases || {}),
        ...Object.values(page.strings || {}),
      ];
      for (const [index, pair] of allPairs.entries()) {
        const english = normalize(pair.en);
        const khmer = normalize(pair.km);
        if (!english || !khmer) continue;
        const target = index < Object.keys(catalog.phrases || {}).length ? sharedPairs : pagePairs;
        if (target.has(english) && target.get(english) !== khmer) ambiguousPagePhrases.add(english);
        else if (!ambiguousPagePhrases.has(english)) target.set(english, khmer);
      }
      const englishToKhmer = new Map(sharedPairs);
      for (const [english, khmer] of pagePairs) englishToKhmer.set(english, khmer);
      for (const english of ambiguousPagePhrases) englishToKhmer.delete(english);
      const khmerToEnglish = new Map();

      const originalDocumentTitle = document.title;
      const controls = addControls(catalog.notice || {});
      let language = 'en';
      try { language = localStorage.getItem(STORAGE_KEY) === 'km' ? 'km' : 'en'; } catch (_) { /* private browsing */ }

      const syncLegacyControl = (target) => {
        const button = document.querySelector(nativeToggleSelector);
        if (!button) return;
        const current = document.documentElement.lang === 'km' || document.documentElement.lang === 'kh' ? 'km' : 'en';
        if (current !== target) button.click();
      };

      const setLanguage = (target, syncNative = true) => {
        const next = target === 'km' ? 'km' : 'en';
        if (syncNative && language !== next) syncLegacyControl(next);
        language = next;
        controls.select.value = next;
        controls.launcher.textContent = next === 'km' ? 'ភាសា' : 'Lang';
        controls.launcher.title = next === 'km' ? 'បង្ហាញផ្ទាំងភាសា' : 'Show language panel';
        controls.note.textContent = next === 'km'
          ? (controls.disclosure.km || 'ការបកប្រែជាភាសាខ្មែរនៅជាសេចក្ដីព្រាង និងមិនទាន់ពេញលេញទេ។ មាតិកាខ្លះអាចនៅជាភាសាអង់គ្លេស។')
          : (controls.disclosure.en || 'Khmer is draft copy and coverage is incomplete; some content may remain in English.');
        controls.note.hidden = false;
        applyPage(next, englishToKhmer, khmerToEnglish);
        document.title = next === 'km' ? (page.title?.km || originalDocumentTitle) : originalDocumentTitle;
        try { localStorage.setItem(STORAGE_KEY, next); } catch (_) { /* storage is optional */ }
        window.dispatchEvent(new CustomEvent('archive:language-change', { detail: { language: next, coverage: page.coverage } }));
      };
      window.setArchiveLanguage = setLanguage;
      window.getArchiveLanguage = () => language;

      document.addEventListener('click', (event) => {
        if (event.target?.closest?.(nativeToggleSelector)) {
          window.setTimeout(() => {
            const nativeLanguage = ['km', 'kh'].includes(document.documentElement.lang) ? 'km' : 'en';
            if (nativeLanguage !== language) setLanguage(nativeLanguage, false);
          }, 0);
        }
      }, true);

      const observer = new MutationObserver((records) => {
        for (const record of records) {
          if (record.type === 'characterData') {
            const node = record.target;
            if (internalTextWrites.has(node)) { internalTextWrites.delete(node); continue; }
            if (language === 'km') applyTextNode(node, language, englishToKhmer);
            else ownText.set(node, node.nodeValue ?? '');
          } else if (record.type === 'attributes') {
            const element = record.target;
            if (internalAttributeWrites.has(element)) { internalAttributeWrites.delete(element); continue; }
            if (language === 'km' && ATTRIBUTE_NAMES.includes(record.attributeName)) {
              applyAttribute(element, record.attributeName, language, englishToKhmer, khmerToEnglish);
            }
          }
          for (const added of record.addedNodes || []) {
            if (added.nodeType === Node.TEXT_NODE) applyTextNode(added, language, englishToKhmer);
            else if (added.nodeType === Node.ELEMENT_NODE) {
              const walker = document.createTreeWalker(added, NodeFilter.SHOW_TEXT);
              while (walker.nextNode()) applyTextNode(walker.currentNode, language, englishToKhmer);
              if (added.matches?.('*')) {
                for (const attribute of ATTRIBUTE_NAMES) applyAttribute(added, attribute, language, englishToKhmer, khmerToEnglish);
                added.querySelectorAll?.('*').forEach((element) => {
                  for (const attribute of ATTRIBUTE_NAMES) applyAttribute(element, attribute, language, englishToKhmer, khmerToEnglish);
                });
              }
            }
          }
        }
      });
      observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTE_NAMES });

      setLanguage(language, language === 'km');
      return { pageId: page.recordId, coverage: page.coverage, pairCount: allPairs.length, language };
    } catch (error) {
      console.warn('[archive-language] Khmer draft switch could not load:', error);
      document.documentElement.dataset.archiveLanguageUnavailable = 'true';
      return { unavailable: true, error: String(error) };
    }
  })();
})();
