/* Story Quest — deterministic, beginner-friendly writing adventures.
   Progress is device-local and scoped to the existing CMC student UID.
   No AI request, automatic rewriting, or new authentication is involved. */
(function () {
  'use strict';

  var LEVELS = [
    {
      key: 'arrival', number: 1, title: 'The Arrival', shortTitle: 'Arrival',
      image: 'temple-arrival.svg',
      alt: 'Original fictional temple courtyard with stone towers, a forest, and lotus flowers',
      objective: 'Write 2 complete sentences describing the ancient temple. Include what you see and where it stands.',
      hint: 'Think about two details: what does the temple look like, and what is around it? Each sentence needs a subject and a verb.'
    },
    {
      key: 'message', number: 2, title: 'The Mysterious Message', shortTitle: 'Message',
      image: 'hidden-message.svg',
      alt: 'Original fictional message and glowing symbol in a stone temple corridor',
      objective: 'Correct the grammar and punctuation in all 3 sentences. Rewrite each sentence in the box below it.',
      hint: 'Look for a capital letter at the beginning, the correct verb for the subject, a comma before “and” joining two complete ideas, and a final punctuation mark.'
    },
    {
      key: 'passage', number: 3, title: 'The Hidden Passage', shortTitle: 'Passage',
      image: 'hidden-passage.svg',
      alt: 'Original fictional narrow passage opening between ancient stone walls',
      objective: 'Arrange all 4 sentences into a logical paragraph. Select a sentence to add it, then use the arrows to change its order.',
      hint: 'Start with what Maya notices, then show what she does, what happens next, and finally what she finds.'
    },
    {
      key: 'guardian', number: 4, title: 'The Guardian’s Question', shortTitle: 'Guardian',
      image: 'guardian.svg',
      alt: 'Original fictional guardian figure standing beside a glowing lotus in a temple chamber',
      objective: 'Write a creative response of 2 sentences. Explain what you would do and why. There is more than one good answer.',
      hint: 'A thoughtful answer can include a feeling, a careful action, and a reason beginning with “because” or “so”.'
    },
    {
      key: 'discovery', number: 5, title: 'The Final Discovery', shortTitle: 'Discovery',
      image: 'final-discovery.svg',
      alt: 'Original fictional hidden chamber with a golden lotus carving and warm light',
      objective: 'Write a short story of 3 sentences (35–70 words) explaining what you discovered and how you felt.',
      hint: 'Tell the story in a clear order: what you found, what you did, and how you felt. Your own words make the ending special.'
    }
  ];

  var CORRECTIONS = [
    {
      original: 'the ancient temple stands beside the forest',
      answer: 'The ancient temple stands beside the forest.',
      rule: 'Start with a capital letter and end the sentence with a period.'
    },
    {
      original: 'Maya and Somchai was exploring the courtyard',
      answer: 'Maya and Somchai were exploring the courtyard.',
      rule: '“Maya and Somchai” is plural, so use “were” instead of “was”. Add a final period.'
    },
    {
      original: 'I found a small door behind the pillar and i opened it',
      answer: 'I found a small door behind the pillar, and I opened it.',
      rule: 'Use a comma before “and” when it joins two complete ideas. Capitalize “I” and add a final period.'
    }
  ];

  var PARAGRAPH = [
    { id: 'crack', text: 'Maya noticed a line of small cracks beside the stone wall.' },
    { id: 'leaf', text: 'She gently lifted a fallen leaf, revealing a narrow passage.' },
    { id: 'air', text: 'Cool air moved through the opening as the torchlight flickered.' },
    { id: 'room', text: 'The hidden room was waiting beyond the doorway.' }
  ];
  var PARAGRAPH_ORDER = ['crack', 'leaf', 'air', 'room'];
  var PARAGRAPH_BANK = ['air', 'crack', 'room', 'leaf'];
  var VERB_WORDS = ('am is are was were be been being has have had do does did ' +
    'stand stands stood sit sits sat look looks looked see sees saw find finds found ' +
    'open opens opened walk walks walked explore explores explored discover discovers discovered ' +
    'feel feels felt think thinks thought know knows knew go goes went come comes came ' +
    'make makes made give gives gave take takes took put places placed place move moves moved ' +
    'hear hears heard smell smells smelled show shows showed tell tells told say says said ' +
    'ask asks asked answer answers answered help helps helped protect protects protected ' +
    'share shares shared care cares cared wait waits waited notice notices noticed ' +
    'reveal reveals revealed hide hides hidden carry carries carried bring brings brought').split(' ');

  var content = null;
  var feedback = null;
  var currentLevel = 1;
  var completionVisible = false;
  var progress = freshProgress();
  var storageMode = 'session';
  var storageKey = '';
  var activeUid = '';
  var storageUnavailable = false;

  function freshProgress() {
    return {
      version: 1,
      started: false,
      currentLevel: 1,
      unlocked: 1,
      completed: [],
      answers: { arrival: '', message: ['', '', ''], passage: [], guardian: '', discovery: '' },
      hints: {},
      updatedAt: ''
    };
  }

  function clampLevel(value) {
    var number = Number(value);
    return Number.isFinite(number) ? Math.max(1, Math.min(5, Math.round(number))) : 1;
  }

  function levelByNumber(number) {
    return LEVELS[clampLevel(number) - 1];
  }

  function levelIndex(key) {
    return LEVELS.findIndex(function (level) { return level.key === key; });
  }

  function readStorage(key) {
    try { return window.localStorage.getItem(key) || ''; }
    catch (error) { storageUnavailable = true; return ''; }
  }

  function writeStorage(key, value) {
    try { window.localStorage.setItem(key, value); return true; }
    catch (error) { storageUnavailable = true; return false; }
  }

  function getStudentUid() {
    try { return String(window.localStorage.getItem('cmc-student-uid') || '').trim(); }
    catch (error) { storageUnavailable = true; return ''; }
  }

  function normalizeProgress(raw) {
    var clean = freshProgress();
    if (!raw || typeof raw !== 'object') return clean;
    clean.started = raw.started === true;
    clean.unlocked = clampLevel(raw.unlocked);
    if (Array.isArray(raw.completed)) {
      clean.completed = raw.completed.filter(function (key) { return levelIndex(key) >= 0; })
        .filter(function (key, index, list) { return list.indexOf(key) === index; })
        .sort(function (a, b) { return levelIndex(a) - levelIndex(b); });
    }
    if (raw.answers && typeof raw.answers === 'object') {
      if (typeof raw.answers.arrival === 'string') clean.answers.arrival = raw.answers.arrival;
      if (typeof raw.answers.guardian === 'string') clean.answers.guardian = raw.answers.guardian;
      if (typeof raw.answers.discovery === 'string') clean.answers.discovery = raw.answers.discovery;
      if (Array.isArray(raw.answers.message)) {
        clean.answers.message = CORRECTIONS.map(function (_, index) {
          return typeof raw.answers.message[index] === 'string' ? raw.answers.message[index] : '';
        });
      }
      if (Array.isArray(raw.answers.passage)) {
        clean.answers.passage = raw.answers.passage.filter(function (id, index, list) {
          return PARAGRAPH.some(function (sentence) { return sentence.id === id; }) && list.indexOf(id) === index;
        });
      }
    }
    if (raw.hints && typeof raw.hints === 'object') {
      clean.hints = {};
      LEVELS.forEach(function (level) { if (raw.hints[level.key] === true) clean.hints[level.key] = true; });
    }
    if (typeof raw.updatedAt === 'string') clean.updatedAt = raw.updatedAt;
    clean.unlocked = Math.max(clean.unlocked, clean.completed.length ? Math.min(5, levelIndex(clean.completed[clean.completed.length - 1]) + 2) : 1);
    // “Continue” always resumes the first unfinished level, even when the
    // player is currently reviewing or replaying an earlier completed one.
    var nextIncomplete = LEVELS.find(function (level) { return clean.completed.indexOf(level.key) < 0; });
    clean.currentLevel = nextIncomplete ? nextIncomplete.number : 5;
    return clean;
  }

  function loadProgress() {
    storageUnavailable = false;
    activeUid = getStudentUid();
    storageKey = activeUid ? 'cmc-story-quest-v1:' + encodeURIComponent(activeUid) : '';
    storageMode = storageKey ? 'device' : 'session';
    var raw = storageKey ? readStorage(storageKey) : '';
    if (storageUnavailable) {
      storageMode = 'session';
      storageKey = '';
    }
    progress = raw ? normalizeProgress(safeParse(raw)) : freshProgress();
    currentLevel = Math.min(progress.currentLevel, progress.unlocked);
  }

  function safeParse(value) {
    try { return JSON.parse(value); }
    catch (error) { return null; }
  }

  function saveProgress() {
    progress.updatedAt = new Date().toISOString();
    if (storageMode === 'device' && storageKey) {
      if (!writeStorage(storageKey, JSON.stringify(progress))) {
        storageMode = 'session';
        storageKey = '';
      }
    }
    updateLaunch();
  }

  function hasSavedProgress() {
    if (progress.started || progress.completed.length || progress.currentLevel > 1) return true;
    return Boolean(progress.answers.arrival || progress.answers.guardian || progress.answers.discovery ||
      progress.answers.message.some(function (value) { return Boolean(value); }) || progress.answers.passage.length);
  }

  function saveDescription() {
    if (storageMode === 'device') return hasSavedProgress() ? 'Saved on this device' : 'Device save ready';
    if (storageUnavailable) return 'Storage unavailable — session only';
    return 'Session only — no student UID is available';
  }

  function updateSaveStatus() {
    var status = document.getElementById('story-quest-save-status');
    if (status) status.textContent = saveDescription() + ' · Level ' + currentLevel + ' of 5';
    var launchStatus = document.getElementById('story-quest-launch-status');
    if (launchStatus) {
      if (progress.completed.length === 5) launchStatus.textContent = 'Adventure complete · Golden Lotus badge earned';
      else if (storageMode === 'device') launchStatus.textContent = (hasSavedProgress() ? 'Saved on this device' : 'Device save ready') + ' · ' + progress.completed.length + '/5 levels complete';
      else if (storageUnavailable) launchStatus.textContent = 'Storage unavailable · progress lasts for this visit only';
      else launchStatus.textContent = 'Session only · progress is not saved after you leave';
    }
  }

  function updateLaunch() {
    var button = document.getElementById('launch-story-quest');
    if (!button) return;
    var label = 'Begin the adventure';
    if (progress.completed.length === 5) label = 'Review the adventure';
    else if (hasSavedProgress()) label = 'Continue Level ' + Math.min(progress.currentLevel, progress.unlocked);
    button.innerHTML = label + ' <span aria-hidden="true">→</span>';
    updateSaveStatus();
  }

  function showView(name) {
    if (typeof window.showView === 'function') {
      window.showView(name);
      return;
    }
    document.querySelectorAll('.view').forEach(function (view) { view.classList.remove('active'); });
    var view = document.getElementById('view-' + name);
    if (view) view.classList.add('active');
    var back = document.getElementById('backBtn');
    if (back) back.classList.toggle('hidden', name === 'home');
  }

  function openQuest(number) {
    var requestedUid = getStudentUid();
    if (requestedUid !== activeUid) loadProgress();
    var requested = number ? clampLevel(number) : progress.currentLevel;
    if (requested > progress.unlocked) requested = progress.unlocked;
    currentLevel = requested;
    // Keep the furthest resume point when a level-map button opens an
    // earlier level for review. The visible level is tracked separately.
    progress.currentLevel = Math.max(progress.currentLevel, currentLevel);
    progress.started = true;
    completionVisible = progress.completed.indexOf(levelByNumber(currentLevel).key) >= 0;
    saveProgress();
    showView('storyquest');
    renderQuest();
    // Keep the sticky academy header visible; scrolling the view itself would
    // place its title underneath that header on smaller screens.
    window.scrollTo(0, 0);
  }

  function closeQuest() {
    updateLaunch();
    if (typeof window.goHome === 'function') window.goHome();
    else showView('home');
    var launch = document.getElementById('launch-story-quest');
    if (launch) launch.focus();
  }

  function renderLevelList() {
    var list = document.getElementById('story-quest-level-list');
    if (!list) return;
    list.replaceChildren();
    LEVELS.forEach(function (level) {
      var item = document.createElement('li');
      item.className = 'story-quest-level-item';
      var button = document.createElement('button');
      var unlocked = level.number <= progress.unlocked;
      var complete = progress.completed.indexOf(level.key) >= 0;
      button.type = 'button';
      button.className = 'story-quest-level-button';
      button.disabled = !unlocked;
      button.dataset.level = String(level.number);
      button.setAttribute('aria-label', 'Level ' + level.number + ': ' + level.title + (complete ? ' — completed' : unlocked ? '' : ' — locked'));
      if (level.number === currentLevel) button.setAttribute('aria-current', 'step');
      var number = document.createElement('span');
      number.className = 'story-quest-level-number';
      number.textContent = complete ? '✓' : String(level.number);
      var copy = document.createElement('span');
      copy.className = 'story-quest-level-copy';
      var title = document.createElement('strong');
      title.textContent = level.shortTitle;
      var state = document.createElement('small');
      state.textContent = complete ? 'Completed' : unlocked ? 'Ready to play' : 'Locked';
      copy.append(title, state);
      var marker = document.createElement('span');
      marker.className = 'story-quest-level-state';
      marker.setAttribute('aria-hidden', 'true');
      marker.textContent = complete ? '★' : unlocked ? '→' : '·';
      button.append(number, copy, marker);
      button.addEventListener('click', function () { openQuest(level.number); });
      item.appendChild(button);
      list.appendChild(item);
    });
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
    });
  }

  function setContent(html) {
    content.innerHTML = html;
  }

  function renderQuest() {
    if (!content) return;
    var level = levelByNumber(currentLevel);
    var image = document.getElementById('story-quest-scene-image');
    image.src = './images/story-quest/' + level.image;
    image.alt = level.alt;
    document.getElementById('story-quest-level-kicker').textContent = 'Level ' + level.number + ' of 5';
    document.getElementById('story-quest-level-title').textContent = level.title;
    document.getElementById('story-quest-star-count').textContent = String(progress.completed.length);
    document.getElementById('story-quest-feedback').replaceChildren();
    document.getElementById('story-quest-feedback').className = 'story-quest-feedback';
    document.getElementById('story-quest-hint-text').hidden = true;
    document.getElementById('story-quest-hint-text').textContent = '';
    document.getElementById('story-quest-hint').textContent = 'Need a hint?';
    document.getElementById('story-quest-actions').hidden = false;
    document.getElementById('story-quest-check').disabled = false;
    document.getElementById('story-quest-check').textContent = 'Check my answer';
    document.getElementById('story-quest-completion').hidden = true;
    document.getElementById('story-quest-certificate').hidden = true;
    renderLevelList();
    updateSaveStatus();
    if (level.key === 'arrival') renderArrival();
    else if (level.key === 'message') renderMessage();
    else if (level.key === 'passage') renderPassage();
    else if (level.key === 'guardian') renderGuardian();
    else renderDiscovery();
    if (completionVisible) showCompletion();
  }

  function writingTemplate(key, title, story, objective, placeholder, minimum) {
    return '<h3>' + escapeHtml(title) + '</h3>' +
      '<p class="story-quest-prompt">' + escapeHtml(story) + '</p>' +
      '<div class="story-quest-objective"><strong>Your mission:</strong><span>' + escapeHtml(objective) + '</span></div>' +
      '<label class="story-quest-label" for="sq-' + key + '-writing">Your writing</label>' +
      '<textarea class="story-quest-textarea" id="sq-' + key + '-writing" data-sq-writing="' + key + '" placeholder="' + escapeHtml(placeholder) + '"></textarea>' +
      '<div class="story-quest-writing-meta"><span>' + escapeHtml(minimum) + '</span><span data-sq-count="' + key + '"></span></div>';
  }

  function renderArrival() {
    setContent(writingTemplate('arrival', 'The Arrival',
      'Maya follows a path through the trees and reaches an ancient temple. The stone towers rise above the forest, and lotus flowers float beside the steps.',
      LEVELS[0].objective,
      'The temple is … It stands …', '2+ sentences · at least 12 words'));
    var textarea = document.getElementById('sq-arrival-writing');
    textarea.value = progress.answers.arrival;
    updateWritingCount('arrival');
  }

  function renderMessage() {
    var rows = CORRECTIONS.map(function (correction, index) {
      return '<div class="story-quest-correction-row" data-sq-correction-row="' + index + '">' +
        '<label for="sq-correction-' + index + '">Sentence ' + (index + 1) + '</label>' +
        '<p class="story-quest-original">Original: “' + escapeHtml(correction.original) + '”</p>' +
        '<input class="story-quest-answer-input" id="sq-correction-' + index + '" data-sq-correction="' + index + '" type="text" autocomplete="off" placeholder="Write the corrected sentence">' +
        '<div class="story-quest-row-feedback" data-sq-row-feedback="' + index + '"></div></div>';
    }).join('');
    setContent('<h3>The Mysterious Message</h3>' +
      '<p class="story-quest-prompt">A note beside the door has been washed by rain. Help Maya repair the message so the passage can be understood.</p>' +
      '<div class="story-quest-objective"><strong>Your mission:</strong><span>' + escapeHtml(LEVELS[1].objective) + '</span></div>' +
      '<div class="story-quest-correction-grid">' + rows + '</div>');
    CORRECTIONS.forEach(function (_, index) {
      document.getElementById('sq-correction-' + index).value = progress.answers.message[index] || '';
    });
  }

  function renderPassage() {
    setContent('<h3>The Hidden Passage</h3>' +
      '<p class="story-quest-prompt">Maya discovers a narrow opening in the temple wall. Put the events in order to reveal the hidden room.</p>' +
      '<div class="story-quest-objective"><strong>Your mission:</strong><span>' + escapeHtml(LEVELS[2].objective) + '</span></div>' +
      '<p class="story-quest-arrange-instructions">Sentences to use</p><div class="story-quest-arrange-bank" id="sq-arrange-bank"></div>' +
      '<p class="story-quest-arrange-instructions">Your paragraph</p><ol class="story-quest-ordered-list" id="sq-ordered-list"></ol>');
    renderArrangement();
  }

  function sentenceById(id) {
    return PARAGRAPH.find(function (sentence) { return sentence.id === id; });
  }

  function renderArrangement() {
    var bank = document.getElementById('sq-arrange-bank');
    var ordered = document.getElementById('sq-ordered-list');
    if (!bank || !ordered) return;
    bank.replaceChildren();
    PARAGRAPH_BANK.forEach(function (id) {
      var sentence = sentenceById(id);
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'story-quest-arrange-button';
      button.dataset.sqAction = 'add';
      button.dataset.sqId = id;
      button.disabled = progress.answers.passage.indexOf(id) >= 0;
      var number = document.createElement('span');
      number.className = 'story-quest-sentence-number';
      number.textContent = '+';
      var text = document.createElement('span');
      text.textContent = sentence.text;
      button.append(number, text);
      bank.appendChild(button);
    });
    ordered.replaceChildren();
    if (!progress.answers.passage.length) {
      var empty = document.createElement('li');
      empty.className = 'story-quest-empty-order';
      empty.textContent = 'Select a sentence above to begin your paragraph.';
      ordered.appendChild(empty);
      return;
    }
    progress.answers.passage.forEach(function (id, index) {
      var sentence = sentenceById(id);
      var item = document.createElement('li');
      item.className = 'story-quest-ordered-item';
      var text = document.createElement('div');
      text.className = 'story-quest-ordered-text';
      var number = document.createElement('span');
      number.className = 'story-quest-sentence-number';
      number.textContent = String(index + 1);
      var copy = document.createElement('span');
      copy.textContent = sentence.text;
      text.append(number, copy);
      var controls = document.createElement('div');
      controls.className = 'story-quest-order-controls';
      [['up', '↑', 'Move sentence up'], ['down', '↓', 'Move sentence down'], ['remove', '×', 'Remove sentence']].forEach(function (control) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'story-quest-order-button';
        button.dataset.sqAction = control[0];
        button.dataset.sqIndex = String(index);
        button.textContent = control[1];
        button.title = control[2];
        button.setAttribute('aria-label', control[2] + ' ' + (index + 1));
        button.disabled = control[0] === 'up' && index === 0 || control[0] === 'down' && index === progress.answers.passage.length - 1;
        controls.appendChild(button);
      });
      item.append(text, controls);
      ordered.appendChild(item);
    });
  }

  function renderGuardian() {
    setContent('<h3>The Guardian’s Question</h3>' +
      '<div class="story-quest-character"><small>The Guardian</small>“You have found the passage. What would you do if you discovered a treasure that others could learn from?”</div>' +
      '<div class="story-quest-objective"><strong>Your mission:</strong><span>' + escapeHtml(LEVELS[3].objective) + '</span></div>' +
      '<label class="story-quest-label" for="sq-guardian-writing">Your response</label>' +
      '<textarea class="story-quest-textarea" id="sq-guardian-writing" data-sq-writing="guardian" placeholder="I would … because …"></textarea>' +
      '<div class="story-quest-writing-meta"><span>2+ sentences · at least 20 words</span><span data-sq-count="guardian"></span></div>');
    var textarea = document.getElementById('sq-guardian-writing');
    textarea.value = progress.answers.guardian;
    updateWritingCount('guardian');
  }

  function renderDiscovery() {
    setContent(writingTemplate('discovery', 'The Final Discovery',
      'Beyond the doorway, Maya finds a hidden chamber. In the center is a golden lotus carving, surrounded by warm light and the sound of gentle rain.',
      LEVELS[4].objective,
      'I discovered … At first … In the end …', '3 sentences · 35–70 words'));
    var textarea = document.getElementById('sq-discovery-writing');
    textarea.value = progress.answers.discovery;
    updateWritingCount('discovery');
  }

  function words(text) {
    return String(text || '').match(/[A-Za-z0-9À-ÿ’'-]+/g) || [];
  }

  function sentenceParts(text) {
    return String(text || '').split(/[.!?]+/).map(function (part) { return part.trim(); }).filter(Boolean);
  }

  function writingMetrics(text) {
    return { words: words(text).length, sentences: sentenceParts(text).length };
  }

  function updateWritingCount(key) {
    var textarea = document.querySelector('[data-sq-writing="' + key + '"]');
    var count = document.querySelector('[data-sq-count="' + key + '"]');
    if (!textarea || !count) return;
    var metrics = writingMetrics(textarea.value);
    count.textContent = metrics.words + ' words · ' + metrics.sentences + ' sentences';
  }

  function hasVerb(sentence) {
    var sentenceWords = words(sentence).map(function (word) { return word.toLowerCase().replace(/[^a-z]/g, ''); });
    return sentenceWords.some(function (word) {
      return VERB_WORDS.indexOf(word) >= 0 || /(ed|ing)$/.test(word);
    });
  }

  function setFeedback(message, type) {
    feedback.replaceChildren();
    feedback.className = 'story-quest-feedback' + (type ? ' is-' + type : '');
    if (!message) return;
    if (Array.isArray(message)) {
      var list = document.createElement('ul');
      message.forEach(function (item) {
        var listItem = document.createElement('li');
        listItem.textContent = item;
        list.appendChild(listItem);
      });
      feedback.appendChild(list);
    } else feedback.textContent = message;
  }

  function normalizeAnswer(value) {
    return String(value || '').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
  }

  function correctionIssue(index, value) {
    var original = CORRECTIONS[index];
    var answer = normalizeAnswer(value);
    var target = normalizeAnswer(original.answer);
    if (answer === target) return '';
    if (index === 0) {
      if (!/^[A-Z]/.test(answer)) return original.rule;
      if (!/[.!?]$/.test(answer)) return 'Add a final punctuation mark to complete the sentence.';
      return original.rule;
    }
    if (index === 1) {
      if (!/\bwere\b/i.test(answer)) return 'Use “were” with “Maya and Somchai”.';
      if (!/[.!?]$/.test(answer)) return 'Add a final period to complete the sentence.';
      return original.rule;
    }
    if (!/\bI\b/.test(answer)) return 'Capitalize the pronoun “I”.';
    if (!/,?\s+and\s+/i.test(answer) || !/,/.test(answer)) return 'Add a comma before “and” joining the two complete ideas.';
    if (!/[.!?]$/.test(answer)) return 'Add a final period to complete the sentence.';
    return original.rule;
  }

  function checkArrival() {
    var text = progress.answers.arrival.trim();
    var metrics = writingMetrics(text);
    var parts = sentenceParts(text);
    var problems = [];
    if (metrics.sentences < 2) problems.push('Write at least 2 complete sentences.');
    if (metrics.words < 12) problems.push('Add a little more detail so your description has at least 12 words.');
    if (parts.some(function (part) { return words(part).length < 3; })) problems.push('Each sentence needs at least 3 words. Check for a sentence fragment.');
    if (parts.some(function (part) { return !hasVerb(part); })) problems.push('One sentence may be a fragment. Include a subject and an action or state of being.');
    if (text && !/[.!?]$/.test(text)) problems.push('End your last sentence with a period, question mark, or exclamation mark.');
    if (problems.length) {
      setFeedback(problems, 'error');
      return false;
    }
    setFeedback('Your description gives Maya a clear picture of the temple. The next clue is waiting!', 'success');
    return true;
  }

  function checkMessage() {
    var problems = [];
    var allCorrect = true;
    CORRECTIONS.forEach(function (correction, index) {
      var value = progress.answers.message[index] || '';
      var row = document.querySelector('[data-sq-correction-row="' + index + '"]');
      var rowFeedback = document.querySelector('[data-sq-row-feedback="' + index + '"]');
      var issue = correctionIssue(index, value);
      row.classList.toggle('is-correct', !issue);
      row.classList.toggle('is-incorrect', Boolean(issue));
      rowFeedback.className = 'story-quest-row-feedback ' + (issue ? 'incorrect' : 'correct');
      rowFeedback.textContent = issue || 'Correct — well done!';
      if (issue) {
        allCorrect = false;
        problems.push('Sentence ' + (index + 1) + ': ' + issue);
      }
    });
    if (!allCorrect) {
      setFeedback(problems, 'error');
      return false;
    }
    setFeedback('The message is clear again. Maya can follow the corrected clues!', 'success');
    return true;
  }

  function checkPassage() {
    if (progress.answers.passage.length !== PARAGRAPH.length) {
      setFeedback('Place all 4 sentences in your paragraph before checking.', 'error');
      return false;
    }
    var firstWrong = progress.answers.passage.findIndex(function (id, index) { return id !== PARAGRAPH_ORDER[index]; });
    if (firstWrong >= 0) {
      setFeedback('Sentence ' + (firstWrong + 1) + ' is not the best next step. Read your paragraph from beginning to end and try another order.', 'error');
      return false;
    }
    setFeedback('The events now flow logically. The hidden room is ready to open!', 'success');
    return true;
  }

  function writingFeedback(key) {
    var text = progress.answers[key].trim();
    var metrics = writingMetrics(text);
    var problems = [];
    if (key === 'guardian') {
      if (metrics.sentences < 2) problems.push('Write at least 2 sentences so your response explains your choice.');
      if (metrics.words < 20) problems.push('Add a little more detail so your response has at least 20 words.');
    } else {
      if (metrics.sentences < 3) problems.push('Write at least 3 sentences to tell the discovery story.');
      if (metrics.words < 35) problems.push('Add more story detail so your response has at least 35 words.');
      if (metrics.words > 70) problems.push('This is a short-story challenge: try to keep your response to 70 words or fewer.');
    }
    if (text && !/[.!?]$/.test(text)) problems.push('End your last sentence with a punctuation mark.');
    if (problems.length) {
      setFeedback(problems, 'error');
      return false;
    }
    var messages = ['Your idea is clear and your writing adds a new part to the adventure.'];
    if (/\b(because|so|then|when|but|if)\b/i.test(text)) messages.push('You used a connecting word to explain what happened or why.');
    else if (key === 'guardian') messages.push('Try adding “because” or “then” next time to explain your reasoning even more clearly.');
    if (/\b(feel|felt|happy|sad|excited|nervous|careful|kind|proud|curious|safe)\b/i.test(text)) messages.push('You shared a feeling or value, which makes your response personal.');
    setFeedback(messages.join(' '), 'success');
    return true;
  }

  function checkCurrentLevel() {
    var level = levelByNumber(currentLevel);
    var valid = false;
    if (level.key === 'arrival') valid = checkArrival();
    else if (level.key === 'message') valid = checkMessage();
    else if (level.key === 'passage') valid = checkPassage();
    else valid = writingFeedback(level.key);
    if (valid) completeLevel(level);
  }

  function completeLevel(level) {
    var index = levelIndex(level.key);
    if (progress.completed.indexOf(level.key) < 0) progress.completed.push(level.key);
    progress.completed.sort(function (a, b) { return levelIndex(a) - levelIndex(b); });
    progress.unlocked = Math.max(progress.unlocked, Math.min(5, index + 2));
    if (index < 4) progress.currentLevel = Math.max(progress.currentLevel, index + 2);
    else progress.currentLevel = 5;
    progress.started = true;
    completionVisible = true;
    saveProgress();
    renderLevelList();
    document.getElementById('story-quest-star-count').textContent = String(progress.completed.length);
    showCompletion();
  }

  function studentName() {
    try {
      var name = String(window.localStorage.getItem('cmc-student-name') || '').trim();
      if (name && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(name)) return name;
    } catch (error) { /* use the friendly fallback */ }
    return 'Creative Minds Explorer';
  }

  function appendCertificateWriting(container, label, text) {
    if (!text || !text.trim()) return;
    var heading = document.createElement('p');
    heading.textContent = label;
    var quote = document.createElement('blockquote');
    quote.textContent = text.trim();
    container.append(heading, quote);
  }

  function showCompletion() {
    var level = levelByNumber(currentLevel);
    var finalLevel = level.number === 5;
    var panel = document.getElementById('story-quest-completion');
    panel.hidden = false;
    document.getElementById('story-quest-actions').hidden = true;
    document.getElementById('story-quest-hint-text').hidden = true;
    document.getElementById('story-quest-completion-kicker').textContent = finalLevel ? 'Adventure complete' : 'Level ' + level.number + ' complete';
    document.getElementById('story-quest-completion-title').textContent = finalLevel ? 'The Golden Lotus is yours!' : 'A new path opens';
    var messages = {
      arrival: 'Your description helped Maya see the temple clearly. A mysterious message is waiting.',
      message: 'Your corrected message revealed the way to the hidden passage.',
      passage: 'Your paragraph told the events in a logical order. The Guardian is ready to speak.',
      guardian: 'Your response gave the Guardian a new idea to consider. One final discovery remains.',
      discovery: 'Your story explains the discovery in your own words. You completed all five levels!'
    };
    document.getElementById('story-quest-completion-message').textContent = messages[level.key];
    var reward = document.getElementById('story-quest-reward');
    reward.textContent = finalLevel ? '✦ Golden Lotus badge + completion certificate' : '✦ Story star earned · ' + progress.completed.length + ' of 5';
    var next = document.getElementById('story-quest-next');
    next.textContent = finalLevel ? 'Return to academy' : 'Continue to Level ' + (level.number + 1);
    var contributionText = '';
    if (level.key === 'message') contributionText = progress.answers.message.filter(Boolean).join(' ');
    else if (level.key === 'passage') contributionText = progress.answers.passage.map(function (id) { return sentenceById(id).text; }).join(' ');
    else contributionText = progress.answers[level.key];
    var contribution = document.getElementById('story-quest-contribution');
    contribution.replaceChildren();
    contribution.hidden = !contributionText || !contributionText.trim();
    appendCertificateWriting(contribution, 'Your words in the adventure', contributionText);
    var certificate = document.getElementById('story-quest-certificate');
    certificate.replaceChildren();
    certificate.hidden = !finalLevel;
    // Completed work is a review snapshot. Use “Replay this level” for a fresh attempt.
    content.querySelectorAll('textarea, input, button').forEach(function (field) { field.disabled = true; });
    if (finalLevel) {
      var title = document.createElement('h4');
      title.textContent = 'Creative Minds Story Quest Certificate';
      var awarded = document.createElement('p');
      awarded.textContent = 'Awarded to ' + studentName() + ' for completing The Lost Temple of Angkor and sharing your writing with the adventure.';
      certificate.append(title, awarded);
      appendCertificateWriting(certificate, 'Your arrival description', progress.answers.arrival);
      appendCertificateWriting(certificate, 'Your corrected message', progress.answers.message.filter(Boolean).join(' '));
      appendCertificateWriting(certificate, 'Your hidden-passage paragraph', progress.answers.passage.map(function (id) { return sentenceById(id).text; }).join(' '));
      appendCertificateWriting(certificate, 'Your response to the Guardian', progress.answers.guardian);
      appendCertificateWriting(certificate, 'Your final discovery story', progress.answers.discovery);
    }
  }

  function replayLevel() {
    var level = levelByNumber(currentLevel);
    if (level.key === 'arrival' || level.key === 'guardian' || level.key === 'discovery') progress.answers[level.key] = '';
    else if (level.key === 'message') progress.answers.message = ['', '', ''];
    else progress.answers.passage = [];
    completionVisible = false;
    saveProgress();
    renderQuest();
    var firstInput = content.querySelector('textarea, input, button');
    if (firstInput) firstInput.focus();
  }

  function nextLevel() {
    var level = levelByNumber(currentLevel);
    if (level.number < 5) openQuest(level.number + 1);
    else closeQuest();
  }

  function restartAdventure() {
    var confirmed = window.confirm(storageMode === 'device'
      ? 'Restart The Lost Temple of Angkor? This clears your Story Quest answers, stars, and saved progress on this device.'
      : 'Restart The Lost Temple of Angkor? This clears your Story Quest answers and progress for this visit.');
    if (!confirmed) return;
    progress = freshProgress();
    currentLevel = 1;
    completionVisible = false;
    if (storageMode === 'device' && storageKey) writeStorage(storageKey, JSON.stringify(progress));
    saveProgress();
    renderQuest();
  }

  function toggleHint() {
    var level = levelByNumber(currentLevel);
    var hint = document.getElementById('story-quest-hint-text');
    var showing = !hint.hidden;
    hint.hidden = showing;
    hint.textContent = showing ? '' : level.hint;
    document.getElementById('story-quest-hint').textContent = showing ? 'Need a hint?' : 'Hide hint';
    if (!showing) {
      progress.hints[level.key] = true;
      saveProgress();
    }
  }

  function handleContentInput(event) {
    var target = event.target;
    if (target.matches('[data-sq-writing]')) {
      var key = target.dataset.sqWriting;
      if (Object.prototype.hasOwnProperty.call(progress.answers, key) && typeof progress.answers[key] === 'string') {
        progress.answers[key] = target.value;
        progress.started = true;
        updateWritingCount(key);
        saveProgress();
      }
    } else if (target.matches('[data-sq-correction]')) {
      var index = Number(target.dataset.sqCorrection);
      if (index >= 0 && index < progress.answers.message.length) {
        progress.answers.message[index] = target.value;
        progress.started = true;
        var row = document.querySelector('[data-sq-correction-row="' + index + '"]');
        if (row) row.classList.remove('is-correct', 'is-incorrect');
        var rowFeedback = document.querySelector('[data-sq-row-feedback="' + index + '"]');
        if (rowFeedback) { rowFeedback.textContent = ''; rowFeedback.className = 'story-quest-row-feedback'; }
        saveProgress();
      }
    }
  }

  function handleContentClick(event) {
    var button = event.target.closest('[data-sq-action]');
    if (!button || !content.contains(button)) return;
    var action = button.dataset.sqAction;
    if (action === 'add') {
      var id = button.dataset.sqId;
      if (progress.answers.passage.indexOf(id) < 0 && sentenceById(id)) progress.answers.passage.push(id);
    } else if (action === 'remove') {
      progress.answers.passage.splice(Number(button.dataset.sqIndex), 1);
    } else if (action === 'up' || action === 'down') {
      var index = Number(button.dataset.sqIndex);
      var other = action === 'up' ? index - 1 : index + 1;
      if (index >= 0 && other >= 0 && other < progress.answers.passage.length) {
        var temporary = progress.answers.passage[index];
        progress.answers.passage[index] = progress.answers.passage[other];
        progress.answers.passage[other] = temporary;
      }
    } else return;
    progress.started = true;
    saveProgress();
    renderArrangement();
  }

  function init() {
    content = document.getElementById('story-quest-content');
    feedback = document.getElementById('story-quest-feedback');
    if (!content || !feedback || !document.getElementById('story-quest-completion')) return;
    loadProgress();
    updateLaunch();
    document.getElementById('launch-story-quest').addEventListener('click', function () { openQuest(); });
    document.getElementById('story-quest-back').addEventListener('click', closeQuest);
    document.getElementById('story-quest-completion-home').addEventListener('click', closeQuest);
    document.getElementById('story-quest-restart').addEventListener('click', restartAdventure);
    document.getElementById('story-quest-hint').addEventListener('click', toggleHint);
    document.getElementById('story-quest-check').addEventListener('click', checkCurrentLevel);
    document.getElementById('story-quest-next').addEventListener('click', nextLevel);
    document.getElementById('story-quest-replay').addEventListener('click', replayLevel);
    content.addEventListener('input', handleContentInput);
    content.addEventListener('click', handleContentClick);
    window.addEventListener('storage', function (event) {
      if (!storageKey || event.key !== storageKey || !event.newValue) return;
      var incoming = normalizeProgress(safeParse(event.newValue));
      if (JSON.stringify(incoming) === JSON.stringify(progress)) return;
      progress = incoming;
      currentLevel = Math.min(currentLevel, progress.unlocked);
      updateLaunch();
      if (document.getElementById('view-storyquest').classList.contains('active')) renderQuest();
    });
  }

  document.addEventListener('DOMContentLoaded', init);
}());
