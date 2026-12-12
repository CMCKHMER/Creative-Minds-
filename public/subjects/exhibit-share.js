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
    .exhibit-page-share { position: fixed; left: 12px; bottom: 12px; z-index: 2147482500; max-width: min(360px, calc(100vw - 24px)); color: #f8fafc; font: 500 12px/1.4 system-ui, sans-serif; }
    .exhibit-page-share__toggle { min-height: 42px; padding: 9px 14px; border: 1px solid rgba(117, 212, 232, .72); border-radius: 999px; background: #102b45; color: #fff; font: 700 12px/1.2 system-ui, sans-serif; box-shadow: 0 3px 14px rgba(0,0,0,.34); cursor: pointer; }
    .exhibit-page-share__menu { display: flex; flex-wrap: wrap; gap: 7px; max-height: min(55vh, 360px); overflow-y: auto; margin-bottom: 8px; padding: 10px; border: 1px solid rgba(117, 212, 232, .42); border-radius: 14px; background: rgba(12, 27, 44, .97); box-shadow: 0 4px 22px rgba(0,0,0,.4); }
    .exhibit-page-share__menu[hidden] { display: none; }
    .exhibit-page-share__status { margin: 5px 0 0; color: #fff; text-shadow: 0 1px 3px #000; }
  `;
  const style = document.createElement('style');
  style.textContent = styles;
  document.head.appendChild(style);

  function getContent(root) {
    const titleNode = root.querySelector('.hx-chapter-title, #hcTitle, #ppDrawerTitle, #ppCardTitle, #drawerTitle, #card-title, #hs-title, #panel-title, #inspName, h1, h2, h3');
    const metaTitle = document.querySelector('meta[property="og:title"]')?.content;
    const title = root.dataset.shareTitle || (root === document.body && metaTitle) || (titleNode && titleNode.textContent.trim()) || document.title.replace(/\s*[—|].*$/, '').trim();
    const descriptionNode = root.querySelector('.hx-summary, #hcShortDesc, #hcSignificance, #ppDrawerOverview, #ppCardDesc, #drawerBody, #card-summary, #hs-body, #panel-body, #panel-story, #inspSummary, p');
    const metaDescription = document.querySelector('meta[name="description"]')?.content;
    const description = root.dataset.shareDescription || (root === document.body && metaDescription) || (descriptionNode ? descriptionNode.textContent.trim().replace(/\s+/g, ' ').slice(0, 600) : '');
    return { title, description };
  }

  function makeShareUrls(root) {
    const { title, description } = getContent(root);
    const url = window.location.href.split('#')[0];
    const text = [title, description].filter(Boolean).join(' — ');
    const encodedUrl = encodeURIComponent(url);
    const encodedText = encodeURIComponent(text);
    const encodedTitle = encodeURIComponent(title);
    const previewImage = document.querySelector('meta[property="og:image"]')?.content;
    const encodedImage = previewImage ? encodeURIComponent(previewImage) : '';
    return [
      ['Telegram', `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`],
      ['WhatsApp', `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`],
      ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`],
      ['X', `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`],
      ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`],
      ['Reddit', `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`],
      ['Pinterest', `https://pinterest.com/pin/create/button/?url=${encodedUrl}&description=${encodedText}${encodedImage ? `&media=${encodedImage}` : ''}`],
      ['Google Classroom', `https://classroom.google.com/share?url=${encodedUrl}`],
      ['Microsoft Teams', `https://teams.microsoft.com/share?href=${encodedUrl}&msgText=${encodedText}`],
      ['Email', `mailto:?subject=${encodedTitle}&body=${encodeURIComponent(`${text}\n\n${url}`)}`]
    ];
  }

  function addTikTokShareButton(root, menu, status) {
    const button = document.createElement('button');
    button.className = 'exhibit-share__copy';
    button.type = 'button';
    button.textContent = 'TikTok';
    button.setAttribute('aria-label', 'Share this archive page to TikTok using your device share sheet');
    button.title = 'On supported phones, choose TikTok from the system share sheet.';
    button.addEventListener('click', async function () {
      const { title, description } = getContent(root);
      const url = window.location.href.split('#')[0];
      const text = [title, description].filter(Boolean).join(' — ');
      try {
        if (typeof navigator.share === 'function') {
          await navigator.share({ title, text, url });
          status.textContent = 'Shared with your device share sheet. Choose TikTok there when it is available.';
          return;
        }
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard is unavailable.');
        await navigator.clipboard.writeText(`${text}\n${url}`);
        status.textContent = 'Link copied. Open TikTok and paste it into a message or post; direct website posting is not available here.';
      } catch (error) {
        if (error && error.name === 'AbortError') return;
        try {
          if (!navigator.clipboard?.writeText) throw new Error('Clipboard is unavailable.');
          await navigator.clipboard.writeText(`${text}\n${url}`);
          status.textContent = 'Link copied. Open TikTok and paste it into a message or post; direct website posting is not available here.';
        } catch (_) {
          status.textContent = `Could not open the share sheet. Copy this page URL for TikTok: ${url}`;
        }
      }
    });
    menu.appendChild(button);
    return button;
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
    const status = document.createElement('p');
    status.className = 'exhibit-share__status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');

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
    addTikTokShareButton(root, menu, status);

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

  function installPageShare() {
    if (document.getElementById('exhibit-page-share')) return;
    const wrapper = document.createElement('section');
    wrapper.id = 'exhibit-page-share';
    wrapper.className = 'exhibit-page-share';
    wrapper.setAttribute('aria-label', 'Share this archive page');

    const toggle = document.createElement('button');
    toggle.className = 'exhibit-page-share__toggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.textContent = '↗ Share page';
    const menu = document.createElement('div');
    menu.className = 'exhibit-page-share__menu';
    menu.hidden = true;
    menu.setAttribute('aria-label', 'Page sharing options');
    const status = document.createElement('p');
    status.className = 'exhibit-page-share__status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');

    const moreApps = document.createElement('button');
    moreApps.className = 'exhibit-share__copy';
    moreApps.type = 'button';
    moreApps.textContent = 'More apps…';
    moreApps.addEventListener('click', async function () {
      const { title, description } = getContent(document.body);
      const url = window.location.href.split('#')[0];
      try {
        if (!navigator.share) throw new Error('Native sharing is not available.');
        await navigator.share({ title, text: description || title, url });
      } catch (error) {
        if (error && error.name === 'AbortError') return;
        status.textContent = 'Use a sharing option below, or copy the page link.';
      }
    });
    menu.appendChild(moreApps);
    addTikTokShareButton(document.body, menu, status);

    const shareLinks = [];
    makeShareUrls(document.body).forEach(function ([label, href]) {
      const link = document.createElement('a');
      link.className = 'exhibit-share__link';
      link.textContent = label;
      link.href = href;
      link.setAttribute('aria-label', `Share archive page using ${label}`);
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
    copy.textContent = 'Copy page link';
    copy.addEventListener('click', async function () {
      const { title } = getContent(document.body);
      const url = window.location.href.split('#')[0];
      try {
        await navigator.clipboard.writeText(`${title}\n${url}`);
        status.textContent = 'Page link copied.';
      } catch (_) {
        status.textContent = `Copy is unavailable. Copy this page URL: ${url}`;
      }
    });
    menu.appendChild(copy);
    wrapper.append(menu, toggle, status);
    document.body.appendChild(wrapper);

    toggle.addEventListener('click', function () {
      const open = menu.hidden;
      menu.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      if (open) {
        status.textContent = '';
        const currentUrls = new Map(makeShareUrls(document.body));
        shareLinks.forEach(({ label, link }) => { link.href = currentUrls.get(label); });
      }
    });
  }

  function scan() {
    installPageShare();
    panelSelectors.forEach(function (selector) {
      document.querySelectorAll(selector).forEach(install);
    });
  }

  scan();
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
})();
