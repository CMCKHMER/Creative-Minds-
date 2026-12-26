import {
  analyseWriting,
  applyGrammarFixes,
  countWords,
  detectGrammar,
  normalisePortfolioEntry,
  normaliseWeeklySubmission,
  parsePortfolio,
  pictureStoryGuide,
  portfolioSummary,
  splitSentences,
  weeklySubmissionFileName,
  weeklySubmissionText,
  WRITECRAFT_MAX_ENTRIES,
  WRITECRAFT_MAX_TEXT,
} from './cmc-writecraft-engine.js';

const SCENES = {
  market: {
    title: 'Lantern Market',
    image: './images/writecraft/market.svg',
    alt: 'A fictional lantern-lit market at dusk',
    description: 'Lanterns glow above two fruit stalls while two people walk down a narrow market street.',
    notes: 'Lanterns glow above the fruit stalls. Two people walk down the narrow street.',
  },
  garden: {
    title: 'Quiet Garden',
    image: './images/writecraft/garden.svg',
    alt: 'A fictional garden with a pond, lotus flowers, and trees',
    description: 'A small pond reflects the trees while lotus flowers open beside a stone path.',
    notes: 'Lotus flowers float on the pond. A stone path leads between the trees.',
  },
  rain: {
    title: 'Riverside Rain',
    image: './images/writecraft/rain.svg',
    alt: 'A fictional rain shower over a riverside town',
    description: 'Rain falls over the town as two people carry umbrellas beside the river.',
    notes: 'Rain taps on two umbrellas. The river reflects the lights of the town.',
  },
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const WRITECRAFT_SUBMISSION_URL = 'https://us-central1-creative-minds-cambodia.cloudfunctions.net/submitWriteCraftWeekly';
const WRITECRAFT_INVITE_ACCESS_URL = 'https://us-central1-creative-minds-cambodia.cloudfunctions.net/writeCraftInviteAccess';
const WRITECRAFT_INVITE_CREATE_URL = 'https://us-central1-creative-minds-cambodia.cloudfunctions.net/createWriteCraftInvite';
const WRITECRAFT_INVITE_STORAGE_KEY = 'cmc-writecraft-invite-token';
const CATEGORY_LABEL = { coach: 'Coach draft', grammar: 'Grammar draft', picture: 'Picture story', weekly: 'Weekly writing' };
const state = {
  drafts: {
    coach: { title: '', text: '', entryId: '' },
    grammar: { title: '', text: '', entryId: '' },
    picture: { title: '', text: '', notes: '', picture: 'market', entryId: '' },
  },
  pictureScene: 'market',
  upload: null,
  uploadUrl: '',
  pictureNotesTouched: false,
  grammarIssues: [],
  coachAnalysis: null,
  portfolio: [],
  portfolioLoaded: false,
  storageKey: '',
  storageMode: 'session',
  ai: null,
  aiPromise: null,
  aiReady: false,
  aiFailed: false,
  aiBusy: false,
  aiRemaining: 10,
  idCounter: 0,
  weekly: {
    name: '', schoolId: '', date: '', writing: '', entryId: '', uid: '',
  },
  weeklySubmitting: false,
  weeklyInviteToken: '',
  weeklyInviteAllowed: false,
  weeklyCanCreateInvite: false,
  weeklyInviteBusy: false,
  writingPasteProtected: false,
};

function byId(id) { return document.getElementById(id); }
function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}
function clear(node) { if (node) node.replaceChildren(); }
function setText(id, text) { const node = byId(id); if (node) node.textContent = text; }
function notify(message, type = 'info') {
  const container = byId('toasts');
  if (!container) return;
  const node = make('div', `toast toast-${type}`, message);
  container.appendChild(node);
  window.setTimeout(() => node.remove(), 3200);
}
function showToolView(name) {
  if (typeof window.showView === 'function') {
    window.showView(name);
  } else {
    document.querySelectorAll('.view').forEach((view) => view.classList.remove('active'));
    const view = byId(`view-${name}`);
    if (view) view.classList.add('active');
    const back = byId('backBtn');
    if (back) back.classList.toggle('hidden', name === 'home');
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function goHome() {
  if (typeof window.goHome === 'function') window.goHome();
  else showToolView('home');
}
function draftFor(tool) { return state.drafts[tool]; }
function updateDraftState(tool) {
  if (tool === 'coach') setText('coachDraftState', draftFor('coach').entryId ? 'Saved in portfolio' : 'Unsaved draft');
}
function syncFields() {
  const fields = {
    coachTitle: state.drafts.coach.title,
    coachText: state.drafts.coach.text,
    grammarTitle: state.drafts.grammar.title,
    grammarText: state.drafts.grammar.text,
    pictureTitle: state.drafts.picture.title,
    pictureNotes: state.drafts.picture.notes,
    pictureText: state.drafts.picture.text,
  };
  Object.entries(fields).forEach(([id, value]) => { const field = byId(id); if (field) field.value = value; });
  updateDraftState('coach');
}
function liveStats(tool) {
  const draft = draftFor(tool);
  const words = countWords(draft.text);
  const sentences = splitSentences(draft.text).length;
  const id = tool === 'coach' ? 'coachLiveStats' : tool === 'grammar' ? 'grammarLiveStats' : 'pictureLiveStats';
  setText(id, `${words} word${words === 1 ? '' : 's'} · ${sentences} sentence${sentences === 1 ? '' : 's'}`);
}
function updateAllStats() { ['coach', 'grammar', 'picture'].forEach(liveStats); }

function renderCoachFeedback(analysis) {
  const box = byId('coachFeedback');
  if (!box) return;
  clear(box);
  if (!analysis.ok) {
    box.appendChild(make('p', '', analysis.suggestions[0] || 'Write a few sentences first.'));
    return;
  }
  if (analysis.strengths.length) {
    box.appendChild(make('strong', '', 'What works'));
    const list = make('ul');
    analysis.strengths.forEach((item) => list.appendChild(make('li', 'wc-strength', item)));
    box.appendChild(list);
  }
  box.appendChild(make('strong', '', 'Your next steps'));
  const list = make('ol');
  analysis.suggestions.forEach((item) => list.appendChild(make('li', '', item)));
  box.appendChild(list);
  box.appendChild(make('p', 'wc-muted', 'Use Grammar Detective for exact corrections, or ask the optional AI coach for a second opinion.'));
}

function renderGrammarIssues() {
  const list = byId('grammarIssues');
  if (!list) return;
  clear(list);
  state.grammarIssues.forEach((issue, index) => {
    const card = make('article', 'wc-issue');
    card.appendChild(make('span', 'wc-issue-category', issue.category));
    const original = make('span', 'wc-issue-original', issue.original);
    card.appendChild(original);
    card.appendChild(make('span', 'wc-issue-replacement', `→ ${issue.replacement}`));
    card.appendChild(make('p', 'wc-issue-rule', issue.rule));
    const apply = make('button', 'wc-issue-apply', 'Apply this fix');
    apply.type = 'button';
    apply.addEventListener('click', () => applyOneGrammarFix(index));
    card.appendChild(apply);
    list.appendChild(card);
  });
  const applyAll = byId('grammarApplyAll');
  if (applyAll) applyAll.hidden = state.grammarIssues.length === 0;
}

function runGrammarCheck() {
  const field = byId('grammarText');
  if (!field) return;
  const draft = draftFor('grammar');
  draft.text = field.value;
  const result = detectGrammar(draft.text);
  state.grammarIssues = result.issues;
  const summary = byId('grammarSummary');
  if (summary) {
    clear(summary);
    if (!draft.text.trim()) {
      summary.appendChild(make('p', '', 'Write some text, then choose “Find grammar issues”.'));
    } else if (!result.issues.length) {
      summary.appendChild(make('p', 'wc-clean', 'No common-rule issues found. Your meaning is unchanged; a teacher can still review the style.'));
    } else {
      summary.appendChild(make('strong', '', `${result.count} possible fix${result.count === 1 ? '' : 'es'} found`));
      summary.appendChild(make('p', '', 'Review each suggestion before applying it. Apply all fixes only when you are happy with the corrected text.'));
    }
  }
  renderGrammarIssues();
  liveStats('grammar');
}

function applyOneGrammarFix(index) {
  const issue = state.grammarIssues[index];
  const field = byId('grammarText');
  if (!issue || !field) return;
  if (field.value.slice(issue.start, issue.end) !== issue.original) {
    notify('The text changed. Check the grammar again before applying a fix.', 'error');
    runGrammarCheck();
    return;
  }
  field.value = applyGrammarFixes(field.value, [issue]);
  draftFor('grammar').text = field.value;
  notify('Fix applied. Review the text and check again if you want.', 'success');
  runGrammarCheck();
}

function applyAllGrammarFixes() {
  const field = byId('grammarText');
  if (!field || !state.grammarIssues.length) return;
  const count = state.grammarIssues.length;
  field.value = applyGrammarFixes(field.value, state.grammarIssues);
  draftFor('grammar').text = field.value;
  notify(`${count} suggested fix${count === 1 ? '' : 'es'} applied.`, 'success');
  runGrammarCheck();
}

function renderPictureGuide() {
  const list = byId('pictureGuide');
  if (!list) return;
  clear(list);
  const scene = SCENES[state.pictureScene] || null;
  const guide = pictureStoryGuide(scene, state.drafts.picture.notes);
  [guide.opening, guide.middle, guide.ending, guide.target].forEach((item) => list.appendChild(make('li', '', item)));
  setText('picturePrompt', scene
    ? `Write a 35–80 word story about ${scene.title}. Use what you notice, one action, and a clear ending.`
    : 'Write a 35–80 word story about the image you selected. Describe what you see before imagining what happens.');
}

function renderPicturePreview() {
  const image = byId('pictureImage');
  const previewText = byId('picturePreviewText');
  if (!image || !previewText) return;
  if (state.upload && state.uploadUrl) {
    image.src = state.uploadUrl;
    image.alt = `Preview of ${state.upload.name}`;
    image.hidden = false;
    previewText.textContent = `Your image: ${state.upload.name}. Describe it yourself or use the optional AI description.`;
  } else if (SCENES[state.pictureScene]) {
    const scene = SCENES[state.pictureScene];
    image.src = scene.image;
    image.alt = scene.alt;
    image.hidden = false;
    previewText.textContent = scene.description;
  } else {
    image.hidden = true;
    image.removeAttribute('src');
    previewText.textContent = 'This story used an uploaded image. The image itself is not saved in the portfolio; your notes and story are saved.';
  }
  document.querySelectorAll('[data-wc-scene]').forEach((button) => {
    const selected = button.dataset.wcScene === state.pictureScene && !state.upload;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
}

function selectScene(id, resetNotes = true) {
  if (!SCENES[id]) return;
  if (state.uploadUrl) URL.revokeObjectURL(state.uploadUrl);
  state.upload = null;
  state.uploadUrl = '';
  const file = byId('pictureFile');
  if (file) file.value = '';
  state.pictureScene = id;
  state.drafts.picture.picture = id;
  if (resetNotes && (!state.pictureNotesTouched || !state.drafts.picture.notes)) {
    state.drafts.picture.notes = SCENES[id].notes;
    const notes = byId('pictureNotes');
    if (notes) notes.value = SCENES[id].notes;
  }
  if (!state.drafts.picture.title) {
    state.drafts.picture.title = SCENES[id].title;
    const title = byId('pictureTitle');
    if (title) title.value = SCENES[id].title;
  }
  setText('pictureFileStatus', '');
  renderPicturePreview();
  renderPictureGuide();
}

function handlePictureFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    notify('Choose a JPG, PNG, or WebP image.', 'error');
    event.target.value = '';
    return;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    notify('That image is over 5 MB. Choose a smaller image.', 'error');
    event.target.value = '';
    return;
  }
  if (state.uploadUrl) URL.revokeObjectURL(state.uploadUrl);
  state.upload = { blob: file, name: file.name };
  state.uploadUrl = URL.createObjectURL(file);
  state.pictureScene = '';
  state.drafts.picture.picture = 'upload';
  state.pictureNotesTouched = false;
  state.drafts.picture.notes = '';
  const notes = byId('pictureNotes');
  if (notes) notes.value = '';
  setText('pictureFileStatus', 'Image ready for a local preview. It is not uploaded or saved.');
  renderPicturePreview();
  renderPictureGuide();
  updateAiUi();
}

function studentUid() {
  try { return String(window.localStorage.getItem('cmc-student-uid') || '').trim(); }
  catch { state.storageMode = 'session'; return ''; }
}
function weeklyNameFromSession() {
  try {
    return String((window.CMC_NG && window.CMC_NG.get && window.CMC_NG.get())
      || window.localStorage.getItem('cmc-student-name') || '').trim().slice(0, 120);
  } catch { return ''; }
}
function resetWeeklyForStudent(uid) {
  state.weekly.name = weeklyNameFromSession();
  state.weekly.schoolId = '';
  state.weekly.date = localDateValue();
  state.weekly.writing = '';
  state.weekly.entryId = '';
  state.weekly.uid = uid;
  syncWeeklyFields();
  setWeeklyStatus('Weekly form ready for this student.');
}
function handlePortfolioAuthChange() {
  const uid = studentUid();
  if (state.weekly.uid !== uid) resetWeeklyForStudent(uid);
  loadPortfolio(true);
  void refreshWeeklyInviteAccess();
}
function loadPortfolio(force = false) {
  const uid = studentUid();
  const nextKey = uid ? `cmc-writecraft-portfolio-v1:${encodeURIComponent(uid)}` : '';
  if (!nextKey) {
    state.storageKey = '';
    state.storageMode = 'session';
    // Opening the portfolio must not erase a session-only save.
    if (force || !state.portfolioLoaded) state.portfolio = [];
    state.portfolioLoaded = true;
    updatePortfolioCount();
    renderPortfolio();
    return;
  }
  if (!force && state.portfolioLoaded && state.storageKey === nextKey) {
    updatePortfolioCount();
    renderPortfolio();
    return;
  }
  state.storageKey = nextKey;
  state.storageMode = 'device';
  try { state.portfolio = parsePortfolio(window.localStorage.getItem(nextKey)); }
  catch {
    state.storageMode = 'session';
    state.storageKey = '';
    state.portfolio = [];
  }
  state.portfolioLoaded = true;
  updatePortfolioCount();
  renderPortfolio();
}
function persistPortfolio() {
  if (state.storageMode === 'device' && state.storageKey) {
    try {
      window.localStorage.setItem(state.storageKey, JSON.stringify({ version: 1, entries: state.portfolio }));
    } catch {
      state.storageMode = 'session';
      state.storageKey = '';
      notify('Browser storage is full or blocked. This save will last for this visit only.', 'error');
    }
  }
  updatePortfolioCount();
  renderPortfolio();
}
function updatePortfolioCount() {
  const count = state.portfolio.length;
  setText('wc-portfolio-count', `${count} saved piece${count === 1 ? '' : 's'}${state.storageMode === 'session' ? ' this visit' : ''}`);
}
function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'date unavailable';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}
function makePortfolioStat(value, label) {
  const stat = make('div', 'wc-portfolio-stat');
  stat.appendChild(make('strong', '', value));
  stat.appendChild(make('span', '', label));
  return stat;
}
function renderPortfolio() {
  const list = byId('portfolioList');
  if (!list) return;
  const summary = portfolioSummary(state.portfolio);
  const stats = byId('portfolioStats');
  if (stats) {
    clear(stats);
    stats.appendChild(makePortfolioStat(summary.entries, 'pieces'));
    stats.appendChild(makePortfolioStat(summary.words, 'words'));
    stats.appendChild(makePortfolioStat(summary.pictures, 'picture stories'));
  }
  setText('portfolioSaveStatus', state.storageMode === 'device'
    ? `Saved on this device for the current CMC student · ${summary.entries} piece${summary.entries === 1 ? '' : 's'}`
    : 'Session only — sign in with a CMC student ID and allow browser storage to keep pieces after this visit.');
  const exportButton = byId('portfolioExport');
  if (exportButton) exportButton.disabled = summary.entries === 0;
  clear(list);
  if (!state.portfolio.length) {
    const empty = make('div', 'wc-portfolio-empty');
    empty.appendChild(make('strong', '', 'Your portfolio is ready for its first draft'));
    empty.appendChild(document.createTextNode('Save from the coach, Grammar Detective, Picture-to-Story, or the weekly form above. Nothing is saved automatically.'));
    list.appendChild(empty);
    return;
  }
  state.portfolio.forEach((entry) => {
    const article = make('article', 'wc-portfolio-entry');
    const head = make('div', 'wc-portfolio-entry-head');
    const copy = make('div');
    copy.appendChild(make('h4', '', entry.title));
    const meta = entry.category === 'weekly'
      ? `${countWords(entry.text)} words · ${entry.studentName || 'Student'} · School ID ${entry.schoolId || 'not provided'} · ${entry.writingDate || 'date unavailable'} · saved locally`
      : `${countWords(entry.text)} words · updated ${formatDate(entry.updatedAt)}`;
    copy.appendChild(make('p', 'wc-portfolio-entry-meta', meta));
    head.appendChild(copy);
    head.appendChild(make('span', 'wc-portfolio-category', CATEGORY_LABEL[entry.category] || entry.category));
    article.appendChild(head);
    article.appendChild(make('p', 'wc-portfolio-excerpt', entry.text.length > 220 ? `${entry.text.slice(0, 220)}…` : entry.text));
    const full = make('div', 'wc-portfolio-full', entry.text);
    full.hidden = true;
    article.appendChild(full);
    const actions = make('div', 'wc-portfolio-actions');
    const read = make('button', 'wc-button wc-button-quiet', 'Read full piece');
    read.type = 'button';
    read.addEventListener('click', () => {
      full.hidden = !full.hidden;
      read.textContent = full.hidden ? 'Read full piece' : 'Hide full piece';
    });
    const edit = make('button', 'wc-button wc-button-quiet', entry.category === 'weekly' ? 'Edit weekly entry' : 'Open in editor');
    edit.type = 'button';
    edit.addEventListener('click', () => openPortfolioEntry(entry));
    actions.append(read, edit);
    if (entry.category !== 'weekly') {
      const coach = make('button', 'wc-button wc-button-quiet', 'Use in coach');
      coach.type = 'button';
      coach.addEventListener('click', () => openEntryInCoach(entry));
      actions.append(coach);
    }
    const remove = make('button', 'wc-button wc-button-quiet wc-danger', 'Delete');
    remove.type = 'button';
    remove.addEventListener('click', () => deletePortfolioEntry(entry.id));
    actions.append(remove);
    article.appendChild(actions);
    list.appendChild(article);
  });
}
function makeId() {
  state.idCounter += 1;
  if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
  return `wc-${Date.now().toString(36)}-${state.idCounter}`;
}
function saveDraft(tool) {
  const draft = draftFor(tool);
  // Read the controls once more so autofill or programmatic edits cannot be lost.
  const titleField = byId(tool === 'coach' ? 'coachTitle' : tool === 'grammar' ? 'grammarTitle' : 'pictureTitle');
  const textField = byId(tool === 'coach' ? 'coachText' : tool === 'grammar' ? 'grammarText' : 'pictureText');
  const notesField = tool === 'picture' ? byId('pictureNotes') : null;
  if (titleField) draft.title = titleField.value;
  if (textField) draft.text = textField.value;
  if (notesField) draft.notes = notesField.value;
  const text = draft.text.trim();
  if (!text) {
    notify('Write a few sentences before saving to your portfolio.', 'error');
    return;
  }
  if (text.length > WRITECRAFT_MAX_TEXT) {
    notify('This draft is too long for the portfolio. Shorten it and try again.', 'error');
    return;
  }
  const existing = draft.entryId ? state.portfolio.find((entry) => entry.id === draft.entryId) : null;
  if (!existing && state.portfolio.length >= WRITECRAFT_MAX_ENTRIES) {
    notify(`Your portfolio is full (${WRITECRAFT_MAX_ENTRIES} pieces). Delete one before saving another.`, 'error');
    return;
  }
  const now = new Date().toISOString();
  const entry = normalisePortfolioEntry({
    id: existing ? existing.id : makeId(),
    title: draft.title || 'Untitled writing',
    text,
    category: tool,
    picture: tool === 'picture' ? draft.picture : '',
    notes: tool === 'picture' ? draft.notes : '',
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now,
  });
  if (!entry) return;
  if (existing) state.portfolio = state.portfolio.map((item) => item.id === existing.id ? entry : item);
  else state.portfolio.unshift(entry);
  state.portfolio = state.portfolio.slice(0, WRITECRAFT_MAX_ENTRIES);
  draft.entryId = entry.id;
  updateDraftState(tool);
  persistPortfolio();
  notify(existing ? 'Your portfolio changes are saved.' : 'Saved to your writing portfolio.', 'success');
}
function openPortfolioEntry(entry) {
  state.grammarIssues = [];
  if (entry.category === 'weekly') {
    openWeeklyEntry(entry);
    return;
  }
  const draft = draftFor(entry.category);
  draft.title = entry.title;
  draft.text = entry.text;
  draft.entryId = entry.id;
  if (entry.category === 'picture') {
    draft.notes = entry.notes;
    draft.picture = entry.picture || '';
    if (SCENES[draft.picture]) selectScene(draft.picture, false);
    else {
      if (state.uploadUrl) URL.revokeObjectURL(state.uploadUrl);
      state.upload = null;
      state.uploadUrl = '';
      state.pictureScene = '';
      renderPicturePreview();
    }
  }
  syncFields();
  updateAllStats();
  renderPictureGuide();
  openTool(entry.category);
}
function openEntryInCoach(entry) {
  if (entry.category === 'weekly') {
    openWeeklyEntry(entry);
    return;
  }
  const draft = draftFor('coach');
  draft.title = entry.title;
  draft.text = entry.text;
  // “Use in coach” is a new draft, not an accidental overwrite of the original.
  draft.entryId = '';
  syncFields();
  liveStats('coach');
  openTool('coach');
}
function deletePortfolioEntry(id) {
  const entry = state.portfolio.find((item) => item.id === id);
  if (!entry || !window.confirm(`Delete “${entry.title}” from your portfolio?`)) return;
  state.portfolio = state.portfolio.filter((item) => item.id !== id);
  Object.values(state.drafts).forEach((draft) => { if (draft.entryId === id) draft.entryId = ''; });
  if (state.weekly.entryId === id) state.weekly.entryId = '';
  persistPortfolio();
  notify('Piece deleted from this portfolio.', 'success');
}
function exportPortfolio() {
  if (!state.portfolio.length) return;
  const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), entries: state.portfolio }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'writecraft-portfolio.json';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  notify('Portfolio downloaded as JSON.', 'success');
}

function localDateValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function syncWeeklyFields() {
  const fields = {
    weeklyName: state.weekly.name,
    weeklySchoolId: state.weekly.schoolId,
    weeklyDate: state.weekly.date,
    weeklyText: state.weekly.writing,
  };
  Object.entries(fields).forEach(([id, value]) => {
    const field = byId(id);
    if (field && field.value !== value) field.value = value;
  });
  const words = countWords(state.weekly.writing);
  setText('weeklyStats', `${words} word${words === 1 ? '' : 's'}`);
}

function setWeeklyStatus(message, type = '') {
  const status = byId('weeklyStatus');
  if (!status) return;
  status.textContent = message;
  status.classList.toggle('is-error', type === 'error');
  status.classList.toggle('is-success', type === 'success');
}

function weeklyValuesFromFields() {
  return {
    name: byId('weeklyName') ? byId('weeklyName').value : state.weekly.name,
    schoolId: byId('weeklySchoolId') ? byId('weeklySchoolId').value : state.weekly.schoolId,
    date: byId('weeklyDate') ? byId('weeklyDate').value : state.weekly.date,
    writing: byId('weeklyText') ? byId('weeklyText').value : state.weekly.writing,
  };
}

function markWeeklyChanged() {
  setWeeklyStatus('Unsaved weekly changes.');
}

