/*
 * CMC shared page runtime — one copy of the blocks that used to be
 * copy-pasted into all 23 biweek-planner pages (and the generation
 * template). Loaded synchronously from <head>, so everything it defines
 * (toggleTheme, cmcTrack, CMC) is available to inline scripts below,
 * exactly like the original inline blocks were.
 *
 * Contains:
 *   1. Analytics bootstrap (gtag + cmcTrack) — GA id from window.CMC_GA_ID
 *      if set, else the default placeholder.
 *   2. Teacher/Student mode badge (was #cmc-role-gate).
 *   3. Theme toggle + persisted restore — synced with the main site's
 *      "cmc-theme" key (legacy "biweek-theme" kept as fallback).
 *   4. Share button — injects its own markup, so pages no longer carry it.
 *   5. CMC.submitDrill(opts) — Firestore REST drill-score submission.
 *   6. Test Security (Dec 2026) — Test Security Notice panel + full-screen
 *      lock + 3-Strike Warning System for every biweek-planner test page
 *      (see the section below for the activation scope).
 *
 * Behavior-identical to the extracted originals; fixes now land here once.
 */
(function (global) {
  'use strict';

  /* ── 1. Analytics bootstrap ─────────────────────────────────────── */
  var GA_ID = global.CMC_GA_ID || 'G-XXXXXXXXXX';

  /* ── 1b. Student-name self-heal ─────────────────────────────────── */
  // An email is NEVER a display name (owner report: "students that sign in
  // with their gmail are not showing names on the completion ticker").
  // Sessions created before the auth fix may still carry the account
  // address in cmc-student-name — heal it once here so every static page
  // (prefill, submissions, toasts) sees a real name. Idempotent: a real
  // name is never touched, the email stays in cmc-student-email.
  function cmcLooksLikeEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim());
  }
  function cmcFriendlyNameFromEmail(email) {
    var local = String(email || '').split('@')[0].trim();
    if (!local) return '';
    var words = local.split(/[._+\-]+/).map(function (w) { return w.trim(); }).filter(Boolean);
    if (!words.length) return local.slice(0, 40);
    return words.map(function (w) { return (w.charAt(0).toUpperCase() + w.slice(1)).slice(0, 40); }).join(' ').trim().slice(0, 40);
  }
  function cmcHealStoredName() {
    try {
      var stored = localStorage.getItem('cmc-student-name') || '';
      if (!cmcLooksLikeEmail(stored)) return;
      var healed = cmcFriendlyNameFromEmail(stored);
      if (healed) localStorage.setItem('cmc-student-name', healed);
      else localStorage.removeItem('cmc-student-name');
    } catch (e) { /* private mode — nothing to heal */ }
  }
  cmcHealStoredName();
  // Exposed for the homework worksheets' inline submit blocks (prefill +
  // submit-time guard) and for any page that wants the same rule.
  global.CMC_FNAME = {
    looksLikeEmail: cmcLooksLikeEmail,
    friendlyFromEmail: cmcFriendlyNameFromEmail,
    heal: cmcHealStoredName,
  };

  // No real measurement ID configured (the placeholder is still in place) →
  // do not load Google's tag at all. Loading it with 'G-XXXXXXXXXX' cost a
  // third-party request on every static page and measured nothing. Set
  // window.CMC_GA_ID = 'G-…' before this script to switch analytics on.
  var GA_ENABLED = /^G-[A-Z0-9]{6,}$/.test(GA_ID) && GA_ID !== 'G-XXXXXXXXXX';
  global.dataLayer = global.dataLayer || [];
  function gtag() { global.dataLayer.push(arguments); }
  global.gtag = gtag;
  if (GA_ENABLED) {
    var gaLoader = document.createElement('script');
    gaLoader.async = true;
    gaLoader.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(gaLoader);
    gtag('js', new Date());
    gtag('config', GA_ID, { send_page_view: true });
  }
  // cmcTrack helper — safe to call before/after gtag loads.
  global.cmcTrack = function (ev, params) {
    try { if (typeof global.gtag === 'function') { global.gtag('event', ev, params || {}); } } catch (e) {}
  };

  /* ── 2. Role indicator badge ────────────────────────────────────── */
  global.CMC_IS_TEACHER = false; // fail-closed — verified server-side below
  var CMC_TEACHER_BADGE_CSS = 'position:fixed;top:62px;right:16px;z-index:99994;display:flex;align-items:center;gap:6px;padding:6px 12px;border-radius:8px;font-size:11px;font-weight:600;background:rgba(52,211,153,0.12);color:#6ee7b7;border:1px solid rgba(52,211,153,0.35);backdrop-filter:blur(8px);font-family:Inter,sans-serif;letter-spacing:0.02em;';
  var CMC_STUDENT_BADGE_CSS = 'position:fixed;top:62px;right:16px;z-index:99994;display:flex;align-items:center;gap:6px;padding:6px 12px;border-radius:8px;font-size:11px;font-weight:600;background:rgba(34,211,238,0.10);color:#67e8f9;border:1px solid rgba(34,211,238,0.30);backdrop-filter:blur(8px);font-family:Inter,sans-serif;letter-spacing:0.02em;';

  /* Server-verified teacher check for these standalone pages — identical
     contract to the worksheets: the ONLY proof is that Firestore's own
     rules (isCmcTeacher) accept the session's Bearer token on a
     teachers-only read. localStorage 'cmc-student-role' is never trusted. */
  function cmcRulesSayTeacher(tok) {
    return fetch('https://firestore.googleapis.com/v1/projects/creative-minds-cambodia/databases/(default)/documents/assessment_classes?pageSize=1', {
      headers: tok ? { 'Authorization': 'Bearer ' + tok } : {}
    }).then(function (r) { return r.status === 200; }).catch(function () { return false; });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var b = document.createElement('div');
    b.id = 'cmc-role-badge';
    // Fail-closed: everyone paints student until the rules say otherwise.
    b.textContent = 'Student mode';
    b.style.cssText = CMC_STUDENT_BADGE_CSS;
    document.body.appendChild(b);
    function upgrade() {
      global.CMC_IS_TEACHER = true;
      b.textContent = '🎓 Teacher mode';
      b.style.cssText = CMC_TEACHER_BADGE_CSS;
    }
    var tok = null;
    try { tok = localStorage.getItem('cmc-student-token'); } catch (e) {}
    var first = tok ? cmcRulesSayTeacher(tok) : Promise.resolve(false);
    first.then(function (ok) {
      if (ok) { upgrade(); return; }
      refreshFirebaseToken(function (t) {
        if (!t) return;
        cmcRulesSayTeacher(t).then(function (ok2) { if (ok2) upgrade(); });
      });
    });
  });

  /* ── 3. Theme toggle — synced with the main site sun/moon toggle ── */
  /* The main React app persists its light/dark choice under "cmc-theme"
     (applied as an html.light class). These standalone pages used to keep
     their own "biweek-theme" key, so they ignored the main toggle. Now:
       - restore prefers "cmc-theme" and falls back to "biweek-theme"
         (legacy key kept so previously saved choices still apply),
       - toggling writes BOTH keys, so the main site and any stale cached
         copies of these pages stay consistent,
       - a `storage` listener live-follows changes made in other tabs
         (main site toggle or a sibling planner page).                   */
  var THEME_MASTER = 'cmc-theme';
  var THEME_LEGACY = 'biweek-theme';
  function setToggleIcon(light) {
    var btn = document.getElementById('themeToggle');
    if (btn) btn.innerHTML = light ? '<i class="fas fa-moon"></i>' : '<i class="fas fa-sun"></i>';
  }
  global.toggleTheme = function () {
    var goingLight = document.documentElement.getAttribute('data-theme') !== 'light';
    document.documentElement.setAttribute('data-theme', goingLight ? 'light' : 'dark');
    try {
      localStorage.setItem(THEME_MASTER, goingLight ? 'light' : 'dark');
      localStorage.setItem(THEME_LEGACY, goingLight ? 'light' : 'dark');
    } catch (e) {}
    setToggleIcon(goingLight);
    cmcTrack('theme_toggle', { theme: goingLight ? 'light' : 'dark' });
  };
  // Restore the saved theme before first paint of the body content.
  try {
    var saved = localStorage.getItem(THEME_MASTER) || localStorage.getItem(THEME_LEGACY);
    if (saved) {
      document.documentElement.setAttribute('data-theme', saved);
      global.addEventListener('DOMContentLoaded', function () { setToggleIcon(saved === 'light'); });
    }
  } catch (e) {}
  // Live-sync with other tabs: the main site toggle (React) or another
  // planner page changed the shared "cmc-theme" key.
  try {
    global.addEventListener('storage', function (e) {
      if (e.key !== THEME_MASTER || e.newValue == null) return;
      var light = e.newValue === 'light';
      document.documentElement.setAttribute('data-theme', light ? 'light' : 'dark');
      setToggleIcon(light);
    });
  } catch (e) {}

  /* ── 4. Share button (self-injecting) ───────────────────────────── */
  document.addEventListener('DOMContentLoaded', function () {
    if (document.getElementById('cmc-share-btn')) return; // page ships its own markup
    var wrap = document.createElement('div');
    wrap.innerHTML =
      '<button id="cmc-share-btn" title="Share this page" aria-label="Share this page"><i class="fas fa-share-nodes"></i></button>' +
      '<div id="cmc-share-panel" role="menu" aria-label="Share options">' +
      '  <div class="share-title">Share this page</div>' +
      '  <a data-share="facebook" target="_blank" rel="noopener"><i class="fab fa-facebook" style="color:#1877f2"></i> Facebook</a>' +
      '  <a data-share="x" target="_blank" rel="noopener"><i class="fab fa-x-twitter" style="color:#e2e8f0"></i> X (Twitter)</a>' +
      '  <a data-share="whatsapp" target="_blank" rel="noopener"><i class="fab fa-whatsapp" style="color:#25d366"></i> WhatsApp</a>' +
      '  <a data-share="telegram" target="_blank" rel="noopener"><i class="fab fa-telegram" style="color:#229ed9"></i> Telegram</a>' +
      '  <a data-share="linkedin" target="_blank" rel="noopener"><i class="fab fa-linkedin" style="color:#0a66c2"></i> LinkedIn</a>' +
      '  <a data-share="email"><i class="fas fa-envelope" style="color:#f59e0b"></i> Email</a>' +
      '  <hr>' +
      '  <div class="share-copy" id="cmc-share-copy"><i class="fas fa-link" style="color:#67e8f9"></i> <span>Copy link</span></div>' +
      '</div>';
    document.body.appendChild(wrap);

    var btn = document.getElementById('cmc-share-btn');
    var panel = document.getElementById('cmc-share-panel');
    if (!btn || !panel) return;
    btn.addEventListener('click', function (e) { e.stopPropagation(); panel.classList.toggle('open'); });
    document.addEventListener('click', function (e) { if (!panel.contains(e.target) && e.target !== btn) panel.classList.remove('open'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') panel.classList.remove('open'); });
    function buildURL(svc) {
      var u = encodeURIComponent(global.location.href);
      var t = encodeURIComponent(document.title || 'CMC Network practice page');
      if (svc === 'facebook') return 'https://www.facebook.com/sharer/sharer.php?u=' + u;
      if (svc === 'x') return 'https://twitter.com/intent/tweet?url=' + u + '&text=' + t;
      if (svc === 'whatsapp') return 'https://api.whatsapp.com/send?text=' + t + '%20' + u;
      if (svc === 'telegram') return 'https://t.me/share/url?url=' + u + '&text=' + t;
      if (svc === 'linkedin') return 'https://www.linkedin.com/sharing/share-offsite/?url=' + u;
      if (svc === 'email') return 'mailto:?subject=' + t + '&body=' + u;
      return '#';
    }
    panel.querySelectorAll('a[data-share]').forEach(function (a) {
      a.addEventListener('click', function () {
        var svc = a.getAttribute('data-share');
        if (svc === 'email') { a.href = buildURL('email'); return; }
        a.href = buildURL(svc);
        cmcTrack('share_click', { service: svc });
      });
    });
    var copyBtn = document.getElementById('cmc-share-copy');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var label = copyBtn.querySelector('span');
        var done = function () {
          if (label) {
            var orig = label.textContent;
            label.textContent = 'Copied!';
            setTimeout(function () { label.textContent = orig; }, 1500);
          }
        };
        try {
          navigator.clipboard.writeText(global.location.href).then(done).catch(function () { done(); });
          cmcTrack('share_click', { service: 'copy_link' });
        } catch (e) { done(); }
      });
    }
  });

  /* ── 5. Drill score submission (Firestore REST) ─────────────────── */
  global.CMC = global.CMC || {};

  // Firebase web API key for creative-minds-cambodia — same public value as
  // .env.local / src/lib/firebase.ts (web keys are designed to be public;
  // access is controlled by Firestore security rules). Needed here for the
  // securetoken refresh grant on worksheet pages, where no React code runs.
  var FB_API_KEY = global.CMC_FB_API_KEY || 'AIzaSyDNUq0ru99XKh08D887Xk63h36MPOlXWwc';

  /** Exchange the stored refresh token for a fresh ID token; updates
   *  localStorage and calls cb(newToken|null). */
  function refreshFirebaseToken(cb) {
    var rt;
    try { rt = localStorage.getItem('cmc-student-refresh-token'); } catch (e) { rt = null; }
    if (!rt) { cb(null); return; }
    try {
      fetch('https://securetoken.googleapis.com/v1/token?key=' + FB_API_KEY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(rt),
      }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (!d || !d.id_token) { cb(null); return; }
        try {
          localStorage.setItem('cmc-student-token', d.id_token);
          localStorage.setItem('cmc-student-token-expires', String(Date.now() + ((Number(d.expires_in) || 3600) * 1000) - 60000));
          if (d.refresh_token) localStorage.setItem('cmc-student-refresh-token', d.refresh_token);
        } catch (e) {}
        cb(d.id_token);
      }).catch(function () { cb(null); });
    } catch (e) { cb(null); }
  }

  /**
   * Submit a drill attempt for the signed-in student. No-ops silently when
   * there is no session — scoring UI never depends on it. When the stored
   * ID token has expired (they live ~1 hour) it is silently refreshed via
   * the securetoken grant before submitting. opts: { drillSlug?,
   * drillTitle?, drillSource?, scorePct, correctCount, totalCount,
   * durationSeconds? }
   */
  global.CMC.submitDrill = function (opts) {
    try {
      var token = localStorage.getItem('cmc-student-token');
      cmcHealStoredName(); // belt-and-braces — never submit an email-as-name
      var name = localStorage.getItem('cmc-student-name') || '';
      var uid = localStorage.getItem('cmc-student-uid') || '';
      var clsId = localStorage.getItem('cmc-student-classId') || '';
      var exp = Number(localStorage.getItem('cmc-student-token-expires') || '0');
      if (!token || !name || cmcLooksLikeEmail(name)) return;

      // Firestore integer fields reject anything that is not a whole number
      // (a page passing 66.67 got a 400 and the score was silently lost), and
      // the rules require 0–100 — so normalise here, once, for every page.
      var wholeNumber = function (v, min, max) {
        var n = Math.round(Number(v));
        if (!isFinite(n)) n = min;
        return String(Math.min(max, Math.max(min, n)));
      };

      var send = function (tok) {
        if (!tok) return;
        var url = 'https://firestore.googleapis.com/v1/projects/creative-minds-cambodia/databases/(default)/documents/drill_attempts';
        var body = {
          fields: {
            drillSlug: { stringValue: opts.drillSlug || global.location.pathname.split('/').pop() },
            drillTitle: { stringValue: opts.drillTitle || document.title.split('—')[0].trim() },
            drillSource: { stringValue: opts.drillSource || 'biweek-planner' },
            studentName: { stringValue: name },
            studentUid: { stringValue: uid },
            classId: clsId ? { stringValue: clsId } : { nullValue: null },
            durationSeconds: opts.durationSeconds != null ? { integerValue: wholeNumber(opts.durationSeconds, 0, 86400) } : { nullValue: null },
            scorePct: { integerValue: wholeNumber(opts.scorePct, 0, 100) },
            correctCount: { integerValue: wholeNumber(opts.correctCount, 0, 100000) },
            totalCount: { integerValue: wholeNumber(opts.totalCount, 0, 100000) },
            submittedAt: { timestampValue: new Date().toISOString() },
          },
        };
        fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tok },
          body: JSON.stringify(body),
        }).catch(function (e) {});
      };

      if (exp && exp <= Date.now()) {
        // Token aged out — silently refresh, then submit with the new one.
        refreshFirebaseToken(send);
      } else {
        send(token);
      }
    } catch (e) {}
  };

  /* ── 6. Fullscreen runtime (CMC.fs) + shared toast ──────────────── */
  /* Same hardened behavior as the week8 recap drills' built-in engine:
   *   - hidden / inert where fullscreen cannot work (iPhone Safari has no
   *     element fullscreen API; Messenger/FB/IG in-app WebViews block it)
   *   - blocked requests degrade to normal view with a toast, never lock up
   *   - always-visible "Exit fullscreen" button while in fullscreen
   *   - backdrop-filter / body overlay layers neutralized in :fullscreen
   *     (they misrender on some mobile WebViews and hid page content)
   * Pages with their own fullscreen engine (week8 recap drills) are inert:
   * injection is skipped when the page already ships a #fs-exit element. */
  (function () {
    var UA = global.navigator.userAgent || '';
    var IN_APP = /FBAN|FBAV|FB_IAB|FBSV|FBID|Instagram|Line|Zalo|Snapchat|musical_ly|; wv\)|\bwv\)/i.test(UA);
    var IOS = /iP(hone|ad|od)/.test(UA) || (/Macintosh/.test(UA) && global.navigator.maxTouchPoints > 1);
    var rootEl = document.documentElement;
    var HAS_API = !!(rootEl && (rootEl.requestFullscreen || rootEl.webkitRequestFullscreen));

    function supported() { return HAS_API && !IN_APP && !IOS; }
    function isActive() {
      return !!(document.fullscreenElement || document.webkitFullscreenElement);
    }
    function say(msg) {
      if (global.CMC && global.CMC.toast) global.CMC.toast(msg);
    }
    function enter() {
      if (!supported()) return;
      var el = document.documentElement;
      var fn = el.requestFullscreen || el.webkitRequestFullscreen;
      try {
        var p = fn.call(el);
        if (p && p.catch) {
          p.catch(function () { say('Fullscreen was blocked — continuing in normal view.'); });
        }
      } catch (e) { say('Fullscreen is not available here — continuing in normal view.'); }
    }
    function exit() {
      if (!isActive()) return;
      var fn = document.exitFullscreen || document.webkitExitFullscreen;
      try { var p = fn.call(document); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    }
    function toggle() {
      if (isActive()) exit(); else if (supported()) enter();
    }
    global.CMC.fs = { supported: supported, isActive: isActive, enter: enter, exit: exit, toggle: toggle };

    // Lazy toast host — usable before/without the DOM-ready injection.
    function toast(msg) {
      if (!document.body) return;
      var t = document.getElementById('cmc-toast');
      if (!t) { t = document.createElement('div'); t.id = 'cmc-toast'; document.body.appendChild(t); }
      t.textContent = msg;
      t.classList.add('show');
      clearTimeout(toast._t);
      toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
    }
    global.CMC.toast = toast;

    function inject() {
      // Inert on pages that ship their own fullscreen UI (week8 recap drills).
      if (document.getElementById('fs-exit')) return;
      var st = document.createElement('style');
      st.id = 'cmc-fs-style';
      st.textContent =
        'html:fullscreen body::before,html:fullscreen body::after,' +
        'html:-webkit-full-screen body::before,html:-webkit-full-screen body::after{display:none!important}' +
        'html:fullscreen .glass,html:fullscreen .theme-toggle,html:fullscreen .btn,' +
        'html:-webkit-full-screen .glass,html:-webkit-full-screen .theme-toggle,html:-webkit-full-screen .btn{backdrop-filter:none!important}' +
        '#fs-exit{position:fixed;bottom:16px;right:16px;z-index:99996;display:none;align-items:center;gap:6px;padding:9px 14px;border-radius:12px;border:1px solid rgba(248,113,113,.45);background:rgba(30,10,15,.93);color:#fca5a5;font-size:12px;font-weight:700;cursor:pointer;font-family:\'Plus Jakarta Sans\',sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.4)}' +
        '#fs-exit:hover{background:rgba(60,15,25,.96);color:#fff}' +
        'html[data-theme="light"] #fs-exit{background:rgba(255,255,255,.97);border-color:rgba(225,29,72,.4);color:#e11d48;box-shadow:0 8px 24px rgba(0,0,0,.12)}' +
        '#cmc-toast{position:fixed;left:50%;bottom:78px;transform:translateX(-50%) translateY(8px);z-index:99997;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;padding:10px 16px;border-radius:12px;font-size:13px;font-weight:600;font-family:\'Plus Jakarta Sans\',sans-serif;background:rgba(2,6,23,.95);color:#e2e8f0;border:1px solid rgba(56,189,248,.35);box-shadow:0 10px 30px rgba(0,0,0,.45);max-width:88vw;text-align:center}' +
        '#cmc-toast.show{opacity:1;transform:translateX(-50%) translateY(0)}' +
        'html[data-theme="light"] #cmc-toast{background:rgba(255,255,255,.98);color:#1e293b;border-color:rgba(2,132,199,.35)}';
      document.head.appendChild(st);

      var exitBtn = document.createElement('button');
      exitBtn.id = 'fs-exit';
      exitBtn.type = 'button';
      exitBtn.innerHTML = '<i class="fas fa-compress"></i> Exit fullscreen';
      exitBtn.addEventListener('click', exit);
      document.body.appendChild(exitBtn);

      function onChange() {
        var on = isActive();
        exitBtn.style.display = on ? 'inline-flex' : 'none';
        var tog = document.getElementById('fsToggle');
        if (tog) {
          var ico = tog.querySelector('i');
          if (ico) ico.className = on ? 'fas fa-compress' : 'fas fa-expand';
          tog.title = on ? 'Exit fullscreen' : 'Fullscreen';
        }
      }
      function onErr() { say('Fullscreen is not available on this device.'); }
      document.addEventListener('fullscreenchange', onChange);
      document.addEventListener('webkitfullscreenchange', onChange);
      document.addEventListener('fullscreenerror', onErr);
      document.addEventListener('webkitfullscreenerror', onErr);

      // Hide the toggle where fullscreen cannot work (in-app WebView, iPhone).
      var tog = document.getElementById('fsToggle');
      if (tog && !supported()) tog.style.display = 'none';
      onChange();
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', inject);
    } else {
      inject();
    }
  })();

  /* ── 6. Test Security — bi-weekly tests (owner request, Dec 2026) ── */
  /* Ports the Mock-test security model to EVERY bi-weekly test and adds the
   * two things the owner asked for:
   *
   *   1. A "Test Security Notice" panel shown BEFORE any test is started:
   *      Important Rules (no screenshots / no copy & paste / no window
   *      switching / no right-click menu) + the 3-Strike Warning System.
   *      The test cannot start until "I Understand & Agree".
   *   2. A full-screen LOCK that lasts until the test is completed: the quiz
   *      form is only usable while full-screen is active; leaving full-screen
   *      records a warning and blocks answering until the student returns.
   *   3. The 3-Strike Warning System: every rule violation shows a warning
   *      overlay; after 3 warnings the test is TERMINATED — form locked,
   *      full-screen released, progress lost, nothing submitted.
   *
   * Activation (deliberately narrow — this file loads on the whole site):
   *   - API exposed on every /biweek-planner/tests/ page
   *     (CMC_TEST_SECURITY.gate/showNotice/arm/…) for any runtime that wants
   *     to drive the flow explicitly.
   *   - PRIVATE test pages (CMC_PRIVATE_TEST / CMC_PRIVATE_SHELL engines,
   *     inline + private-test.js): the engines fetch GET
   *     .../documents/test_submissions/... as their LAST check before
   *     rendering questions and starting the timer. We hold that response
   *     until the notice is agreed to, arm the proctor (inside the click
   *     gesture, so full-screen is allowed) and only then release it — zero
   *     changes needed in the 60+ private test pages.
   *   - PUBLIC invite pages (?invite= links, CMC_INVITE_OK): the notice is
   *     shown over the student-invite.js entry card automatically and the
   *     proctor arms the moment student-invite.js lifts its form lock
   *     (Start pressed) — zero changes needed in student-invite.js. Signed-out
   *     visitors (sign-up card) are untouched.
   *   - TEACHER PREVIEW (private preview renders + verified teachers on
   *     public sealed pages): the same notice is shown labelled as a
   *     preview, with NO proctoring armed, so teachers know students must
   *     agree to it — and can warn their class — before testing.
   *
   * Violations tracked: window_switch (tab hidden / blur / window.open),
   * fullscreen_exit, screenshot (PrintScreen keydown+keyup, Win+Shift+S,
   * Cmd+Shift+3–6 incl. the Ctrl clipboard variants, Ctrl+P / beforeprint),
   * copy_paste (copy/cut/paste/selection/drag + shortcuts),
   * right_click (context menu). Counts live on CMC_TEST_SECURITY.integrity
   * and .strikes, and are merged into the submission's integrity map (see
   * §7b) so the teacher sees them after the test.
   *
   * Honest limit: no web page can BLOCK an OS/device screenshot or an
   * external recording (phone camera, another app, a second screen) — the
   * browser never sees those gestures. What is possible is exactly this:
   * detect the keyboard-driven ones, strike/terminate, and record the
   * attempt. True lockdown needs a managed exam browser/device.
   *
   * Soft limits: static GitHub Pages deploy, so enforcement is client-side —
   * same trade-off as student-invite.js / teacher-gate.js.
   */
  (function () {
    'use strict';
    var isTestPage = (window.location.pathname || '').indexOf('/biweek-planner/tests/') !== -1;
    var API = {
      gate: function (onAgree) { showNotice(onAgree); },
      showNotice: showNotice,
      showPreviewNotice: function () { showNotice(null, { preview: true }); },
      arm: arm,
      complete: complete,
      terminate: terminate,
      isTerminated: function () { return terminated; },
      isRunning: function () { return runningFlag; },
      strikes: 0,
      integrity: { blurs: 0, fsExits: 0, copies: 0, screenshots: 0, contextMenus: 0 }
    };
    if (!isTestPage) return; // homepage / planner hub / other sections: dormant
    window.CMC_TEST_SECURITY = API;

    /* ── state ──────────────────────────────────────────────────────── */
    var noticeShown = false;
    var armed = false;          // proctoring listeners wired
    var runningFlag = false;    // test in progress (strikes count, fs lock on)
    var terminated = false;
    var completed = false;
    var lastStrikeAt = 0;
    var overlayEl = null;       // current full-screen overlay (strike / lock)
    var onTerminateCb = null;
    var pendingRelease = null;  // held engine response (private-engine gate)
    var holdQueued = false;
    var noticePreview = false;  // teacher preview: notice is informational, never arms
    var previewChipEl = null;   // reopen chip left behind in teacher preview

    /* ── helpers (mirror student-invite.js) ─────────────────────────── */
    function isFs() {
      return !!(document.fullscreenElement || document.webkitFullscreenElement);
    }
    function fsSupported() {
      var el = document.documentElement;
      return !!(el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen);
    }
    function running() { return runningFlag && !terminated && !completed; }
    function esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }
    function appRoot() {
      var path = window.location.pathname || '/';
      var at = path.indexOf('/biweek-planner/');
      return at >= 0 ? path.slice(0, at + 1) : '/';
    }
    function palette() {
      var light = document.documentElement.getAttribute('data-theme') === 'light';
      return {
        light: light,
        bg: light ? '#c7d2e0' : '#020617',
        cardBg: light ? '#f8fafc' : 'rgba(255,255,255,.04)',
        rowBg: light ? '#eef2f7' : 'rgba(255,255,255,.05)',
        border: light ? 'rgba(15,23,42,.10)' : 'rgba(255,255,255,.10)',
        text: light ? '#0f172a' : '#f1f5f9',
        muted: light ? '#64748b' : '#94a3b8',
        title: '#ffffff'
      };
    }
    var styleInjected = false;
    function ensureStyles() {
      if (styleInjected) return;
      styleInjected = true;
      var st = document.createElement('style');
      st.id = 'cmc-test-security-style';
      st.textContent =
        '.cmc-sec-locked #test-form{pointer-events:none!important;user-select:none!important;-webkit-user-select:none!important;opacity:.55}' +
        '.cmc-sec-locked #test-form *{pointer-events:none!important}' +
        '.cmc-sec-overlay{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:18px;overflow:auto;box-sizing:border-box}' +
        '.cmc-sec-overlay *{box-sizing:border-box}' +
        '@media (max-width:520px){.cmc-sec-rule-row{padding:12px!important}.cmc-sec-title{font-size:26px!important}}';
      document.documentElement.appendChild(st);
    }

    /* ── rule catalogue (texts from the Test Security Notice) ───────── */
    var RULES = {
      screenshot: { title: 'No Screenshots', icon: 'fa-ban', text: 'Taking screenshots or screen recordings is not allowed.' },
      copy_paste: { title: 'No Copy &amp; Paste', icon: 'fa-clone', text: 'Copying and pasting text is disabled during the test.' },
      window_switch: { title: 'No Window Switching', icon: 'fa-window-restore', text: 'Switching to other applications or browser tabs is prohibited.' },
      right_click: { title: 'No Right-Click Menu', icon: 'fa-arrow-pointer', text: 'Context menu is disabled to prevent cheating.' },
      fullscreen_exit: { title: 'No Window Switching', icon: 'fa-window-restore', text: 'Leaving full-screen mode is treated as leaving the test.' }
    };

    /* ── 1. Test Security Notice panel ──────────────────────────────── */
    function showNotice(onAgree, opts) {
      if (opts && opts.preview) noticePreview = true;
      if (document.getElementById('cmc-sec-notice')) {
        if (!noticePreview && typeof onAgree === 'function') { try { onAgree(); } catch (e) {} }
        return;
      }
      if (noticeShown && !noticePreview) {
        if (typeof onAgree === 'function') { try { onAgree(); } catch (e) {} }
        return;
      }
      noticeShown = true;
      hidePreviewChip();
      ensureStyles();
      var p = palette();
      var wrap = document.createElement('div');
      wrap.id = 'cmc-sec-notice';
      wrap.setAttribute('role', 'dialog');
      wrap.setAttribute('aria-modal', 'true');
      wrap.setAttribute('aria-label', 'Test security notice');
      wrap.className = 'cmc-sec-overlay';
      wrap.style.cssText = 'z-index:100005;background:' + p.bg + ';' +
        'background-image:radial-gradient(ellipse 70% 45% at 50% 0%,rgba(249,115,22,.10),transparent 60%);' +
        "font-family:'Plus Jakarta Sans','Segoe UI',sans-serif;color:" + p.text + ';';
      wrap.innerHTML =
        '<div style="max-width:600px;width:100%;text-align:center">' +
          '<div style="width:64px;height:64px;margin:0 auto;border-radius:18px;display:flex;align-items:center;justify-content:center;' +
          'background:linear-gradient(135deg,#fb923c,#ef4444);box-shadow:0 18px 45px -14px rgba(249,115,22,.65);color:#fff;font-size:28px">' +
          '<i class="fas fa-shield-halved" aria-hidden="true"></i></div>' +
          '<h1 class="cmc-sec-title" style="margin:16px 0 0;font-family:Syne,Plus Jakarta Sans,sans-serif;font-size:32px;font-weight:800;' +
          'letter-spacing:-0.02em;color:' + p.title + ';text-shadow:0 1px 12px rgba(15,23,42,.18)">Test Security Notice</h1>' +
          '<p style="margin:8px 0 0;font-size:13px;color:' + p.muted + '">Please read carefully before proceeding</p>' +
          (noticePreview
            ? '<p style="margin:14px auto 0;max-width:520px;padding:10px 14px;border-radius:12px;background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.45);font-size:12.5px;font-weight:700;line-height:1.55;color:#fbbf24"><i class="fas fa-chalkboard-teacher" aria-hidden="true"></i> Teacher preview — this is the exact notice students see and must agree to before their test. Nothing is armed while you preview.</p>'
            : '') +
          '<div style="margin-top:22px;text-align:left;padding:22px;border-radius:18px;background:' + p.cardBg + ';' +
          'border:1px solid ' + p.border + ';box-shadow:0 30px 80px -42px rgba(2,6,23,.55)">' +
            '<h2 style="margin:0;font-size:16px;font-weight:800;display:flex;align-items:center;gap:8px;color:' + p.text + '">' +
            '<i class="fas fa-triangle-exclamation" style="color:#f59e0b" aria-hidden="true"></i> Important Rules</h2>' +
            '<p style="margin:10px 0 0;font-size:12.5px;line-height:1.6;color:' + p.text + '">To maintain test integrity, the following actions are strictly prohibited during the test:</p>' +
            ruleRow(RULES.screenshot, p) +
            ruleRow(RULES.copy_paste, p) +
            ruleRow(RULES.window_switch, p) +
            ruleRow(RULES.right_click, p) +
            '<div style="margin-top:14px;padding:14px 16px;border-radius:12px;background:rgba(239,68,68,.08);border:1px solid rgba(239,68,68,.28)">' +
              '<p style="margin:0;font-size:12.5px;font-weight:800;color:#ef4444;display:flex;align-items:center;gap:7px">' +
              '<i class="fas fa-circle-exclamation" aria-hidden="true"></i> 3-Strike Warning System</p>' +
              '<p style="margin:7px 0 0;font-size:12px;line-height:1.65;color:' + p.muted + '">Any violation of these rules will result in a warning. After ' +
              '<b style="color:#ef4444">3 warnings</b>, your test will be automatically terminated and all progress will be lost.</p>' +
            '</div>' +
          '</div>' +
          '<button id="cmc-sec-agree" type="button" style="margin-top:22px;display:inline-flex;align-items:center;gap:9px;padding:14px 30px;border:0;' +
          'border-radius:14px;cursor:pointer;background:linear-gradient(100deg,#38bdf8,#6366f1);color:#fff;font-size:14px;font-weight:800;' +
          "font-family:'Plus Jakarta Sans',sans-serif;box-shadow:0 16px 40px -14px rgba(56,189,248,.7);transition:transform .15s,filter .15s\">" +
          '<i class="fas ' + (noticePreview ? 'fa-eye' : 'fa-check-circle') + '" aria-hidden="true"></i>&nbsp;' + (noticePreview ? 'Close preview' : 'I Understand &amp; Agree') + '</button>' +
          '<p style="margin:12px 0 0;font-size:11px;color:' + p.muted + '">' + (noticePreview ? 'Students agree to these rules in full-screen before their test starts; 3 violations terminate it.' : 'By clicking above, you agree to follow all test security protocols') + '</p>' +
        '</div>';
      document.body.appendChild(wrap);
      document.getElementById('cmc-sec-agree').addEventListener('click', function () {
        wrap.remove();
        if (noticePreview) {
          // Teacher preview: informational only — never arm the proctor,
          // never enter full-screen. Leave a chip to reopen the notice.
          showPreviewChip();
        } else if (pendingRelease) {
          // Private engine: the test starts the moment the held response is
          // released — arm here, inside the click gesture, so full-screen is
          // granted, then let the engine render + start its timer.
          arm();
          var r = pendingRelease; pendingRelease = null; holdQueued = false; r();
        } else if (window.CMC_INVITE_OK) {
          // Public invite page: the entry card appears next; the test truly
          // starts when student-invite.js lifts its form lock (Start).
          armWhenInviteStarts();
        }
        if (typeof onAgree === 'function') { try { onAgree(); } catch (e) {} }
      });
    }

    function hidePreviewChip() {
      if (previewChipEl) { try { previewChipEl.remove(); } catch (e) {} previewChipEl = null; }
    }

    /** Small reopen affordance left behind in teacher preview only, so a
     *  teacher can show the notice to the class again before a real run. */
    function showPreviewChip() {
      if (previewChipEl) return;
      previewChipEl = document.createElement('button');
      previewChipEl.id = 'cmc-sec-preview-chip';
      previewChipEl.type = 'button';
      previewChipEl.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:100004;display:inline-flex;align-items:center;gap:8px;padding:10px 14px;border-radius:999px;border:1px solid rgba(245,158,11,.55);cursor:pointer;background:rgba(2,6,23,.92);color:#fbbf24;font-family:\'Plus Jakarta Sans\',\'Segoe UI\',sans-serif;font-size:12px;font-weight:800;box-shadow:0 14px 34px -12px rgba(0,0,0,.7)';
      previewChipEl.innerHTML = '<i class="fas fa-shield-halved" aria-hidden="true"></i> Test Security Notice';
      previewChipEl.addEventListener('click', function () {
        hidePreviewChip();
        showNotice(null, { preview: true });
      });
      document.body.appendChild(previewChipEl);
    }

    /* ── 1b. Invite-page auto-integration (public tests, ?invite=) ───── */
    // student-invite.js runs the student flow on public test pages: an entry
    // card (name + student ID) behind html.cmc-invite-locked, lifted by the
    // Start button. The module shows the notice over the entry card and arms
    // the proctor at the exact moment the lock lifts — zero edits needed in
    // student-invite.js. Teachers previewing WITHOUT ?invite= (CMC_INVITE_OK
    // false) and visitors without an account (sign-up card) are untouched.
    function armWhenInviteStarts() {
      if (armed) return;
      var poll = setInterval(function () {
        if (armed) { clearInterval(poll); return; }
        if (!document.documentElement.classList.contains('cmc-invite-locked')) {
          clearInterval(poll);
          arm();
        }
      }, 250);
    }
    (function inviteAutoGate() {
      var tries = 0;
      var poll = setInterval(function () {
        tries++;
        if (tries > 40 || !window.CMC_INVITE_OK) { clearInterval(poll); return; }
        if (document.getElementById('cmc-invite-needs-account')) { clearInterval(poll); return; }
        var overlay = document.getElementById('cmc-invite-overlay');
        if (overlay) {
          clearInterval(poll);
          if (document.getElementById('ci-start')) showNotice(null);
          // no #ci-start → "Already submitted" card: nothing to gate
        }
      }, 250);
    })();

    /* ── 1c. Teacher-preview auto-integration ──────────────────────── */
    // Teachers previewing a test see the same notice students get, labelled
    // as a preview (proctoring never arms), so they know students must agree
    // to it — fullscreen lock, rule set, 3-strike termination — and can warn
    // their class before the real run. Detection mirrors the engines' own
    // preview conditions:
    //   - private inline/shell pages: the "Teacher preview" banner the
    //     preview renderers insert into #test-header;
    //   - public sealed pages: teacher-gate's CMC_VERIFIED_TEACHER (students
    //     reach tests through private assignments, so a verified teacher on
    //     these pages is previewing; invite-mode pages are excluded).
    function teacherPreviewDetected() {
      try {
        var header = document.getElementById('test-header');
        if (header && /Teacher preview/i.test(header.textContent || '')) return true;
      } catch (e) {}
      return window.CMC_VERIFIED_TEACHER === true && !window.CMC_INVITE_OK;
    }
    (function teacherPreviewGate() {
      var tries = 0;
      var poll = setInterval(function () {
        tries++;
        if (tries > 80 || noticeShown || armed) { clearInterval(poll); return; }
        if (teacherPreviewDetected()) {
          clearInterval(poll);
          showNotice(null, { preview: true });
        }
      }, 250);
    })();

    function ruleRow(rule, p) {
      return '<div class="cmc-sec-rule-row" style="margin-top:12px;display:flex;align-items:flex-start;gap:12px;padding:13px 14px;border-radius:11px;' +
        'background:' + p.rowBg + ';border-left:3px solid #f59e0b">' +
        '<span style="flex:0 0 auto;width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;' +
        'background:rgba(245,158,11,.14);color:#f59e0b;font-size:13px"><i class="fas ' + rule.icon + '" aria-hidden="true"></i></span>' +
        '<span><b style="display:block;font-size:13px;color:' + p.text + '">' + rule.title + '</b>' +
        '<span style="display:block;margin-top:2px;font-size:11.5px;line-height:1.55;color:' + p.muted + '">' + rule.text + '</span></span></div>';
    }

    /* ── 2. Full-screen helpers ─────────────────────────────────────── */
    function enterFullscreen() {
      var el = document.documentElement;
      var fn = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
      if (!fn) return;
      try { var pr = fn.call(el); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
    }
    function exitFullscreen() {
      try {
        if (isFs()) {
          var fn = document.exitFullscreen || document.webkitExitFullscreen;
          if (fn) fn.call(document);
        }
      } catch (e) {}
    }

    /* ── 3. Form lock while full-screen is not active ───────────────── */
    function applyFsLock() {
      var form = document.getElementById('test-form');
      if (!form) return;
      if (running() && !isFs()) document.documentElement.classList.add('cmc-sec-locked');
      else document.documentElement.classList.remove('cmc-sec-locked');
    }

    /* ── 4. Strike overlay + termination ────────────────────────────── */
    function hideOverlay() {
      if (overlayEl) { try { overlayEl.remove(); } catch (e) {} overlayEl = null; }
    }
    /** The legacy invite proctor (student-invite.js armProctor) shows its own
     *  full-screen warn overlay on tab return — sit our strike/lock overlay
     *  above it by removing the old one (ours carries the same "Return to
     *  test" action, plus the strike count). */
    function dismissLegacyWarn() {
      try { var old = document.getElementById('cmc-invite-warn'); if (old) old.remove(); } catch (e) {}
    }

    function showStrikeOverlay(kind, finalOne) {
      hideOverlay();
      dismissLegacyWarn();
      ensureStyles();
      var p = palette();
      var rule = RULES[kind] || RULES.window_switch;
      var red = !!finalOne;
      overlayEl = document.createElement('div');
      overlayEl.id = 'cmc-sec-strike';
      overlayEl.setAttribute('role', 'alert');
      overlayEl.className = 'cmc-sec-overlay';
      overlayEl.style.cssText = 'z-index:100006;background:rgba(2,6,23,.92);backdrop-filter:blur(6px);' +
        "font-family:'Plus Jakarta Sans','Segoe UI',sans-serif;color:" + p.text + ';';
      var dots = '';
      for (var i = 1; i <= 3; i++) {
        dots += '<span style="display:inline-block;width:11px;height:11px;border-radius:999px;margin:0 3px;background:' +
          (i <= API.strikes ? (finalOne ? '#ef4444' : '#fbbf24') : 'rgba(148,163,184,.35)') + '"></span>';
      }
      overlayEl.innerHTML =
        '<div style="max-width:400px;width:100%;text-align:center;padding:30px 26px;border-radius:18px;background:' + p.cardBg + ';' +
        'border:1px solid ' + (red ? 'rgba(239,68,68,.5)' : 'rgba(251,191,36,.45)') + ';box-shadow:0 30px 80px -42px rgba(0,0,0,.8)">' +
          '<div style="width:56px;height:56px;margin:0 auto;border-radius:16px;display:flex;align-items:center;justify-content:center;' +
          'background:' + (red ? 'rgba(239,68,68,.14)' : 'rgba(251,191,36,.14)') + ';border:1px solid ' + (red ? 'rgba(239,68,68,.4)' : 'rgba(251,191,36,.4)') +
          ';color:' + (red ? '#ef4444' : '#fbbf24') + ';font-size:24px"><i class="fas fa-triangle-exclamation" aria-hidden="true"></i></div>' +
          '<h2 style="margin:16px 0 0;font-family:Syne,Plus Jakarta Sans,sans-serif;font-size:20px;font-weight:800">' +
          (finalOne ? 'Final warning' : 'Security warning') + '</h2>' +
          '<p style="margin:8px 0 0;font-size:30px;font-weight:800;letter-spacing:.02em;color:' + (red ? '#ef4444' : '#fbbf24') + '">' +
          'WARNING ' + API.strikes + ' OF 3</p>' +
          '<div style="margin-top:10px">' + dots + '</div>' +
          '<div style="margin-top:14px;padding:12px 14px;border-radius:11px;background:' + p.rowBg + ';border-left:3px solid ' + (red ? '#ef4444' : '#f59e0b') + ';text-align:left">' +
            '<b style="display:block;font-size:13px;color:' + p.text + '">' + rule.title + '</b>' +
            '<span style="display:block;margin-top:2px;font-size:11.5px;line-height:1.55;color:' + p.muted + '">' + rule.text + '</span>' +
          '</div>' +
          '<p style="margin:12px 0 0;font-size:11.5px;line-height:1.6;color:' + p.muted + '">' +
          (finalOne
            ? 'One more violation will <b style="color:#ef4444">terminate your test</b> and all progress will be lost.'
            : 'Your test is ' + (isFs() ? 'still running' : 'paused until you return to full-screen') + ' and this is recorded for your teacher.') + '</p>' +
          '<button id="cmc-sec-back" type="button" style="margin-top:18px;width:100%;padding:13px 18px;border:0;border-radius:12px;cursor:pointer;' +
          'background:linear-gradient(100deg,#c4b5fd,#67e8f9);color:#0f172a;font-size:13px;font-weight:800;' +
          "font-family:'Plus Jakarta Sans',sans-serif\"><i class=\"fas fa-rotate-left\" aria-hidden=\"true\"></i>&nbsp; Return to test</button>" +
        '</div>';
      document.body.appendChild(overlayEl);
      document.getElementById('cmc-sec-back').addEventListener('click', function () {
        hideOverlay();
        if (running()) {
          enterFullscreen();
          applyFsLock();
          setTimeout(function () { if (running() && !isFs()) showFsLockGate(); }, 450);
        }
      });
    }

    /** Shown when the test runs without full-screen (denied at start or an
     *  exit that did not count a strike): blocks answering until the student
     *  returns to full-screen. */
    function showFsLockGate() {
      if (overlayEl) return;
      dismissLegacyWarn();
      ensureStyles();
      var p = palette();
      overlayEl = document.createElement('div');
      overlayEl.id = 'cmc-sec-fslock';
      overlayEl.setAttribute('role', 'alert');
      overlayEl.className = 'cmc-sec-overlay';
      overlayEl.style.cssText = 'z-index:100006;background:rgba(2,6,23,.94);backdrop-filter:blur(6px);' +
        "font-family:'Plus Jakarta Sans','Segoe UI',sans-serif;color:" + p.text + ';';
      overlayEl.innerHTML =
        '<div style="max-width:400px;width:100%;text-align:center;padding:30px 26px;border-radius:18px;background:' + p.cardBg + ';' +
        'border:1px solid rgba(56,189,248,.4);box-shadow:0 30px 80px -42px rgba(0,0,0,.8)">' +
          '<div style="width:56px;height:56px;margin:0 auto;border-radius:16px;display:flex;align-items:center;justify-content:center;' +
          'background:rgba(56,189,248,.14);border:1px solid rgba(56,189,248,.4);color:#38bdf8;font-size:24px">' +
          '<i class="fas fa-expand" aria-hidden="true"></i></div>' +
          '<h2 style="margin:16px 0 0;font-family:Syne,Plus Jakarta Sans,sans-serif;font-size:19px;font-weight:800">Full-screen required</h2>' +
          '<p style="margin:10px 0 0;font-size:12.5px;line-height:1.65;color:' + p.muted + '">This test runs locked in full-screen until you submit. Press the button to continue.</p>' +
          '<button id="cmc-sec-fs-back" type="button" style="margin-top:18px;width:100%;padding:13px 18px;border:0;border-radius:12px;cursor:pointer;' +
          'background:linear-gradient(100deg,#38bdf8,#6366f1);color:#fff;font-size:13px;font-weight:800;' +
          "font-family:'Plus Jakarta Sans',sans-serif\"><i class=\"fas fa-expand\" aria-hidden=\"true\"></i>&nbsp; Enter full-screen &amp; continue</button>" +
        '</div>';
      document.body.appendChild(overlayEl);
      document.getElementById('cmc-sec-fs-back').addEventListener('click', function () {
        enterFullscreen();
        setTimeout(function () {
          if (!isFs()) return; // still denied — the gate stays up
          hideOverlay();
          applyFsLock();
        }, 350);
      });
    }

    function terminate() {
      if (terminated) return;
      terminated = true;
      runningFlag = false;
      completed = true; // no more strikes / fs handling
      hideOverlay();
      dismissLegacyWarn();
      removeUnloadGuard();
      applyFsLock();
      exitFullscreen();
      // Hard-lock the quiz form: progress is lost, nothing can be answered
      // or submitted after the 3rd strike.
      try {
        var form = document.getElementById('test-form');
        if (form) {
          form.querySelectorAll('input:not([type=hidden]),select,textarea,button').forEach(function (i) { i.disabled = true; });
          document.documentElement.classList.add('cmc-sec-locked');
        }
      } catch (e) {}
      ensureStyles();
      var p = palette();
      var wrap = document.createElement('div');
      wrap.id = 'cmc-sec-terminated';
      wrap.setAttribute('role', 'alertdialog');
      wrap.setAttribute('aria-modal', 'true');
      wrap.setAttribute('aria-label', 'Test terminated');
      wrap.className = 'cmc-sec-overlay';
      wrap.style.cssText = 'z-index:100007;background:rgba(23,6,10,.96);backdrop-filter:blur(8px);' +
        "font-family:'Plus Jakarta Sans','Segoe UI',sans-serif;color:#f1f5f9;";
      wrap.innerHTML =
        '<div style="max-width:420px;width:100%;text-align:center;padding:32px 26px;border-radius:18px;background:rgba(255,255,255,.05);' +
        'border:1px solid rgba(239,68,68,.5);box-shadow:0 30px 80px -42px rgba(0,0,0,.85)">' +
          '<div style="width:60px;height:60px;margin:0 auto;border-radius:16px;display:flex;align-items:center;justify-content:center;' +
          'background:rgba(239,68,68,.16);border:1px solid rgba(239,68,68,.45);color:#ef4444;font-size:26px">' +
          '<i class="fas fa-ban" aria-hidden="true"></i></div>' +
          '<h1 style="margin:16px 0 0;font-family:Syne,Plus Jakarta Sans,sans-serif;font-size:24px;font-weight:800">Test Terminated</h1>' +
          '<p style="margin:12px 0 0;font-size:13px;line-height:1.7;color:#cbd5e1">You received <b style="color:#ef4444">3 security warnings</b>. ' +
          'Your test has been automatically terminated and <b>all progress has been lost</b>. Nothing was submitted.</p>' +
          '<p style="margin:10px 0 0;font-size:11.5px;color:#94a3b8">Follow all test security rules and ask your teacher if a retake is allowed.</p>' +
          '<a href="' + esc(appRoot()) + '" style="margin-top:20px;display:inline-flex;align-items:center;gap:8px;padding:13px 24px;border-radius:12px;' +
          'background:linear-gradient(100deg,#38bdf8,#6366f1);color:#fff;font-size:13px;font-weight:800;text-decoration:none">' +
          '<i class="fas fa-house" aria-hidden="true"></i>&nbsp; Back to planner</a>' +
        '</div>';
      document.body.appendChild(wrap);
      if (typeof onTerminateCb === 'function') { try { onTerminateCb(); } catch (e) {} }
    }

    function complete() {
      // Test finished normally (form submit) — release the full-screen lock.
      if (!runningFlag || terminated) return;
      completed = true;
      runningFlag = false;
      hideOverlay();
      removeUnloadGuard();
      applyFsLock();
      exitFullscreen();
    }

    /* ── 5. Violation → strike (deduped) ────────────────────────────── */
    function strike(kind) {
      if (!running()) return;
      var now = Date.now();
      if (now - lastStrikeAt < 1200) return; // one action can fire several events
      lastStrikeAt = now;
      if (kind === 'window_switch') API.integrity.blurs++;
      else if (kind === 'fullscreen_exit') API.integrity.fsExits++;
      else if (kind === 'copy_paste') API.integrity.copies++;
      else if (kind === 'screenshot') API.integrity.screenshots++;
      else if (kind === 'right_click') API.integrity.contextMenus++;
      API.strikes++;
      if (API.strikes >= 3) { terminate(); return; }
      showStrikeOverlay(kind, API.strikes === 2);
      applyFsLock();
    }

    /* ── 6. Proctoring listeners ────────────────────────────────────── */
    var unloadGuard = null;
    function removeUnloadGuard() {
      if (unloadGuard) { try { window.removeEventListener('beforeunload', unloadGuard); } catch (e) {} unloadGuard = null; }
    }

    function arm() {
      if (armed) return;
      armed = true;
      runningFlag = true;
      enterFullscreen();
      applyFsLock();

      // Full-screen is mandatory while the test runs: leaving counts a strike
      // and the form is locked until the student returns. Browsers without
      // element full-screen (e.g. iPhone Safari) skip the lock.
      if (fsSupported()) {
        document.addEventListener('fullscreenchange', function () {
          if (!running()) return;
          if (!isFs()) {
            strike('fullscreen_exit');
            applyFsLock();
            if (!overlayEl) showFsLockGate();
          } else {
            hideOverlay();
            applyFsLock();
          }
        });
        // If the browser denied the initial full-screen request, gate now.
        setTimeout(function () { if (running() && !isFs() && !overlayEl) showFsLockGate(); }, 700);
      }

      // Window switching: leaving the tab/app counts.
      document.addEventListener('visibilitychange', function () {
        if (!running()) return;
        if (document.hidden) strike('window_switch');
      });
      window.addEventListener('blur', function () { if (running()) strike('window_switch'); });

      // No copy, cut, paste, selection or dragging. Registered on WINDOW
      // capture so they run BEFORE the legacy invite proctor's document-level
      // listeners (which stopImmediatePropagation) — and we do NOT stop the
      // event ourselves, so the legacy counters/toasts keep working too.
      ['copy', 'cut', 'paste', 'selectstart', 'dragstart'].forEach(function (evt) {
        window.addEventListener(evt, function (e) {
          if (!running()) return;
          e.preventDefault();
          strike('copy_paste');
        }, true);
      });

      // No right-click menu (window capture — see note above).
      window.addEventListener('contextmenu', function (e) {
        if (!running()) return;
        e.preventDefault();
        strike('right_click');
        return false;
      }, true);

      // Shortcut blocking: copy/print/screenshot families + PrintScreen.
      // Window capture: the legacy proctor's keydown (document level) stops
      // propagation for blocked shortcuts, so we must see them first.
      window.addEventListener('keydown', function (e) {
        if (!running()) return;
        var k = (e.key || '').toLowerCase();
        if (e.key === 'PrintScreen') {
          strike('screenshot');
          try { // best-effort: blank the clipboard the PrintScreen key filled
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(' ');
          } catch (er) {}
          return;
        }
        if (e.metaKey && e.shiftKey && (k === 's' || k === '3' || k === '4' || k === '5' || k === '6')) {
          strike('screenshot');
          e.preventDefault();
          return;
        }
        if ((e.ctrlKey || e.metaKey) && ['c', 'x', 'v', 'a', 's', 'p', 'u'].indexOf(k) !== -1) {
          e.preventDefault();
          strike(k === 'p' ? 'screenshot' : 'copy_paste');
          return;
        }
        if (k === 'f12') { e.preventDefault(); }
      }, true);

      // PrintScreen on KEYUP too: some platforms/fullscreen paths deliver
      // that key reliably only on release. strike() dedupes the
      // keydown+keyup pair (1.2s window) into a single warning.
      window.addEventListener('keyup', function (e) {
        if (!running()) return;
        if (e.key === 'PrintScreen') {
          strike('screenshot');
          try { // best-effort: blank the clipboard the PrintScreen key filled
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(' ');
          } catch (er) {}
        }
      }, true);

      // Printing via the browser menu / OS shortcut reaches the page only
      // as beforeprint (Ctrl+P itself is caught on keydown above and
      // deduped). A screenshot taken by saving the print dialog is still a
      // screenshot attempt, so it counts the same way.
      window.addEventListener('beforeprint', function () {
        if (running()) strike('screenshot');
      }, true);

      // No floating/popup windows while the test runs.
      try {
        var origOpen = window.open;
        window.open = function () {
          if (running()) { strike('window_switch'); return null; }
          return origOpen.apply(window, arguments);
        };
      } catch (e) {}

      // Middle-click new tabs count as leaving too (window capture — legacy
      // proctor's auxclick sits at document level).
      window.addEventListener('auxclick', function (e) {
        if (running() && e.button === 1) { e.preventDefault(); }
      }, true);

      // Confirm before closing/navigating away mid-exam.
      unloadGuard = function (e) {
        if (running()) { e.preventDefault(); e.returnValue = ''; }
      };
      window.addEventListener('beforeunload', unloadGuard);

      // Normal completion: the engines submit via #test-form — release the
      // full-screen lock the moment the test is handed in.
      document.addEventListener('submit', function (e) {
        if (e.target && e.target.id === 'test-form' && running()) complete();
      }, true);
    }

    /* ── 7. Auto-gate for the private page engines ──────────────────── */
    // The inline engines' last boot check is a Firestore REST GET on
    // /documents/test_submissions/... — hold that response until the notice
    // is agreed to (then the questions render and the timer starts with the
    // proctor already armed). Only 404 (no attempt yet) is held: an OK
    // response means "already submitted" and must not be gated.
    /* ── 7b. Merge Test Security counters into the submission ───────── */
    // The engines' own integrity map only carries fsExits/blurs, so the
    // teacher never saw copies/screenshots/context menus or the strike
    // total. On the POST that stores the attempt, merge this module's
    // counters in (max() per key, so neither side's count is ever lowered)
    // — centrally here, so no engine edits are needed in the 61 private
    // pages. Best-effort by design: anything unparsable passes through
    // untouched, and a failed merge must never break a real submission.
    //
    // STRICT SHELL EXCEPTION: the three Week-5 shell tests run under
    // firestore.rules `privateSubmissionDataOk`, which allows ONLY
    // fsExits/blurs inside integrity (`keys().hasOnly`). Sending extra keys
    // there would make the rules REJECT the submission, so on shell pages
    // (CMC_PRIVATE_SHELL) only those two keys are merged — students there
    // still get the live strike overlays/termination during the test.
    function withSecurityIntegrity(input, init, url, method) {
      if (!armed || method !== 'POST') return init;
      if (!init || typeof init.body !== 'string' || !init.body) return init;
      if (url.indexOf('/documents/test_submissions') === -1
        && url.indexOf('/documents/invite_attempts') === -1) return init;
      var parsed;
      try { parsed = JSON.parse(init.body); } catch (e) { return init; }
      var fields = parsed && parsed.fields;
      var integrity = fields && fields.integrity
        && fields.integrity.mapValue && fields.integrity.mapValue.fields;
      if (!integrity || typeof integrity !== 'object') return init;
      var strictShell = !!window.CMC_PRIVATE_SHELL;
      function mergeInt(key, value) {
        var existing = parseInt((integrity[key] && integrity[key].integerValue) || '0', 10) || 0;
        return { integerValue: String(Math.max(existing, value || 0)) };
      }
      Object.keys(API.integrity).forEach(function (key) {
        if (strictShell && key !== 'fsExits' && key !== 'blurs') return;
        integrity[key] = mergeInt(key, API.integrity[key]);
      });
      if (!strictShell) integrity.securityStrikes = mergeInt('securityStrikes', API.strikes);
      var next = {};
      Object.keys(init).forEach(function (k) { next[k] = init[k]; });
      next.body = JSON.stringify(parsed);
      return next;
    }

    try {
      var origFetch = window.fetch;
      if (typeof origFetch === 'function') {
        window.fetch = function (input, init) {
          var url = typeof input === 'string' ? input : (input && input.url) || '';
          var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
          try { init = withSecurityIntegrity(input, init, url, method); } catch (e) { /* pass through untouched */ }
          var promise = origFetch.call(this, input, init);
          var isPrivatePage = !!(window.CMC_PRIVATE_TEST || window.CMC_PRIVATE_SHELL);
          if (!isPrivatePage || holdQueued) return promise;
          if (method !== 'GET' || url.indexOf('/documents/test_submissions/') === -1) return promise;
          return promise.then(function (response) {
            if (response.status !== 404 || noticeShown) return response;
            holdQueued = true;
            return new Promise(function (resolve) {
              pendingRelease = function () { resolve(response); };
              showNotice(null); // the agree click arms + releases
            });
          });
        };
      }
    } catch (e) { /* fetch wrap is best-effort; pages still work ungated */ }
  })();
})(window);
