/* Reusable, data-driven Cambodian heritage viewer interface. No 3D engine or scene ownership. */
(function (global) {
  'use strict';

  const css = `
    .hx-system { position: fixed; inset: 0; z-index: 35; pointer-events: none; color: #f2eee6; font: 400 13px/1.5 Inter, system-ui, sans-serif; }
    .hx-system * { box-sizing: border-box; }
    .hx-system button { color: inherit; font: inherit; }
    .hx-title { position: absolute; top: clamp(5rem, 12vh, 7.25rem); left: clamp(.75rem, 2vw, 2rem); max-width: min(38rem, calc(100vw - 2rem)); text-shadow: 0 2px 14px #000; pointer-events: none; }
    .hx-title__category { color: #c7a668; text-transform: uppercase; font: 600 9px/1.4 Inter, sans-serif; letter-spacing: .2em; }
    .hx-title__khmer { margin-top: 2px; color: #e3c88f; font: 500 14px/1.7 'Kantumruy Pro', 'Noto Sans Khmer', sans-serif; }
    .hx-title__name { margin: 0; color: #f6f1e8; font: 600 clamp(1.55rem, 3.2vw, 2.5rem)/1.05 'Cormorant Garamond', Georgia, serif; letter-spacing: -.01em; }
    .hx-title__subtitle { margin-top: 3px; color: rgba(242,238,230,.82); font: 400 11px/1.45 Inter, sans-serif; letter-spacing: .035em; }
    .hx-panel { position: absolute; top: 50%; right: clamp(.75rem, 2vw, 2rem); transform: translateY(-50%); width: min(342px, calc(100vw - 2rem)); max-height: min(58dvh, 520px); overflow-y: auto; overscroll-behavior: contain; border: 1px solid rgba(197,163,100,.3); border-radius: 13px; background: linear-gradient(145deg, rgba(20,20,19,.82), rgba(10,10,10,.88)); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); box-shadow: 0 12px 40px rgba(0,0,0,.34); pointer-events: auto; scrollbar-width: thin; scrollbar-color: rgba(197,163,100,.5) transparent; }
    .hx-panel__inner { padding: 13px 14px 12px; }
    .hx-panel__inner.hx-entering { animation: hx-chapter-enter .18s ease-out; }
    @keyframes hx-chapter-enter { from { opacity: .62; transform: translateY(3px); } to { opacity: 1; transform: translateY(0); } }
    .hx-panel__top { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
    .hx-eyebrow { color: #c7a668; font-size: 9px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }
    .hx-title-khmer { margin: 3px 0 0; color: #dfc58f; font: 500 12px/1.7 'Kantumruy Pro', 'Noto Sans Khmer', sans-serif; }
    .hx-chapter-title { margin: 4px 0 0; color: #f4efe6; font: 600 1.34rem/1.08 'Cormorant Garamond', Georgia, serif; }
    .hx-period { margin-top: 4px; color: #b9ae9b; font-size: 10px; }
    .hx-summary { margin: 10px 0 0; color: #e2ded6; font-size: 12px; line-height: 1.55; }
    .hx-facts { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 6px; margin-top: 11px; }
    .hx-fact { min-width: 0; padding: 7px 8px; border: 1px solid rgba(197,163,100,.18); border-radius: 8px; background: rgba(255,255,255,.035); text-align: left; cursor: pointer; }
    .hx-fact:hover, .hx-fact:focus-visible, .hx-fact[aria-expanded="true"] { border-color: rgba(197,163,100,.54); background: rgba(197,163,100,.08); outline: none; }
    .hx-fact__label { display: block; color: #a99a7c; font-size: 8px; font-weight: 700; line-height: 1.4; letter-spacing: .13em; text-transform: uppercase; }
    .hx-fact__value { display: block; margin-top: 2px; color: #ead6ae; font: 500 12px/1.3 Inter, sans-serif; overflow-wrap: anywhere; }
    .hx-fact__detail { display: block; margin-top: 5px; color: #d0c9bd; font-size: 10px; line-height: 1.45; }
    .hx-panel__actions { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin-top: 11px; }
    .hx-button { min-height: 38px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 7px 10px; border: 1px solid rgba(197,163,100,.36); border-radius: 8px; color: #ead6ae !important; background: rgba(197,163,100,.08); font-size: 10px !important; font-weight: 650 !important; letter-spacing: .045em; cursor: pointer; touch-action: manipulation; }
    .hx-button:hover, .hx-button:focus-visible { border-color: rgba(197,163,100,.72); background: rgba(197,163,100,.15); outline: 2px solid rgba(197,163,100,.28); outline-offset: 1px; }
    .hx-button--primary { color: #16130e !important; background: #c3a46b; border-color: #c3a46b; }
    .hx-expanded { margin-top: 12px; padding-top: 10px; border-top: 1px solid rgba(197,163,100,.22); }
    .hx-section + .hx-section { margin-top: 11px; }
    .hx-section h4 { margin: 0 0 4px; color: #c7a668; font-size: 9px; font-weight: 700; letter-spacing: .15em; text-transform: uppercase; }
    .hx-section p { margin: 0 0 7px; color: #d7d2c9; font-size: 11px; line-height: 1.58; }
    .hx-section p:last-child { margin-bottom: 0; }
    .hx-panel[hidden], .hx-fact__detail[hidden], .hx-expanded[hidden], .hx-overview-list[hidden], .hx-hotspot-list[hidden] { display: none !important; }
    .hx-navigator { position: absolute; right: 50%; bottom: max(12px, env(safe-area-inset-bottom)); transform: translateX(50%); display: flex; align-items: center; gap: 7px; padding: 5px; border: 1px solid rgba(197,163,100,.22); border-radius: 12px; background: rgba(12,12,11,.78); -webkit-backdrop-filter: blur(9px); backdrop-filter: blur(9px); pointer-events: auto; }
    .hx-navigator .hx-button { min-height: 40px; white-space: nowrap; }
    .hx-count { min-width: 96px; color: #d5c9ae; text-align: center; font-size: 10px; font-weight: 650; letter-spacing: .08em; }
    .hx-overview-wrap, .hx-hotspot-wrap { position: relative; }
    .hx-overview-list, .hx-hotspot-list { position: absolute; bottom: calc(100% + 8px); left: 50%; transform: translateX(-50%); width: min(300px, calc(100vw - 24px)); max-height: min(42dvh, 300px); overflow-y: auto; padding: 6px; border: 1px solid rgba(197,163,100,.3); border-radius: 11px; background: rgba(14,14,13,.94); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); box-shadow: 0 12px 30px rgba(0,0,0,.35); }
    .hx-overview-item, .hx-hotspot-item { display: flex; width: 100%; min-height: 42px; align-items: center; gap: 10px; padding: 8px 9px; border: 0; border-radius: 7px; background: transparent; text-align: left; cursor: pointer; }
    .hx-overview-item:hover, .hx-hotspot-item:hover, .hx-overview-item[aria-current="step"] { background: rgba(197,163,100,.12); }
    .hx-overview-num { color: #c7a668; font-size: 10px; font-weight: 700; letter-spacing: .1em; }
    .hx-overview-name { color: #eee7d9; font: 600 1rem/1.1 'Cormorant Garamond', Georgia, serif; }
    .hx-companion { position: absolute; left: clamp(.75rem, 2vw, 2rem); bottom: max(68px, calc(env(safe-area-inset-bottom) + 58px)); width: min(450px, calc(100vw - 2rem)); padding: 9px 12px; border-left: 2px solid #b89a61; border-radius: 0 9px 9px 0; background: rgba(10,10,9,.78); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); box-shadow: 0 6px 20px rgba(0,0,0,.22); pointer-events: auto; }
    .hx-companion__label { color: #c5a56c; font-size: 8px; font-weight: 700; letter-spacing: .17em; text-transform: uppercase; }
    .hx-companion__text { margin-top: 2px; color: #e2ded6; font-size: 11px; line-height: 1.45; }
    .hx-companion__actions { display: flex; gap: 6px; margin-top: 5px; }
    .hx-companion__actions .hx-button { min-height: 31px; padding: 4px 8px; font-size: 9px !important; }
    .hx-immersive-toggle { position: absolute; top: max(76px, calc(env(safe-area-inset-top) + 66px)); right: max(12px, env(safe-area-inset-right)); min-height: 38px; padding-inline: 11px; pointer-events: auto; }
    .hx-restore { display: none; position: absolute; top: max(12px, env(safe-area-inset-top)); right: max(12px, env(safe-area-inset-right)); pointer-events: auto; }
    .hx-system.is-immersive > :not(.hx-restore) { display: none !important; }
    .hx-system.is-immersive .hx-restore { display: inline-flex; }
    @media (max-width: 760px) {
      .hx-title { top: 5.2rem; left: .75rem; max-width: min(22rem, calc(100vw - 1.5rem)); }
      .hx-title__khmer { font-size: 12px; }
      .hx-title__name { font-size: clamp(1.65rem, 8vw, 2rem); }
      .hx-title__subtitle { max-width: 29ch; }
      .hx-panel { top: auto; right: .6rem; bottom: max(128px, calc(env(safe-area-inset-bottom) + 120px)); left: .6rem; transform: none; width: auto; max-height: min(38dvh, 330px); border-radius: 12px; }
      .hx-panel__inner { padding: 11px 12px; }
      .hx-summary { margin-top: 7px; font-size: 11px; }
      .hx-facts { margin-top: 8px; }
      .hx-fact { padding: 6px 7px; }
      .hx-navigator { right: .5rem; bottom: max(8px, env(safe-area-inset-bottom)); left: .5rem; transform: none; justify-content: space-between; gap: 4px; padding: 4px; }
      .hx-navigator .hx-button { min-height: 42px; padding-inline: 8px; font-size: 9px !important; }
      .hx-count { min-width: 78px; font-size: 9px; }
      .hx-companion { bottom: max(61px, calc(env(safe-area-inset-bottom) + 56px)); left: .6rem; width: min(440px, calc(100vw - 1.2rem)); padding: 7px 9px; }
      .hx-companion__text { font-size: 10px; }
      .hx-immersive-toggle { top: max(102px, calc(env(safe-area-inset-top) + 92px)); right: 10px; }
    }
    @media (max-height: 650px) and (min-width: 761px) { .hx-panel { max-height: 48dvh; } .hx-title { top: 5.2rem; } }
    @media (prefers-reduced-motion: reduce) { .hx-system *, .hx-system *::before, .hx-system *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; animation-duration: .01ms !important; } }
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function button(label, className, onClick, attrs) {
    const node = el('button', `hx-button${className ? ` ${className}` : ''}`, label);
    node.type = 'button';
    if (attrs) Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    node.addEventListener('click', onClick);
    return node;
  }

  function mount(root, config, handlers) {
    if (!root || !config || !Array.isArray(config.chapters) || !config.chapters.length) return null;
    const actions = handlers || {};
    const system = el('div', 'hx-system');
    const title = el('header', 'hx-title');
    const category = el('div', 'hx-title__category', config.category || 'Khmer Heritage Archive');
    const khmerTitle = el('div', 'hx-title__khmer', config.khmerTitle || '');
    khmerTitle.lang = 'km';
    const englishTitle = el('h1', 'hx-title__name', config.title || 'Heritage Explorer');
    const subtitle = el('p', 'hx-title__subtitle', config.subtitle || '');
    title.append(category, khmerTitle, englishTitle, subtitle);

    const panel = el('aside', 'hx-panel');
    panel.setAttribute('aria-label', 'Historical information');
    panel.dataset.exhibitShare = 'true';
    const panelInner = el('div', 'hx-panel__inner');
    const panelTop = el('div', 'hx-panel__top');
    const headingWrap = el('div', 'hx-panel__heading');
    const eyebrow = el('div', 'hx-eyebrow');
    const chapterKhmer = el('p', 'hx-title-khmer');
    chapterKhmer.lang = 'km';
    const chapterTitle = el('h2', 'hx-chapter-title');
    const period = el('div', 'hx-period');
    headingWrap.append(eyebrow, chapterKhmer, chapterTitle, period);
    const hidePanel = button('×', '', () => { panel.hidden = true; }, { 'aria-label': 'Close history panel' });
    panelTop.append(headingWrap, hidePanel);
    const summary = el('p', 'hx-summary');
    summary.classList.add('hx-summary');
    const facts = el('div', 'hx-facts');
    const panelActions = el('div', 'hx-panel__actions');
    const expandButton = button('Read full history', 'hx-button--primary', () => {
      const expanded = expandedContent.hidden;
      expandedContent.hidden = !expanded;
      expandButton.textContent = expanded ? 'Show less' : 'Read full history';
      expandButton.setAttribute('aria-expanded', String(expanded));
    }, { 'aria-expanded': 'false' });
    const structureToggle = button('Explore structure', '', () => {
      hotspotList.hidden = !hotspotList.hidden;
      structureToggle.setAttribute('aria-expanded', String(!hotspotList.hidden));
    }, { 'aria-expanded': 'false' });
    const expandedContent = el('div', 'hx-expanded');
    expandedContent.hidden = true;
    panelInner.append(panelTop, summary, facts, panelActions, expandedContent);
    panel.appendChild(panelInner);

    const hotspotList = el('div', 'hx-hotspot-list');
    hotspotList.hidden = true;
    hotspotList.setAttribute('role', 'group');
    hotspotList.setAttribute('aria-label', 'Explore structure locations');
    (config.hotspots || []).forEach((spot) => {
      const item = el('button', 'hx-hotspot-item');
      item.type = 'button';
      item.textContent = spot.label || spot.title || spot.id;
      item.addEventListener('click', () => {
        if (actions.onHotspotSelect) actions.onHotspotSelect(spot);
        else if (spot.chapterId && actions.onChapterSelect) actions.onChapterSelect(spot.chapterId);
        hotspotList.hidden = true;
        structureToggle.setAttribute('aria-expanded', 'false');
      });
      hotspotList.appendChild(item);
    });
    const hotspotWrap = el('div', 'hx-hotspot-wrap');
    hotspotWrap.append(structureToggle, hotspotList);
    panelActions.append(expandButton, hotspotWrap);

    const nav = el('nav', 'hx-navigator');
    nav.setAttribute('aria-label', 'Chapter navigation');
    const previous = button('← Previous', '', () => selectChapter(index - 1));
    const count = el('span', 'hx-count');
    count.setAttribute('aria-live', 'polite');
    const overviewWrap = el('div', 'hx-overview-wrap');
    const overviewToggle = button('Chapters ▴', '', () => {
      overview.hidden = !overview.hidden;
      overviewToggle.setAttribute('aria-expanded', String(!overview.hidden));
    }, { 'aria-expanded': 'false' });
    const overview = el('div', 'hx-overview-list');
    overview.hidden = true;
    overview.setAttribute('role', 'listbox');
    overview.setAttribute('aria-label', 'All chapters');
    const next = button('Next →', '', () => selectChapter(index + 1));
    overviewWrap.append(overviewToggle, overview);
    nav.append(previous, count, overviewWrap, next);

    const companion = el('aside', 'hx-companion');
    companion.setAttribute('aria-label', 'Archive Companion');
    const companionLabel = el('div', 'hx-companion__label', 'Archive Companion');
    const companionText = el('p', 'hx-companion__text');
    const companionActions = el('div', 'hx-companion__actions');
    const learnMore = button('Learn more', '', () => {
      panel.hidden = false;
      expandedContent.hidden = false;
      expandButton.textContent = 'Show less';
      expandButton.setAttribute('aria-expanded', 'true');
    });
    const related = button('Related chapter →', '', () => {
      const chapter = config.chapters[index];
      if (chapter && chapter.suggestNextId) selectChapter(config.chapters.findIndex((item) => item.id === chapter.suggestNextId));
    });
    companionActions.append(learnMore, related);
    companion.append(companionLabel, companionText, companionActions);

    const immersive = button('Hide UI', 'hx-immersive-toggle', () => setImmersive(true));
    const restore = button('Show interface', 'hx-restore', () => setImmersive(false));
    system.append(title, panel, nav, companion, immersive, restore);
    root.appendChild(system);

    let index = 0;
    let expandedFacts = new Set();
    function renderChapter() {
      const chapter = config.chapters[index];
      if (!chapter) return;
      panelInner.classList.remove('hx-entering');
      void panelInner.offsetWidth;
      panelInner.classList.add('hx-entering');
      panel.hidden = false;
      expandedContent.hidden = true;
      expandButton.setAttribute('aria-expanded', 'false');
      eyebrow.textContent = chapter.chapterBadge || `CHAPTER ${String(index + 1).padStart(2, '0')}`;
      chapterKhmer.textContent = chapter.khmer || '';
      chapterTitle.textContent = chapter.title || chapter.shortLabel || '';
      period.textContent = chapter.period || config.period || '';
      const paragraphs = chapter.paragraphs || [];
      summary.textContent = chapter.summary || paragraphs[0] || chapter.guideLine || '';
      facts.replaceChildren();
      expandedFacts = new Set();
      (chapter.facts || []).slice(0, 4).forEach((fact, factIndex) => {
        const card = el('button', 'hx-fact');
        card.type = 'button';
        card.setAttribute('aria-expanded', 'false');
        const label = el('span', 'hx-fact__label', fact.label || 'Historical detail');
        const value = el('span', 'hx-fact__value', fact.value || '');
        const detail = el('span', 'hx-fact__detail', fact.detail || `${fact.label || 'Detail'}: ${fact.value || ''}`);
        detail.hidden = true;
        card.append(label, value, detail);
        card.addEventListener('click', () => {
          const open = detail.hidden;
          detail.hidden = !open;
          card.setAttribute('aria-expanded', String(open));
          if (open) expandedFacts.add(factIndex); else expandedFacts.delete(factIndex);
        });
        facts.appendChild(card);
      });

      expandedContent.replaceChildren();
      if (paragraphs.length) {
        const overviewSection = el('section', 'hx-section');
        overviewSection.appendChild(el('h4', '', 'Overview'));
        paragraphs.forEach((text) => overviewSection.appendChild(el('p', '', text)));
        expandedContent.appendChild(overviewSection);
      }
      (chapter.sections || []).forEach((section) => {
        if (!section.content || (Array.isArray(section.content) && !section.content.length)) return;
        const sectionEl = el('section', 'hx-section');
        sectionEl.appendChild(el('h4', '', section.heading));
        (Array.isArray(section.content) ? section.content : [section.content]).forEach((text) => sectionEl.appendChild(el('p', '', text)));
        expandedContent.appendChild(sectionEl);
      });
      if (chapter.relatedLocations && chapter.relatedLocations.length) {
        const sectionEl = el('section', 'hx-section');
        sectionEl.appendChild(el('h4', '', 'Related locations'));
        chapter.relatedLocations.forEach((place) => sectionEl.appendChild(el('p', '', place)));
        expandedContent.appendChild(sectionEl);
      }
      if (chapter.sources && chapter.sources.length) {
        const sectionEl = el('section', 'hx-section');
        sectionEl.appendChild(el('h4', '', 'Sources / references'));
        chapter.sources.forEach((source) => sectionEl.appendChild(el('p', '', source)));
        expandedContent.appendChild(sectionEl);
      }
      if (expandedContent.childElementCount <= 1) {
        // Keep the user's existing full narrative available without inventing sections.
        expandedContent.hidden = true;
        expandButton.hidden = paragraphs.length <= 1;
      } else {
        expandButton.hidden = false;
      }
      expandButton.textContent = expandedContent.hidden ? 'Read full history' : 'Show less';
      expandButton.setAttribute('aria-expanded', String(!expandedContent.hidden));
      companionText.textContent = chapter.guideLine || chapter.summary || paragraphs[0] || '';
      related.hidden = !chapter.suggestNextId;
      related.textContent = chapter.suggestPrompt ? chapter.suggestPrompt.replace(/\s*→\s*$/, '') : 'Related chapter →';
      count.textContent = `CHAPTER ${String(index + 1).padStart(2, '0')} OF ${String(config.chapters.length).padStart(2, '0')}`;
      overview.querySelectorAll('.hx-overview-item').forEach((item, itemIndex) => item.setAttribute('aria-current', itemIndex === index ? 'step' : 'false'));
      if (actions.onChapterChange) actions.onChapterChange(chapter);
    }

    function selectChapter(nextIndex) {
      const boundedIndex = (nextIndex + config.chapters.length) % config.chapters.length;
      const chapter = config.chapters[boundedIndex];
      if (!chapter) return;
      index = boundedIndex;
      renderChapter();
      overview.hidden = true;
      overviewToggle.setAttribute('aria-expanded', 'false');
      if (actions.onChapterSelect) actions.onChapterSelect(chapter.id, chapter);
    }

    config.chapters.forEach((chapter, chapterIndex) => {
      const item = el('button', 'hx-overview-item');
      item.type = 'button';
      item.setAttribute('role', 'option');
      item.setAttribute('aria-current', chapterIndex === index ? 'step' : 'false');
      item.append(el('span', 'hx-overview-num', String(chapterIndex + 1).padStart(2, '0')),
        el('span', 'hx-overview-name', chapter.shortLabel || chapter.title || chapter.id));
      item.addEventListener('click', () => selectChapter(chapterIndex));
      overview.appendChild(item);
    });

    function setImmersive(value) {
      system.classList.toggle('is-immersive', value);
      if (actions.onImmersiveChange) actions.onImmersiveChange(value);
    }
    renderChapter();

    return {
      updateChapter(id) {
        const nextIndex = config.chapters.findIndex((chapter) => chapter.id === id);
        if (nextIndex !== -1 && nextIndex !== index) { index = nextIndex; renderChapter(); }
      },
      setImmersive,
      destroy() { system.remove(); }
    };
  }

  global.CMCHeritageExplorer = Object.freeze({ mount });
})(window);