function updateWeeklyFromFields() {
  const next = weeklyValuesFromFields();
  const changed = Object.keys(next).some((key) => state.weekly[key] !== next[key]);
  Object.assign(state.weekly, next);
  if (changed) markWeeklyChanged();
  syncWeeklyFields();
  return normaliseWeeklySubmission(next);
}

function weeklyErrorMessage(errors) {
  const messages = {
    name: 'Enter your name.',
    'name-too-long': 'Keep your name under 120 characters.',
    schoolId: 'Enter your school ID.',
    'schoolId-too-long': 'Keep your school ID under 100 characters.',
    date: 'Choose a valid date.',
    writing: 'Type your weekly writing.',
    'writing-too-long': 'Keep the weekly writing under 12,000 characters.',
  };
  return errors.map((error) => messages[error]).filter(Boolean).join(' ') || 'Complete all four fields.';
}

function saveWeeklyEntry() {
  const result = updateWeeklyFromFields();
  if (!result.ok) {
    setWeeklyStatus(weeklyErrorMessage(result.errors), 'error');
    return null;
  }
  const weekly = state.weekly;
  const existing = weekly.entryId ? state.portfolio.find((entry) => entry.id === weekly.entryId) : null;
  if (!existing && state.portfolio.length >= WRITECRAFT_MAX_ENTRIES) {
    setWeeklyStatus(`Your portfolio is full (${WRITECRAFT_MAX_ENTRIES} pieces). Delete one before saving another.`, 'error');
    return null;
  }
  const now = new Date().toISOString();
  const entry = normalisePortfolioEntry({
    id: existing ? existing.id : makeId(),
    title: `Weekly writing — ${result.value.date}`,
    text: result.value.writing,
    category: 'weekly',
    studentName: result.value.name,
    schoolId: result.value.schoolId,
    writingDate: result.value.date,
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now,
  });
  if (!entry) {
    setWeeklyStatus('This weekly entry could not be saved. Check the fields and try again.', 'error');
    return null;
  }
  if (existing) state.portfolio = state.portfolio.map((item) => item.id === existing.id ? entry : item);
  else state.portfolio.unshift(entry);
  state.portfolio = state.portfolio.slice(0, WRITECRAFT_MAX_ENTRIES);
  weekly.entryId = entry.id;
  persistPortfolio();
  return { entry, input: result.value };
}

