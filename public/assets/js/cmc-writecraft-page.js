import {
  analyseWriting,
  applyGrammarFixes,
  countWords,
  detectGrammar,
  normalisePortfolioEntry,
  parsePortfolio,
  pictureStoryGuide,
  portfolioSummary,
  splitSentences,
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
const CATEGORY_LABEL = { coach: 'Coach draft', grammar: 'Grammar draft', picture: 'Picture story' };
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
      summary.appendChild(make('p', '', 'Write or paste some text, then choose “Find grammar issues”.'));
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
    empty.appendChild(document.createTextNode('Save from the coach, Grammar Detective, or Picture-to-Story. Nothing is saved automatically.'));
    list.appendChild(empty);
    return;
  }
  state.portfolio.forEach((entry) => {
    const article = make('article', 'wc-portfolio-entry');
    const head = make('div', 'wc-portfolio-entry-head');
    const copy = make('div');
    copy.appendChild(make('h4', '', entry.title));
    copy.appendChild(make('p', 'wc-portfolio-entry-meta', `${countWords(entry.text)} words · updated ${formatDate(entry.updatedAt)}`));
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
    const edit = make('button', 'wc-button wc-button-quiet', 'Open in editor');
    edit.type = 'button';
    edit.addEventListener('click', () => openPortfolioEntry(entry));
    const coach = make('button', 'wc-button wc-button-quiet', 'Use in coach');
    coach.type = 'button';
    coach.addEventListener('click', () => openEntryInCoach(entry));
    const remove = make('button', 'wc-button wc-button-quiet wc-danger', 'Delete');
    remove.type = 'button';
    remove.addEventListener('click', () => deletePortfolioEntry(entry.id));
    actions.append(read, edit, coach, remove);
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
  loadPortfolio();
  selectScene('market', false);
  state.drafts.picture.notes = SCENES.market.notes;
  syncFields();
  updateAllStats();
  renderPictureGuide();
  renderPicturePreview();
  updateAiUi();
  document.addEventListener('cmc-auth-changed', () => loadPortfolio(true));
  window.addEventListener('storage', (event) => {
    if (event.key === 'cmc-student-uid' || (state.storageKey && event.key === state.storageKey)) loadPortfolio(true);
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
