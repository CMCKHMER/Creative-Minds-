/* Shared sharing controls for the standalone Khmer heritage exhibits. */
(function () {
  'use strict';

  const panelSelectors = [
    '#angkorHotspotCard', '#angkorSideDrawer', '#flagInfoDrawer', '#card',
    '#info-drawer', '#hotspot-card', '#architecture-drawer', '#museum-label-card',
    '#ppLandmarkCard', '#ppDetailDrawer', '#siteInspectorCard', '#museumShareTarget', '#webgl-fallback', '[data-exhibit-share]'
  ];
  const styles = `
    .exhibit-share { position: relative; z-index: 5; margin-top: 12px; padding-top: 10px; border-top: 1px solid rgba(200, 162, 74, .25); font: 500 12px/1.45 system-ui, sans-serif; color: inherit; pointer-events: auto; }
    #museumShareTarget { flex-wrap: wrap; max-width: calc(100vw - 24px); }
    #museumShareTarget .exhibit-share { margin-top: 0; padding: 0; border: 0; }
    .exhibit-share__toggle { min-height: 42px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; padding: 8px 13px; border: 1px solid rgba(200, 162, 74, .48); border-radius: 999px; background: rgba(200, 162, 74, .12); color: inherit; font: 700 11px/1.2 system-ui, sans-serif; letter-spacing: .06em; cursor: pointer; touch-action: manipulation; }
    .exhibit-share__toggle:hover, .exhibit-share__toggle:focus-visible { border-color: rgba(200, 162, 74, .9); outline: 2px solid rgba(200, 162, 74, .48); outline-offset: 2px; }
    .exhibit-share__menu { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 9px; }
    .exhibit-share__menu[hidden] { display: none; }
    .exhibit-share__link, .exhibit-share__copy { min-height: 40px; display: inline-flex; align-items: center; justify-content: center; padding: 7px 10px; border: 1px solid rgba(127, 127, 127, .35); border-radius: 10px; color: inherit; background: rgba(127, 127, 127, .08); font: 600 11px/1.25 system-ui, sans-serif; text-decoration: none; cursor: pointer; touch-action: manipulation; }
    .exhibit-share__link:hover, .exhibit-share__copy:hover, .exhibit-share__link:focus-visible, .exhibit-share__copy:focus-visible { border-color: rgba(200, 162, 74, .8); outline: 2px solid rgba(200, 162, 74, .38); outline-offset: 1px; }
    .exhibit-share__status { min-height: 1.3em; margin: 6px 0 0; font-size: 11px; opacity: .85; }
  `;
  const style = document.createElement('style');
  style.textContent = styles;
  document.head.appendChild(style);

  function getContent(root) {
    const titleNode = root.querySelector('.hx-chapter-title, #hcTitle, #ppDrawerTitle, #ppCardTitle, #drawerTitle, #card-title, #hs-title, #panel-title, #inspName, h1, h2, h3');
    const title = root.dataset.shareTitle || (titleNode && titleNode.textContent.trim()) || document.title.replace(/\s*[—|].*$/, '').trim();
    const descriptionNode = root.querySelector('.hx-summary, #hcShortDesc, #hcSignificance, #ppDrawerOverview, #ppCardDesc, #drawerBody, #card-summary, #hs-body, #panel-body, #panel-story, #inspSummary, p');
    const description = root.dataset.shareDescription || (descriptionNode ? descriptionNode.textContent.trim().replace(/\s+/g, ' ').slice(0, 600) : '');
    return { title, description };
  }

  function makeShareUrls(root) {
    const { title, description } = getContent(root);
    const url = window.location.href.split('#')[0];
    const text = [title, description].filter(Boolean).join(' — ');
    const encodedUrl = encodeURIComponent(url);
    const encodedText = encodeURIComponent(text);
    const encodedTitle = encodeURIComponent(title);
    return [
      ['Telegram', `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`],
      ['WhatsApp', `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`],
      ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`],
      ['X', `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`],
      ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`],
      ['Reddit', `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`],
      ['Pinterest', `https://pinterest.com/pin/create/button/?url=${encodedUrl}&description=${encodedText}`],
      ['Google Classroom', `https://classroom.google.com/share?url=${encodedUrl}`],
      ['Microsoft Teams', `https://teams.microsoft.com/share?href=${encodedUrl}&msgText=${encodedText}`],
      ['Email', `mailto:?subject=${encodedTitle}&body=${encodeURIComponent(`${text}\n\n${url}`)}`]
    ];
  }

  function install(root) {
    if (root.querySelector('.exhibit-share')) return;
    const wrapper = document.createElement('section');
    wrapper.className = 'exhibit-share';
    wrapper.setAttribute('aria-label', 'Share this exhibit information');

    const toggle = document.createElement('button');
    toggle.className = 'exhibit-share__toggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.textContent = '↗ Share this information';
    const menu = document.createElement('div');
    menu.className = 'exhibit-share__menu';
    menu.hidden = true;
    menu.setAttribute('aria-label', 'Sharing options');

    const nativeShare = document.createElement('button');
    nativeShare.className = 'exhibit-share__copy';
    nativeShare.type = 'button';
    nativeShare.textContent = 'More apps…';
    nativeShare.addEventListener('click', async function () {
      const { title, description } = getContent(root);
      const url = window.location.href.split('#')[0];
      try {
        if (!navigator.share) throw new Error('Native sharing is not supported here.');
        await navigator.share({ title, text: description || title, url });
      } catch (error) {
        if (error && error.name === 'AbortError') return;
        status.textContent = 'Use a sharing option below, or copy the exhibit link.';
      }
    });
    menu.appendChild(nativeShare);

    const shareLinks = [];
    makeShareUrls(root).forEach(function ([label, href]) {
      const link = document.createElement('a');
      link.className = 'exhibit-share__link';
      link.textContent = label;
      link.href = href;
      link.setAttribute('aria-label', `Share exhibit using ${label}`);
      if (!href.startsWith('mailto:')) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      shareLinks.push({ label, link });
      menu.appendChild(link);
    });

    const copy = document.createElement('button');
    copy.className = 'exhibit-share__copy';
    copy.type = 'button';
    copy.textContent = 'Copy for Classroom / LMS';
    const status = document.createElement('p');
    status.className = 'exhibit-share__status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    copy.addEventListener('click', async function () {
      const { title, description } = getContent(root);
      const value = `${title}${description ? `\n${description}` : ''}\n${window.location.href.split('#')[0]}`;
      try {
        await navigator.clipboard.writeText(value);
        status.textContent = 'Copied — paste into Google Classroom, Moodle, Canvas, Blackboard, or another LMS.';
      } catch (_) {
        status.textContent = 'Copy is unavailable. Select and copy the exhibit link from your browser.';
      }
    });
    menu.appendChild(copy);
    wrapper.append(toggle, menu, status);
    const contentTarget = root.querySelector(':scope > .overflow-y-auto') || root;
    contentTarget.appendChild(wrapper);

    toggle.addEventListener('click', function () {
      const open = menu.hidden;
      menu.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      if (open) {
        status.textContent = '';
        const currentUrls = new Map(makeShareUrls(root));
        shareLinks.forEach(({ label, link }) => { link.href = currentUrls.get(label); });
      }
    });
  }

  function scan() {
    panelSelectors.forEach(function (selector) {
      document.querySelectorAll(selector).forEach(install);
    });
  }

  scan();
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
})();