function downloadWeeklyText() {
  const result = updateWeeklyFromFields();
  if (!result.ok) {
    setWeeklyStatus(weeklyErrorMessage(result.errors), 'error');
    return;
  }
  const text = weeklySubmissionText(result.value);
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = weeklySubmissionFileName(result.value, state.weekly.entryId || 'draft');
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  setWeeklyStatus('Plain-text file downloaded. Give it to your teacher; no Drive upload was attempted.', 'success');
}

function openWeeklyEntry(entry) {
  state.weekly.name = entry.studentName || '';
  state.weekly.schoolId = entry.schoolId || '';
  state.weekly.date = entry.writingDate || '';
  state.weekly.writing = entry.text;
  state.weekly.entryId = entry.id;
  syncWeeklyFields();
  setWeeklyStatus('Editing this weekly portfolio entry. Save locally, download the plain text, or submit it to Drive.');
  openTool('portfolio');
}

function weeklyGateSession() {
  const gate = window.CMC_GATE;
  if (!gate || typeof gate.session !== 'function') return null;
  try { return gate.session(); } catch { return null; }
}

function usableWeeklySession(session) {
  return Boolean(session && session.signedIn && session.token && session.uid && !session.isExpired);
}

function inviteTokenFromUrl() {
  try {
    return String(new URLSearchParams(window.location.search).get('writecraftInvite') || '').trim();
  } catch {
    return '';
  }
}

