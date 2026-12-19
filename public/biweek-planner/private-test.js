/*
 * Private bi-weekly assignment runtime (content-free by design).
 *
 * The HTML shell contains metadata only. Questions are read from the
 * teacher's test_assignments document AFTER Firestore has authorized this
 * signed-in user (teacher owner or enrolled student). The answer key is never
 * requested here and is never sent to the student. Submission is a separate
 * create-once write whose rules also check enrollment, test identity and the
 * assignment window.
 */
(function () {
  'use strict';

  var shell = window.CMC_PRIVATE_SHELL || null;
  var manifest = window.CMC_PRIVATE_MANIFEST || null;
  var $ = function (selector) { return document.querySelector(selector); };
  var ls = function (key) { try { return localStorage.getItem(key); } catch (e) { return null; } };
  var FB_API_KEY = window.CMC_FB_API_KEY || 'AIzaSyDNUq0ru99XKh08D887Xk63h36MPOlXWwc';
  var PROJECT = window.CMC_FB_PROJECT_ID || 'creative-minds-cambodia';
  var BASE = 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents';
  var assignmentId = (new URLSearchParams(location.search).get('assignment') || '').replace(/[^A-Za-z0-9_-]/g, '');
  var token = ls('cmc-student-token') || '';
  var refreshToken = ls('cmc-student-refresh-token') || '';
  var tokenExpires = Number(ls('cmc-student-token-expires') || '0');
  var studentName = ls('cmc-student-name') || '';
  var uid = '';
  var assignment = null;
  var test = null;
  var cards = [];
  var startedAt = null;
  var submitted = false;
  var timerInterval = null;
  var integrity = { fsExits: 0, blurs: 0 };

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function tokenUid(value) {
    try {
      var part = value.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      while (part.length % 4) part += '=';
      var claims = JSON.parse(atob(part));
      return String(claims.user_id || claims.sub || '');
    } catch (e) { return ''; }
  }

  function refresh(callback) {
    if (!refreshToken) { callback(null); return; }
    fetch('https://securetoken.googleapis.com/v1/token?key=' + FB_API_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(refreshToken),
    }).then(function (response) { return response.ok ? response.json() : null; })
      .then(function (data) {
        if (!data || !data.id_token) { callback(null); return; }
        token = data.id_token;
        refreshToken = data.refresh_token || refreshToken;
        tokenExpires = Date.now() + (Number(data.expires_in) || 3600) * 1000 - 60000;
        try {
          localStorage.setItem('cmc-student-token', token);
          localStorage.setItem('cmc-student-token-expires', String(tokenExpires));
          if (data.refresh_token) localStorage.setItem('cmc-student-refresh-token', refreshToken);
        } catch (e) { /* in-memory session still works */ }
        callback(token);
      }).catch(function () { callback(null); });
  }

  function ensureToken(callback) {
    if (token && (!tokenExpires || tokenExpires > Date.now())) { callback(token); return; }
    refresh(callback);
  }

  function rest(path, options, callback) {
    options = options || {};
    ensureToken(function (fresh) {
      if (!fresh) { callback({ status: 0, ok: false, body: {} }); return; }
      var headers = { 'Content-Type': 'application/json' };
      if (!options.noAuth) headers.Authorization = 'Bearer ' + fresh;
      fetch(BASE + path, {
        method: options.method || 'GET',
        headers: headers,
        body: options.body,
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (body) {
          callback({ status: response.status, ok: response.ok, body: body });
        });
      }).catch(function () { callback({ status: 0, ok: false, body: {} }); });
    });
  }

  // Firestore REST values are nested maps/arrays. Decode all of them so the
  // authorized question payload arrives as ordinary JavaScript data.
  function dec(value) {
    if (!value || typeof value !== 'object') return value == null ? '' : value;
    if ('stringValue' in value) return value.stringValue;
    if ('integerValue' in value) return Number(value.integerValue);
    if ('doubleValue' in value) return Number(value.doubleValue);
    if ('booleanValue' in value) return value.booleanValue;
    if ('timestampValue' in value) return value.timestampValue;
    if ('nullValue' in value) return null;
    if ('arrayValue' in value) return (value.arrayValue.values || []).map(dec);
    if ('mapValue' in value) return decFields(value.mapValue.fields || {});
    var plain = {};
    Object.keys(value).forEach(function (key) { plain[key] = dec(value[key]); });
    return plain;
  }
  function decFields(fields) {
    var out = {};
    Object.keys(fields || {}).forEach(function (key) { out[key] = dec(fields[key]); });
    return out;
  }

  function gate(html) {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    var header = $('#test-header');
    var form = $('#test-form');
    var qmap = $('#qmap');
    if (header) header.innerHTML = '<div class="glass rounded-lg p-5 text-center" style="border-left:3px solid #f87171">' + html + '</div>';
    if (form) form.innerHTML = '';
    if (qmap) qmap.style.display = 'none';
    cards = [];
  }
  function info(html) {
    var header = $('#test-header');
    if (header) header.innerHTML = '<div class="glass rounded-lg p-5 text-center" style="border-left:3px solid #38bdf8">' + html + '</div>';
  }
  function signInGate() {
    gate('<h3 class="font-display text-lg font-bold text-white mb-2">Sign in first</h3>' +
      '<p class="text-sm text-slate-300 mb-3">This is a private class test. Sign in with your student account, then open the exact assignment link your teacher shared.</p>' +
      '<a class="btn-primary btn" href="../../../?auth=student"><i class="fas fa-sign-in-alt text-xs"></i> Sign in on the homepage</a>');
  }

  function hasAnswerFields(value) {
    if (!value || typeof value !== 'object') return false;
    if (Array.isArray(value)) return value.some(hasAnswerFields);
    return Object.keys(value).some(function (key) {
      if (/^(answer|answers|answerKey|correctAnswer|correctAnswers|correct|correctOption|correctChoice|solution|solutions|rightAnswer)$/i.test(key)) return true;
      return hasAnswerFields(value[key]);
    });
  }
  function allowedKeys(value, allowed) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    return Object.keys(value).every(function (key) { return allowed.indexOf(key) >= 0; });
  }
  function validPayload(payload) {
    var has = function (object, key) { return Object.prototype.hasOwnProperty.call(object, key); };
    var optionalString = function (object, key) { return !has(object, key) || typeof object[key] === 'string'; };
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return false;
    if (payload.testId !== shell.testId || !allowedKeys(payload, ['testId', 'meta', 'groups', 'questions'])) return false;
    if (!has(payload, 'meta') || !has(payload, 'groups') || !has(payload, 'questions')) return false;
    if (!Array.isArray(payload.questions) || !Array.isArray(payload.groups) || payload.questions.length !== 20 || shell.questionCount !== 20) return false;
    if (payload.groups.length < 1 || payload.groups.length > 50 || hasAnswerFields(payload)) return false;
    var meta = payload.meta;
    if (!allowedKeys(meta, ['title', 'kicker', 'icon', 'color', 'instructions', 'transcript', 'audio', 'fields'])) return false;
    if (typeof meta.title !== 'string' || !meta.title.trim() || meta.title.length > 200
        || typeof meta.kicker !== 'string' || !meta.kicker.trim() || meta.kicker.length > 200) return false;
    if (!['icon', 'color', 'instructions', 'transcript', 'audio'].every(function (key) { return optionalString(meta, key); })) return false;
    if (has(meta, 'fields') && (!Array.isArray(meta.fields) || !meta.fields.every(function (field) { return typeof field === 'string'; }))) return false;
    var ids = Object.create(null);
    if (!payload.groups.every(function (group) {
      if (!allowedKeys(group, ['id', 'title', 'focus', 'dirs', 'passage']) || !group) return false;
      if (typeof group.id !== 'string' || !group.id || group.id.length > 100
          || typeof group.title !== 'string' || !group.title || group.title.length > 300 || ids[group.id]) return false;
      if (!['focus', 'dirs', 'passage'].every(function (key) { return optionalString(group, key); })) return false;
      ids[group.id] = true;
      return true;
    })) return false;
    return payload.questions.every(function (question, index) {
      if (!allowedKeys(question, ['gid', 'qnum', 'prompt', 'choices', 'type', 'multi']) || !question) return false;
      if (!has(question, 'gid') || !has(question, 'qnum') || !has(question, 'prompt')) return false;
      if (question.qnum !== index + 1 || typeof question.gid !== 'string' || question.gid.length > 100 || !ids[question.gid]) return false;
      if (typeof question.prompt !== 'string' || !question.prompt.trim() || question.prompt.length > 10000) return false;
      if (has(question, 'type') && question.type !== 'text') return false;
      if (has(question, 'multi') && typeof question.multi !== 'boolean') return false;
      if (question.type === 'text' && question.multi === true) return false;
      if (question.type === 'text') {
        return !has(question, 'choices') || (Array.isArray(question.choices) && question.choices.every(function (choice) {
          return typeof choice === 'string' && choice.length <= 10000;
        }));
      }
      return Array.isArray(question.choices) && question.choices.length >= 2 && question.choices.length <= 12
        && question.choices.every(function (choice) { return typeof choice === 'string' && choice.length <= 10000; });
    });
  }

  function renderHeader() {
    var meta = test.meta || {};
    var fallback = manifest || {};
    var title = meta.title || fallback.title || shell.slug;
    var kicker = meta.kicker || fallback.kicker || 'Private assignment';
    var instructions = meta.instructions || '';
    $('#test-header').innerHTML =
      '<div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass text-xs font-semibold mb-4" style="color:#c4b5fd"><i class="fas fa-lock text-xs"></i> ' + escapeHtml(kicker) + '</div>' +
      '<h1 class="font-display text-3xl sm:text-4xl font-extrabold text-white mb-3">' + escapeHtml(title) + '</h1>' +
      '<div class="glass rounded-lg p-3 mb-4 text-xs font-semibold" style="border-left:3px solid #a78bfa;color:#c4b5fd"><i class="fas fa-lock text-xs"></i> Private test — your answers go only to your teacher. No score or correct answers are shown here.</div>' +
      (instructions ? '<p class="text-sm text-slate-400 max-w-2xl leading-relaxed mb-4">' + escapeHtml(instructions) + '</p>' : '') +
      (meta.transcript ? '<div class="glass rounded-lg p-4 mb-4"><h4 class="text-xs font-bold text-teal-300 mb-1">Transcript</h4><p class="text-xs text-slate-300 whitespace-pre-line leading-relaxed">' + escapeHtml(meta.transcript) + '</p></div>' : '');
  }

  function responseValue(card) {
    var written = card.querySelector('textarea.written-response');
    if (written) return written.value.trim() ? written.value : '';
    return Array.prototype.slice.call(card.querySelectorAll('input:checked')).map(function (input) { return input.value; }).sort().join('|');
  }

  function renderQuestions() {
    var form = $('#test-form');
    var fieldsHtml = '<div class="grid gap-2 rounded-lg glass p-3 sm:grid-cols-2">' +
      '<div><label class="text-xs text-slate-400 mb-1 block font-semibold">Student Name</label><input id="t-name" value="' + escapeHtml(studentName) + '" readonly class="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white text-sm opacity-80"></div>' +
      '<div><label class="text-xs text-slate-400 mb-1 block font-semibold">Class</label><input id="t-class" value="' + escapeHtml(assignment.className || assignment.classId) + '" readonly class="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white text-sm opacity-80"></div></div>';
    var timerHtml = '<div class="sticky-timer-bar"><span class="text-xs font-semibold" style="color:var(--muted)">Time:</span>' +
      '<span class="timer-face rounded-lg px-3 py-1.5 font-bold text-white text-sm" style="background:rgba(15,23,42,.85);border:1px solid rgba(56,189,248,.2)" role="timer">--:--</span>' +
      '<div class="min-w-[100px] flex-1 ml-3"><p class="progress-text font-bold text-xs text-slate-300" aria-live="polite">0 answered</p><div class="mt-1 h-1.5 overflow-hidden rounded-full bg-white/8"><div class="progress-bar h-full rounded-full transition-all" style="width:0%;background:linear-gradient(90deg,#38bdf8,#8b5cf6)"></div></div></div></div>';
    var groupsHtml = test.groups.map(function (group, index) {
      return '<div class="mt-4"><h3 class="font-display text-sm font-bold text-white mb-1">' + escapeHtml(group.title) + '</h3>' +
        (group.focus ? '<p class="text-xs text-slate-500 mb-2">' + escapeHtml(group.focus) + '</p>' : '') +
        (group.dirs ? '<p class="text-xs text-slate-500 mb-2">' + escapeHtml(group.dirs) + '</p>' : '') +
        (group.passage ? '<div class="glass rounded-lg p-4 mb-4 border-l-2 border-amber-300"><h4 class="text-xs font-bold text-amber-300 mb-2">Reading Passage</h4><p class="text-xs text-slate-300 whitespace-pre-line leading-relaxed">' + escapeHtml(group.passage) + '</p></div>' : '') +
        '<div id="private-group-' + index + '" class="grid gap-2 lg:grid-cols-2"></div></div>';
    }).join('');
    form.innerHTML = fieldsHtml + timerHtml + groupsHtml +
      '<div class="mt-4 flex flex-wrap items-center gap-2 border-t border-white/8 pt-3">' +
      '<button class="btn-primary btn" type="submit" id="submit-btn"><i class="fas fa-paper-plane text-xs"></i> Submit for grading</button>' +
      '<p id="t-result" class="hidden w-full rounded-lg p-3 text-sm" role="status" aria-live="polite"></p></div>';

    cards = [];
    test.groups.forEach(function (group, groupIndex) {
      var target = document.getElementById('private-group-' + groupIndex);
      test.questions.filter(function (question) { return question.gid === group.id; }).forEach(function (question) {
        var card = document.createElement('div');
        card.className = 'question-card';
        card.dataset.qnum = String(question.qnum);
        var written = question.type === 'text';
        var options = written
          ? '<textarea class="written-response" rows="3" placeholder="Write your response" style="width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:8px;background:var(--card);color:var(--text);font:inherit;line-height:1.5;resize:vertical"></textarea>'
          : question.choices.map(function (choice, index) {
            return '<label class="option"><input type="' + (question.multi ? 'checkbox' : 'radio') + '" name="private-q' + question.qnum + '" value="' + index + '"><span class="option-letter text-xs">' + String.fromCharCode(65 + index) + '.</span><span class="text-xs text-slate-300">' + escapeHtml(choice) + '</span></label>';
          }).join('');
        card.innerHTML = '<button class="flag-btn" type="button" title="Flag for review"><i class="far fa-flag"></i></button>' +
          '<p class="font-semibold text-sm text-slate-200 mb-2 pr-7">' + question.qnum + '. ' + escapeHtml(question.prompt) + '</p><div class="grid gap-1.5">' + options + '</div>';
        target.appendChild(card);
        cards[question.qnum - 1] = card;
        card.querySelector('.flag-btn').addEventListener('click', function (event) {
          event.preventDefault(); event.stopPropagation();
          card.classList.toggle('flagged');
          updateQMap();
        });
      });
    });

    var qmap = $('#qmap');
    qmap.style.display = '';
    qmap.innerHTML = '';
    cards.forEach(function (card, index) {
      var item = document.createElement('button');
      item.type = 'button'; item.className = 'qmap-item'; item.textContent = String(index + 1);
      item.title = 'Go to question ' + (index + 1);
      item.addEventListener('click', function () { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
      qmap.appendChild(item);
    });
    function updateQMap() {
      var items = qmap.querySelectorAll('.qmap-item');
      cards.forEach(function (card, index) {
        if (!card || !items[index]) return;
        items[index].className = 'qmap-item' + (responseValue(card) ? ' answered' : '') + (card.classList.contains('flagged') ? ' flagged' : '');
      });
    }
    window.__updateQMap = updateQMap;
    function updateProgress() {
      var answered = cards.filter(function (card) { return card && !!responseValue(card); }).length;
      var progress = document.querySelector('.progress-text');
      var bar = document.querySelector('.progress-bar');
      if (progress) progress.textContent = answered + ' of ' + cards.length + ' answered';
      if (bar) bar.style.width = cards.length ? Math.round(answered / cards.length * 100) + '%' : '0%';
      updateQMap();
    }
    form.addEventListener('change', updateProgress);
    form.addEventListener('input', updateProgress);
    updateProgress();
  }

  function startTimer(minutes) {
    var remaining = Math.max(1, Number(minutes) || 20) * 60;
    var face = document.querySelector('.timer-face');
    function render() {
      if (!face) return;
      var mins = Math.floor(remaining / 60), secs = remaining % 60;
      face.textContent = (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
      if (remaining === 0) { face.textContent = 'TIME UP'; trySubmit(true); }
    }
    render();
    timerInterval = setInterval(function () { remaining = Math.max(0, remaining - 1); render(); }, 1000);
  }

  function collectAnswers() {
    var out = {};
    test.questions.forEach(function (question) {
      var card = cards[question.qnum - 1];
      var value = card ? responseValue(card) : '';
      if (value) out['q' + question.qnum] = value;
    });
    return out;
  }
  function lockForm() {
    cards.forEach(function (card) { if (card) card.querySelectorAll('input,textarea').forEach(function (input) { input.disabled = true; }); });
    var button = $('#submit-btn');
    if (button) { button.disabled = true; button.innerHTML = '<i class="fas fa-check text-xs"></i> Submitted'; }
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  }

  function trySubmit(auto) {
    if (submitted || !test || !assignment) return;
    var result = $('#t-result');
    var answers = collectAnswers();
    var answered = Object.keys(answers).length;
    if (!auto && answered === 0) {
      if (result) { result.textContent = 'Answer at least one question before submitting.'; result.classList.remove('hidden'); }
      return;
    }
    if (!auto && !window.confirm('Submit ' + answered + ' of ' + cards.length + ' answers?\n\nYou have ONE attempt. Your answers go to your teacher.')) return;
    submitted = true;
    var answerFields = {}, integrityFields = {};
    Object.keys(answers).forEach(function (key) { answerFields[key] = { stringValue: answers[key] }; });
    Object.keys(integrity).forEach(function (key) { integrityFields[key] = { integerValue: String(integrity[key]) }; });
    var body = { fields: {
      assignmentId: { stringValue: assignmentId },
      testId: { stringValue: test.testId },
      classId: { stringValue: assignment.classId },
      teacherUid: { stringValue: assignment.teacherUid },
      studentUid: { stringValue: uid },
      studentName: { stringValue: studentName },
      status: { stringValue: 'submitted' },
      answers: { mapValue: { fields: answerFields } },
      integrity: { mapValue: { fields: integrityFields } },
      startedAt: { timestampValue: new Date(startedAt || Date.now()).toISOString() },
      submittedAt: { timestampValue: new Date().toISOString() },
    } };
    rest('/test_submissions?documentId=' + encodeURIComponent(assignmentId + '__' + uid), { method: 'POST', body: JSON.stringify(body) }, function (response) {
      if (!result) return;
      if (response.status === 200 || response.status === 201) {
        lockForm();
        result.innerHTML = '<i class="fas fa-check-circle"></i> Submitted — thank you, ' + escapeHtml(studentName) + '. Your teacher will review your results.';
        result.classList.remove('hidden'); result.style.background = 'rgba(16,185,129,.12)'; result.style.color = '#6ee7b7';
      } else if (response.status === 409) {
        lockForm(); result.textContent = 'This test was already submitted for your account.'; result.classList.remove('hidden');
      } else {
        submitted = false;
        result.textContent = response.status === 403
          ? 'The submission was rejected (permissions, enrollment, test or assignment window). Ask your teacher to check the assignment.'
          : response.status === 0 ? 'Network unreachable — press Submit again when you are back online.'
            : 'Submission failed (HTTP ' + response.status + '). Try again or ask your teacher for help.';
        result.classList.remove('hidden'); result.style.background = 'rgba(248,113,113,.1)'; result.style.color = '#f87171';
      }
    });
  }

  function renderStudent() {
    renderHeader();
    renderQuestions();
    var form = $('#test-form');
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var answered = cards.filter(function (card) { return card && !!responseValue(card); }).length;
      var unanswered = cards.length - answered;
      var modal = $('#review-modal');
      if (modal) modal.classList.add('open');
      var rvAnswered = $('#rv-answered'), rvUnanswered = $('#rv-unanswered'), rvMsg = $('#rv-msg');
      if (rvAnswered) rvAnswered.textContent = String(answered);
      if (rvUnanswered) rvUnanswered.textContent = String(unanswered);
      if (rvMsg) rvMsg.textContent = unanswered ? unanswered + ' unanswered question' + (unanswered === 1 ? '' : 's') + ' will be marked incorrect. You have ONE attempt.' : 'All answered. Submitting is final.';
    });
    var rvReview = $('#rv-review'), rvSubmit = $('#rv-submit'), modal = $('#review-modal');
    if (rvReview) rvReview.addEventListener('click', function () { if (modal) modal.classList.remove('open'); });
    if (rvSubmit) rvSubmit.addEventListener('click', function () { if (modal) modal.classList.remove('open'); trySubmit(false); });
    startedAt = Date.now();
    startTimer(assignment.durationMinutes);
  }

  function renderTeacherPreview() {
    renderHeader();
    renderQuestions();
    var header = $('#test-header');
    header.insertAdjacentHTML('afterbegin', '<div class="glass rounded-lg p-3 mb-4 text-xs font-semibold" style="border-left:3px solid #fbbf24;color:#fcd34d"><i class="fas fa-chalkboard-teacher text-xs"></i> Teacher preview — authorized assignment content. Submission is disabled.</div>');
    cards.forEach(function (card) { if (card) card.querySelectorAll('input,textarea').forEach(function (input) { input.disabled = true; }); });
    var button = $('#submit-btn'); if (button) { button.disabled = true; button.textContent = 'Teacher preview'; }
  }

  function loadAssignment(freshToken) {
    fetch(BASE + '/test_assignments/' + encodeURIComponent(assignmentId), { headers: { Authorization: 'Bearer ' + freshToken } })
      .then(function (response) { return response.json().catch(function () { return {}; }).then(function (body) { return { status: response.status, ok: response.ok, body: body }; }); })
      .then(function (response) {
        if (!response.ok || !response.body.fields) {
          gate('<h3 class="font-display text-lg font-bold text-white mb-2">Assignment unavailable</h3><p class="text-sm text-slate-300">The link is not authorized for this account. Sign in with the student enrolled in the assigned class, or ask your teacher for a new private link.</p>');
          return;
        }
        var data = decFields(response.body.fields);
        assignment = {
          classId: data.classId || '', testId: data.testId || '', title: data.title || '',
          className: data.className || data.classId || '', teacherUid: data.teacherUid || '',
          opensAt: data.opensAt || '', closesAt: data.closesAt || '',
          durationMinutes: Number(data.durationMinutes) || 20,
          questionCount: Number(data.questionCount) || 0,
          questionPayload: data.questionPayload || null,
        };
        uid = tokenUid(freshToken) || uid;
        if (assignment.testId !== shell.testId) {
          gate('<h3 class="font-display text-lg font-bold text-white mb-2">Wrong private test</h3><p class="text-sm text-slate-300">This link does not match the assignment. Ask your teacher for the correct link.</p>');
          return;
        }
        var opensAt = new Date(assignment.opensAt).getTime();
        var closesAt = new Date(assignment.closesAt).getTime();
        if (!assignment.classId || !assignment.teacherUid || !isFinite(opensAt) || !isFinite(closesAt) || opensAt > closesAt) {
          gate('<h3 class="font-display text-lg font-bold text-white mb-2">Assignment unavailable</h3><p class="text-sm text-slate-300">The assignment has invalid class or scheduling information. Ask your teacher to republish it.</p>');
          return;
        }
        var isTeacher = !!uid && uid === assignment.teacherUid;
        if (!isTeacher && !studentName) { signInGate(); return; }
        if (!isTeacher) {
          var now = Date.now();
          if (now < opensAt || now > closesAt) {
            gate('<h3 class="font-display text-lg font-bold text-white mb-2">Assignment is not open</h3><p class="text-sm text-slate-300">Ask your teacher if you think this is a mistake.</p>');
            return;
          }
        }
        if (!assignment.questionPayload || !validPayload(assignment.questionPayload) || assignment.questionCount !== assignment.questionPayload.questions.length) {
          gate('<h3 class="font-display text-lg font-bold text-white mb-2">Questions unavailable</h3><p class="text-sm text-slate-300">The authorized assignment does not contain a valid private question payload. Ask your teacher to republish the assignment.</p>');
          return;
        }
        test = assignment.questionPayload;
        if (isTeacher) { renderTeacherPreview(); return; }
        rest('/test_submissions/' + encodeURIComponent(assignmentId + '__' + uid), {}, function (submission) {
          if (submission.status === 0) { gate('<p class="text-sm text-slate-300">Could not check your previous attempt. Reconnect and reopen the link.</p>'); return; }
          if (submission.ok) {
            renderHeader();
            gate('<h3 class="font-display text-lg font-bold text-white mb-2"><i class="fas fa-check-circle" style="color:#34d399"></i> Already submitted</h3><p class="text-sm text-slate-300">Your teacher has your answers. You cannot submit this assignment again.</p>');
            return;
          }
          if (submission.status !== 404) {
            gate('<h3 class="font-display text-lg font-bold text-white mb-2">Could not verify your attempt</h3><p class="text-sm text-slate-300">The private service did not confirm whether you already submitted. Reconnect and reopen the link; no questions were unlocked.</p>');
            return;
          }
          renderStudent();
        });
      }).catch(function () {
        gate('<p class="text-sm text-slate-300">Could not reach the private assignment service. Reconnect and reopen the link.</p>');
      });
  }

  function boot() {
    if (!shell || !manifest || !shell.testId || !shell.questionCount) { gate('Private test shell is incomplete.'); return; }
    if (!assignmentId) {
      gate('<h3 class="font-display text-lg font-bold text-white mb-2">Private assignment link required</h3><p class="text-sm text-slate-300">Open the exact link your teacher shared. This page has no public questions.</p>');
      return;
    }
    if (!token && !refreshToken) { signInGate(); return; }
    ensureToken(function (fresh) {
      if (!fresh) { signInGate(); return; }
      uid = tokenUid(fresh);
      if (!uid) { signInGate(); return; }
      loadAssignment(fresh);
    });
  }

  document.addEventListener('fullscreenchange', function () {
    var now = !!document.fullscreenElement;
    if (now === false && document.fullscreenElement === null && startedAt && !submitted) integrity.fsExits += 1;
  });
  window.addEventListener('blur', function () { if (startedAt && !submitted) integrity.blurs += 1; });
  boot();
})();