function storedInviteToken() {
  try { return String(window.sessionStorage.getItem(WRITECRAFT_INVITE_STORAGE_KEY) || '').trim(); }
  catch { return ''; }
}

function rememberInviteToken(token) {
  if (!token) return;
  try { window.sessionStorage.setItem(WRITECRAFT_INVITE_STORAGE_KEY, token); } catch { /* session-only fallback */ }
}

function updateWeeklyInviteUi() {
  const submit = byId('weeklySubmit');
  if (submit) submit.hidden = !state.weeklyInviteAllowed;
  const panel = byId('weeklyInvitePanel');
  if (panel) panel.hidden = !state.weeklyCanCreateInvite;
  const access = byId('weeklyDriveAccess');
  if (access) {
    access.hidden = state.weeklyInviteAllowed;
    if (!state.weeklyInviteAllowed) {
      access.textContent = state.weeklyInviteToken
        ? 'This invite link is not valid for your CMC email. Ask your teacher for a new link.'
        : 'Drive upload is available only through a valid teacher/admin invite link.';
    }
  }
}

async function refreshWeeklyInviteAccessRequest() {
  const requestedToken = state.weeklyInviteToken;
  const token = await weeklyIdToken();
  if (!token) {
    if (requestedToken === state.weeklyInviteToken) {
      state.weeklyInviteAllowed = false;
      state.weeklyCanCreateInvite = false;
      updateWeeklyInviteUi();
    }
    return;
  }
  try {
    const response = await window.fetch(WRITECRAFT_INVITE_ACCESS_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestedToken ? { inviteToken: requestedToken } : {}),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload || payload.ok !== true) throw new Error('invite-access-failed');
    if (requestedToken !== state.weeklyInviteToken) return;
    state.weeklyCanCreateInvite = payload.canCreateInvite === true;
    state.weeklyInviteAllowed = Boolean(requestedToken && payload.canUpload === true);
  } catch {
    if (requestedToken === state.weeklyInviteToken) {
      // Fail closed: a network or validation failure never reveals upload.
      state.weeklyInviteAllowed = false;
      state.weeklyCanCreateInvite = false;
    }
  } finally {
    if (requestedToken === state.weeklyInviteToken) updateWeeklyInviteUi();
  }
}

let weeklyInviteRefreshPromise = null;
let weeklyInviteRefreshQueued = false;

function refreshWeeklyInviteAccess() {
  if (weeklyInviteRefreshPromise) {
    weeklyInviteRefreshQueued = true;
    return weeklyInviteRefreshPromise;
  }
  weeklyInviteRefreshPromise = (async () => {
    try {
      await refreshWeeklyInviteAccessRequest();
    } catch {
      state.weeklyInviteAllowed = false;
      state.weeklyCanCreateInvite = false;
      updateWeeklyInviteUi();
    }
  })().finally(() => {
    weeklyInviteRefreshPromise = null;
    if (weeklyInviteRefreshQueued) {
      weeklyInviteRefreshQueued = false;
      void refreshWeeklyInviteAccess();
    }
  });
  return weeklyInviteRefreshPromise;
}

function initialiseWeeklyInvite() {
  const fromUrl = inviteTokenFromUrl();
  state.weeklyInviteToken = fromUrl || storedInviteToken() || '';
  if (fromUrl) rememberInviteToken(fromUrl);
  updateWeeklyInviteUi();
  const refresh = refreshWeeklyInviteAccess();
  if (fromUrl) {
    // Remove the bearer-like token from the address bar only after validation.
    void refresh.finally(() => {
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('writecraftInvite');
        window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
      } catch { /* the token remains in session storage */ }
    });
  } else {
    void refresh;
  }
}

function refreshWeeklySession() {
  return new Promise((resolve) => {
    const gate = window.CMC_GATE;
    if (!gate || typeof gate.refreshSession !== 'function') {
      resolve(null);
      return;
    }
    try {
      gate.refreshSession((ok) => {
        const session = weeklyGateSession();
        resolve(ok && usableWeeklySession(session) ? session : null);
      });
    } catch {
      resolve(null);
    }
  });
}

async function weeklyIdToken() {
  let session = weeklyGateSession();
  if (usableWeeklySession(session)) return session.token;
  // Refreshing also picks up a newly minted legacy verification claim.
  if (session && session.token && (session.isExpired || !session.signedIn)) {
    session = await refreshWeeklySession();
    if (session) return session.token;
  }
  return '';
}

function setWeeklySubmissionBusy(busy) {
  state.weeklySubmitting = busy;
  const button = byId('weeklySubmit');
  if (button) {
    button.disabled = busy;
    button.textContent = busy ? 'Submitting to Drive…' : 'Submit to Drive';
  }
  const form = byId('weeklyForm');
  if (form) form.setAttribute('aria-busy', String(busy));
  if (!busy) updateWeeklyInviteUi();
}

async function postWeeklySubmission(token, input, submissionId) {
  const response = await window.fetch(WRITECRAFT_SUBMISSION_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ...input, submissionId, inviteToken: state.weeklyInviteToken }),
  });
  let payload = null;
  try { payload = await response.json(); } catch { payload = null; }
  if (!response.ok || !payload || payload.ok !== true || !payload.file || !payload.file.id) {
    const error = new Error('Drive submission failed');
    error.status = response.status;
    throw error;
  }
  return payload.file;
}

function showWeeklyDriveSuccess(file) {
  setWeeklyStatus('Submitted to Drive — your writing is in Google Drive. Your local portfolio copy is still saved.', 'success');
  const status = byId('weeklyStatus');
  if (!status || !file.webViewLink) return;
  let destination;
  try { destination = new URL(file.webViewLink); } catch { return; }
  if (destination.protocol !== 'https:') return;
  const link = make('a', '', 'Open submitted file');
  link.href = destination.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  status.appendChild(document.createTextNode(' '));
  status.appendChild(link);
}

async function submitWeeklyEntry() {
  if (state.weeklySubmitting) return;
  if (!state.weeklyInviteAllowed || !state.weeklyInviteToken) {
    updateWeeklyInviteUi();
    setWeeklyStatus('Drive upload requires a valid teacher/admin invite link. You can still save locally or download plain text.', 'error');
    return;
  }
  // Save first so an expired session or a Drive outage never discards the
  // student's work. The explicit download button remains a separate fallback.
  const saved = saveWeeklyEntry();
  if (!saved) return;
  const { entry, input } = saved;
  setWeeklySubmissionBusy(true);
  setWeeklyStatus('Saved locally. Checking your CMC sign-in…');
  try {
    let token = await weeklyIdToken();
    if (!token) {
      setWeeklyStatus('Saved to your portfolio. Sign in with the CMC email used for your invite to submit to Drive; you can still download the plain text.', 'error');
      return;
    }
    setWeeklyStatus('Submitting your weekly writing to Google Drive…');
    let file;
    try {
      file = await postWeeklySubmission(token, input, entry.id);
    } catch (error) {
      // A 401 is known to have been rejected before Drive upload. Refresh once
      // and retry only that case; never blindly repeat a possibly accepted POST.
      if (error.status !== 401) throw error;
      const refreshed = await refreshWeeklySession();
      if (!refreshed) throw error;
      file = await postWeeklySubmission(refreshed.token, input, entry.id);
    }
    showWeeklyDriveSuccess(file);
  } catch (error) {
    if (error && error.status === 403) {
      state.weeklyInviteAllowed = false;
      updateWeeklyInviteUi();
      setWeeklyStatus('This invite link is not valid for your CMC email. Save locally or download plain text instead.', 'error');
    } else {
      setWeeklyStatus('Saved to your portfolio, but Drive submission failed. Download the plain text and give it to your teacher.', 'error');
    }
  } finally {
    setWeeklySubmissionBusy(false);
  }
}

async function createWeeklyInvite() {
  if (state.weeklyInviteBusy || !state.weeklyCanCreateInvite) return;
  const emailField = byId('weeklyInviteStudentEmail');
  // Whole-class paste: one email per line (commas/semicolons also accepted),
  // trimmed, lowercased, de-duplicated. Each student still gets their own
  // unique email-bound invite link — bulk creation only saves the teacher
  // from repeating the single-student flow per child.
  const rawEmails = String((emailField && emailField.value) || '')
    .split(/[\n,;]+/)
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  const validEmails = [...new Set(rawEmails.filter((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))];
  const skippedCount = rawEmails.length - validEmails.length;
  if (validEmails.length === 0) {
    setWeeklyStatus('Enter at least one student CMC email (one per line for a whole class) before creating invite links.', 'error');
    return;
  }
  state.weeklyInviteBusy = true;
  const button = byId('weeklyInviteCreate');
  if (button) button.disabled = true;
  const list = byId('weeklyInviteLinks');
  if (list) {
    list.innerHTML = '';
    list.hidden = true;
  }
  const copyAll = byId('weeklyInviteCopyAll');
  if (copyAll) copyAll.hidden = true;
  state.weeklyCreatedInvites = [];
  const created = [];
  const failed = [];
  try {
    const token = await weeklyIdToken();
    if (!token) {
      setWeeklyStatus('Sign in with the qualified teacher/admin CMC account to create invite links.', 'error');
      return;
    }
    for (let i = 0; i < validEmails.length; i += 1) {
      const studentEmail = validEmails[i];
      setWeeklyStatus(`Creating invite links… (${i + 1}/${validEmails.length})`);
      try {
        const response = await window.fetch(WRITECRAFT_INVITE_CREATE_URL, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ studentEmail }),
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok || !payload || payload.ok !== true || typeof payload.inviteToken !== 'string') {
          throw new Error('invite-create-failed');
        }
        const url = new URL(window.location.href);
        url.search = '';
        url.hash = '';
        url.searchParams.set('writecraftInvite', payload.inviteToken);
        created.push({ email: studentEmail, link: url.href });
      } catch {
        failed.push(studentEmail);
      }
    }
    if (list && created.length > 0) {
      created.forEach(({ email, link }) => {
        const row = document.createElement('div');
        row.className = 'wc-weekly-invite-row';
        const label = document.createElement('span');
        label.textContent = email;
        const field = document.createElement('input');
        field.type = 'text';
        field.readOnly = true;
        field.value = link;
        field.setAttribute('aria-label', `Invite link for ${email}`);
        const copy = document.createElement('button');
        copy.type = 'button';
        copy.className = 'wc-button wc-button-quiet';
        copy.textContent = 'Copy';
        copy.addEventListener('click', async () => {
          try {
            await window.navigator.clipboard.writeText(link);
            setWeeklyStatus(`Invite link for ${email} copied. Share it only with that student.`, 'success');
          } catch {
            field.focus();
            field.select();
            setWeeklyStatus('Select and copy the invite link manually.', 'error');
          }
        });
        row.append(label, field, copy);
        list.appendChild(row);
      });
      list.hidden = false;
    }
    if (copyAll) copyAll.hidden = created.length === 0;
    state.weeklyCreatedInvites = created;
    const notes = [];
    if (failed.length) notes.push(`Failed: ${failed.join(', ')}`);
    if (skippedCount > 0) notes.push(`Skipped ${skippedCount} invalid/duplicate line(s)`);
    setWeeklyStatus(
      created.length
        ? `${created.length} invite link${created.length === 1 ? '' : 's'} created.${notes.length ? ` ${notes.join('. ')}.` : ''} Share each link only with its student.`
        : 'No invite links could be created. Check your teacher/admin sign-in and try again.',
      created.length ? 'success' : 'error',
    );
  } catch {
    setWeeklyStatus('The invite links could not be created. Check your teacher/admin sign-in and try again.', 'error');
  } finally {
    state.weeklyInviteBusy = false;
    if (button) button.disabled = false;
  }
}

async function copyWeeklyInviteLink() {
  const created = state.weeklyCreatedInvites || [];
  if (!created.length) return;
  const text = created.map(({ email, link }) => `${email}\t${link}`).join('\n');
  try {
    if (window.navigator.clipboard && typeof window.navigator.clipboard.writeText === 'function') {
      await window.navigator.clipboard.writeText(text);
    } else {
      const list = byId('weeklyInviteLinks');
      const first = list && list.querySelector('input');
      if (first) {
        first.focus();
        first.select();
      }
      document.execCommand('copy');
    }
    setWeeklyStatus('All invite links copied (email + link per line). Share each link only with its student.', 'success');
  } catch {
    setWeeklyStatus('Select and copy the invite links manually from the list above.', 'error');
  }
}

async function createWeeklyClassLink() {
  if (state.weeklyInviteBusy || !state.weeklyCanCreateInvite) return;
  state.weeklyInviteBusy = true;
  const button = byId('weeklyInviteClassCreate');
  if (button) button.disabled = true;
  setWeeklyStatus('Creating your class link…');
  try {
    const token = await weeklyIdToken();
    if (!token) {
      setWeeklyStatus('Sign in with the qualified teacher/admin CMC account to create your class link.', 'error');
      return;
    }
    const response = await window.fetch(WRITECRAFT_INVITE_CREATE_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      // One link tied to this teacher's account: the server stores the
      // creating teacher as the link owner, and only holders of this link
      // (signed in to CMC) may save writing into that teacher's folder.
      body: JSON.stringify({ mode: 'class' }),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload || payload.ok !== true || typeof payload.inviteToken !== 'string') {
      throw new Error('class-link-create-failed');
    }
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('writecraftInvite', payload.inviteToken);
    const field = byId('weeklyInviteClassLink');
    if (field) field.value = url.href;
    const wrap = byId('weeklyInviteClassLinkWrap');
    if (wrap) wrap.hidden = false;
    const copy = byId('weeklyInviteClassCopy');
    if (copy) copy.hidden = false;
    setWeeklyStatus('Your class link is ready. Share it with your class — students must be signed in to CMC, and only this link lets them save to your Drive folder.', 'success');
  } catch {
    setWeeklyStatus('Your class link could not be created. Check your teacher/admin sign-in and try again.', 'error');
  } finally {
    state.weeklyInviteBusy = false;
    if (button) button.disabled = false;
  }
}

async function copyWeeklyClassLink() {
  const field = byId('weeklyInviteClassLink');
  if (!field || !field.value) return;
  try {
    if (window.navigator.clipboard && typeof window.navigator.clipboard.writeText === 'function') {
      await window.navigator.clipboard.writeText(field.value);
    } else {
      field.focus();
      field.select();
      document.execCommand('copy');
    }
    setWeeklyStatus('Class link copied. Share it only with your class.', 'success');
  } catch {
    field.focus();
    field.select();
    setWeeklyStatus('Select and copy the class link manually.', 'error');
  }
}

function bindWeeklyForm() {
  const form = byId('weeklyForm');
  if (!form) return;
  ['weeklyName', 'weeklySchoolId', 'weeklyDate', 'weeklyText'].forEach((id) => {
    const field = byId(id);
    if (!field) return;
    field.addEventListener('input', updateWeeklyFromFields);
    field.addEventListener('change', updateWeeklyFromFields);
  });
  // Enter and the explicit button share one guarded submission path. The
  // button is type=submit for accessibility; preventDefault avoids a duplicate
  // request when its click handler runs first.
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitWeeklyEntry();
  });
  const submit = byId('weeklySubmit');
  if (submit) submit.addEventListener('click', (event) => {
    event.preventDefault();
    submitWeeklyEntry();
  });
  byId('weeklySave').addEventListener('click', () => {
    if (saveWeeklyEntry()) setWeeklyStatus('Saved to your portfolio only. Nothing was uploaded.', 'success');
  });
  byId('weeklyDownload').addEventListener('click', downloadWeeklyText);
  const createInvite = byId('weeklyInviteCreate');
  if (createInvite) createInvite.addEventListener('click', createWeeklyInvite);
  const copyInvite = byId('weeklyInviteCopyAll');
  if (copyInvite) copyInvite.addEventListener('click', copyWeeklyInviteLink);
  const createClassLink = byId('weeklyInviteClassCreate');
  if (createClassLink) createClassLink.addEventListener('click', createWeeklyClassLink);
  const copyClassLink = byId('weeklyInviteClassCopy');
  if (copyClassLink) copyClassLink.addEventListener('click', copyWeeklyClassLink);
}

function carryDraft(source, target) {
  const from = draftFor(source);
  const to = draftFor(target);
  to.title = from.title;
  to.text = from.text;
  to.entryId = '';
  if (target === 'grammar') {
    to.notes = '';
    to.picture = '';
    state.grammarIssues = [];
  }
  if (target === 'coach' && source === 'picture') {
    to.entryId = '';
  }
  syncFields();
  updateAllStats();
  openTool(target);
}

function openTool(tool) {
  if (!['coach', 'grammar', 'picture', 'portfolio'].includes(tool)) return;
  showToolView(tool);
  if (tool === 'coach') {
    liveStats('coach');
    ensureAi();
  } else if (tool === 'grammar') {
    liveStats('grammar');
    if (!state.grammarIssues.length && draftFor('grammar').text) runGrammarCheck();
  } else if (tool === 'picture') {
    renderPicturePreview();
    renderPictureGuide();
    liveStats('picture');
    ensureAi();
  } else {
    loadPortfolio();
  }
}

function aiErrorMessage(result) {
  switch (result.reason) {
    case 'not-configured': return 'AI is not configured yet. Your private coach and grammar checks still work.';
    case 'no-essay': return 'Write at least 40 characters so the AI coach has enough to read.';
    case 'no-image': return 'Choose an image first, then ask for a description.';
    case 'invalid-image': return 'Choose a JPG, PNG, or WebP image.';
    case 'too-large': return 'That image is over 5 MB. Choose a smaller image.';
    case 'pro-only': return 'AI is a Pro feature. For now it is limited to the site owner while paid plans are being set up — your draft is unchanged.';
    case 'quota': return 'The shared AI limit for today is used up. The on-device tools are still available.';
    case 'unavailable': return 'The AI service is not available right now. Your draft is unchanged; use the private coach instead.';
    default: return 'The AI could not read this just now. Your draft is unchanged; try the private coach instead.';
  }
}
function showAiResult(target, text, isError = false) {
  const box = byId(target);
  if (!box) return;
  box.hidden = false;
  box.classList.toggle('is-error', isError);
  box.textContent = text;
}
function updateAiUi() {
  const configured = Boolean(state.ai && state.aiReady);
  const remaining = state.ai ? state.ai.remainingUses() : 10;
  state.aiRemaining = remaining;
  const badge = byId('coachAiBadge');
  const pictureBadge = byId('pictureAiBadge');
  if (badge) badge.textContent = state.aiFailed ? 'Unavailable' : !state.ai ? 'Checking…' : configured ? `${remaining} AI use${remaining === 1 ? '' : 's'} left` : 'AI off';
  if (pictureBadge) pictureBadge.textContent = badge ? badge.textContent : '';
  setText('coachAiStatus', state.aiFailed
    ? 'AI configuration could not be checked. The private coach still works.'
    : !state.ai
      ? 'Looking for the site’s existing AI configuration…'
      : configured
        ? 'AI can make mistakes. Nothing is sent until you tap the button.'
        : 'AI second opinion is not configured. The private coach above still works.');
  setText('pictureAiStatus', state.aiFailed
    ? 'AI image description could not be checked. You can describe your image yourself.'
    : !state.ai
      ? 'Looking for the site’s existing AI configuration…'
      : configured
        ? state.upload ? 'AI can describe the uploaded image after you tap. You can also describe it yourself.' : 'Choose an uploaded image first. Original scenes need no AI.'
        : 'AI image description is not configured. Describe your image in the notes box and keep writing.');
  const coachButton = byId('coachAiButton');
  const pictureButton = byId('pictureAiButton');
  if (coachButton) {
    coachButton.hidden = !configured;
    coachButton.disabled = state.aiBusy || remaining === 0;
    coachButton.textContent = state.aiBusy ? 'Reading your writing…' : remaining === 0 ? 'AI uses used for today' : 'Ask the AI coach';
  }
  if (pictureButton) {
    pictureButton.hidden = !configured;
    pictureButton.disabled = state.aiBusy || remaining === 0 || !state.upload;
    pictureButton.textContent = state.aiBusy ? 'Looking at your image…' : remaining === 0 ? 'AI uses used for today' : 'Describe my uploaded image';
  }
}
async function ensureAi() {
  if (state.aiPromise) return state.aiPromise;
  state.aiPromise = import('./cmc-ai-logic.js').then(async (ai) => {
    state.ai = ai;
    state.aiFailed = false;
    state.aiReady = Boolean(await ai.resolveAppCheckKey());
    updateAiUi();
  }).catch(() => {
    state.ai = null;
    state.aiReady = false;
    state.aiFailed = true;
    updateAiUi();
  });
  return state.aiPromise;
}
async function askCoach() {
  if (!state.ai || !state.aiReady || state.aiBusy) return;
  const text = draftFor('coach').text.trim();
  if (text.length < 40) {
    showAiResult('coachAiResult', aiErrorMessage({ reason: 'no-essay' }), true);
    return;
  }
  state.aiBusy = true;
  updateAiUi();
  const analysis = analyseWriting(text);
  const observations = [
    `${analysis.stats.words} words`,
    `${analysis.stats.sentences} sentences`,
    ...analysis.suggestions,
  ];
  try {
    const result = await state.ai.askAboutWriting({ essay: text, observations });
    if (draftFor('coach').text.trim() !== text) {
      showAiResult('coachAiResult', 'The draft changed while AI was reading. Ask again to get feedback on the current version.', true);
      return;
    }
    if (result.ok) showAiResult('coachAiResult', `AI second opinion (not a score):\n${result.text}`);
    else showAiResult('coachAiResult', aiErrorMessage(result), true);
  } catch {
    showAiResult('coachAiResult', aiErrorMessage({ reason: 'failed' }), true);
  } finally {
    state.aiBusy = false;
    updateAiUi();
  }
}
async function describePicture() {
  if (!state.ai || !state.aiReady || state.aiBusy || !state.upload) return;
  const requestedUpload = state.upload;
  state.aiBusy = true;
  updateAiUi();
  try {
    const result = await state.ai.describePicture({ blob: requestedUpload.blob });
    if (state.upload !== requestedUpload) {
      showAiResult('pictureAiResult', 'The selected image changed while AI was reading. Choose the image again if you want a new description.', true);
      return;
    }
    if (result.ok) {
      state.drafts.picture.notes = result.text;
      state.pictureNotesTouched = true;
      const notes = byId('pictureNotes');
      if (notes) notes.value = result.text;
      renderPictureGuide();
      showAiResult('pictureAiResult', `AI image description (check it against the picture):\n${result.text}`);
    } else {
      showAiResult('pictureAiResult', aiErrorMessage(result), true);
    }
  } catch {
    showAiResult('pictureAiResult', aiErrorMessage({ reason: 'failed' }), true);
  } finally {
    state.aiBusy = false;
    updateAiUi();
  }
}

const WRITING_FIELD_SELECTOR = [
  '#coachText', '#grammarText', '#pictureNotes', '#pictureText', '#weeklyText',
  '#templateSections textarea',
].join(', ');

function blockWritingPaste(event) {
  const field = event.target;
  if (!field || typeof field.matches !== 'function' || !field.matches(WRITING_FIELD_SELECTOR)) return;
  event.preventDefault();
  if (field.id === 'weeklyText') {
    setWeeklyStatus('Paste is blocked here. Type your weekly writing yourself.', 'error');
  } else {
    notify('Paste is blocked here. Type your writing yourself.', 'error');
  }
}

function protectWritingFields() {
  if (state.writingPasteProtected) return;
  state.writingPasteProtected = true;
  // Delegation also covers Creative Studio textareas rendered after init.
  document.addEventListener('paste', blockWritingPaste, true);
  document.addEventListener('beforeinput', (event) => {
    if (event.inputType === 'insertFromPaste' || event.inputType === 'insertFromDrop') {
      blockWritingPaste(event);
    }
  }, true);
  document.addEventListener('drop', blockWritingPaste, true);
}

function bindField(tool, titleId, textId, notesId) {
  const title = byId(titleId);
  const text = byId(textId);
  if (title) title.addEventListener('input', () => { draftFor(tool).title = title.value; updateDraftState(tool); });
  if (text) text.addEventListener('input', () => {
    draftFor(tool).text = text.value;
    updateDraftState(tool);
    liveStats(tool);
    if (tool === 'grammar') {
      state.grammarIssues = [];
      renderGrammarIssues();
      setText('grammarSummary', 'Text changed — choose “Find grammar issues” to inspect it again.');
    }
    if (tool === 'coach') {
      state.coachAnalysis = null;
      const result = byId('coachAiResult');
      if (result) result.hidden = true;
    }
  });
  if (notesId) {
    const notes = byId(notesId);
    if (notes) notes.addEventListener('input', () => {
      draftFor('picture').notes = notes.value;
      state.pictureNotesTouched = true;
      renderPictureGuide();
    });
  }
}

function init() {
  if (!byId('view-coach') || !byId('view-grammar') || !byId('view-picture') || !byId('view-portfolio')) return;
  protectWritingFields();
  document.querySelectorAll('[data-wc-open]').forEach((button) => {
    button.addEventListener('click', () => {
      const target = button.dataset.wcOpen;
      const source = button.dataset.wcCarry;
      if (source) carryDraft(source, target);
      else openTool(target);
    });
  });
  document.querySelectorAll('[data-wc-home]').forEach((button) => button.addEventListener('click', goHome));
  document.querySelectorAll('[data-wc-scene]').forEach((button) => button.addEventListener('click', () => selectScene(button.dataset.wcScene)));
  bindField('coach', 'coachTitle', 'coachText');
  bindField('grammar', 'grammarTitle', 'grammarText');
  bindField('picture', 'pictureTitle', 'pictureText', 'pictureNotes');
  byId('coachAnalyse').addEventListener('click', () => {
    const analysis = analyseWriting(draftFor('coach').text);
    state.coachAnalysis = analysis;
    renderCoachFeedback(analysis);
  });
  byId('coachSave').addEventListener('click', () => saveDraft('coach'));
  byId('grammarCheck').addEventListener('click', runGrammarCheck);
  byId('grammarApplyAll').addEventListener('click', applyAllGrammarFixes);
  byId('grammarSave').addEventListener('click', () => saveDraft('grammar'));
  byId('pictureSave').addEventListener('click', () => saveDraft('picture'));
  byId('pictureFile').addEventListener('change', handlePictureFile);
  byId('coachAiButton').addEventListener('click', askCoach);
  byId('pictureAiButton').addEventListener('click', describePicture);
  byId('portfolioExport').addEventListener('click', exportPortfolio);
  state.weekly.uid = studentUid();
  state.weekly.date = localDateValue();
  state.weekly.name = weeklyNameFromSession();
  bindWeeklyForm();
  syncWeeklyFields();
  initialiseWeeklyInvite();
  loadPortfolio();
  selectScene('market', false);
  state.drafts.picture.notes = SCENES.market.notes;
  syncFields();
  updateAllStats();
  renderPictureGuide();
  renderPicturePreview();
  updateAiUi();
  document.addEventListener('cmc-auth-changed', handlePortfolioAuthChange);
  window.addEventListener('storage', (event) => {
    if (event.key === 'cmc-student-uid' || (state.storageKey && event.key === state.storageKey)) handlePortfolioAuthChange();
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
