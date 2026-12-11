(() => {
  'use strict';

  const PAGE_SIZE = 9;
  const form = document.getElementById('archive-explorer-form');
  if (!form) return;

  const search = document.getElementById('archive-search');
  const categoryFilter = document.getElementById('archive-filter-category');
  const typeFilter = document.getElementById('archive-filter-type');
  const periodFilter = document.getElementById('archive-filter-period');
  const placeFilter = document.getElementById('archive-filter-place');
  const audienceFilter = document.getElementById('archive-filter-audience');
  const interactiveFilter = document.getElementById('archive-filter-interactive');
  const results = document.getElementById('archive-results');
  const count = document.getElementById('archive-result-count');
  const pagination = document.getElementById('archive-pagination');
  const controls = [search, categoryFilter, typeFilter, periodFilter, placeFilter, audienceFilter, interactiveFilter];
  let items = [];
  let page = 1;

  const normalize = (value) => String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .trim();

  const listValues = (value) => Array.isArray(value) ? value : value ? [value] : [];
  const allSearchableText = (item) => [
    item.title, item.description, item.category, item.subcategory, item.subject,
    item.contentType, item.format, item.historicalPeriod, item.location, item.searchText,
    ...listValues(item.audience), ...listValues(item.tags), ...listValues(item.keywords),
    ...listValues(item.relatedTopics), ...listValues(item.relatedPeople), ...listValues(item.relatedPlaces),
  ].join(' ');

  function fillSelect(select, values, placeholder) {
    const unique = [...new Set(values.filter((value) => typeof value === 'string' && value.trim()))]
      .sort((a, b) => a.localeCompare(b));
    for (const value of unique) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      select.append(option);
    }
    select.setAttribute('aria-label', placeholder);
  }

  function safeLocalHref(href) {
    if (typeof href !== 'string' || !href.trim()) return null;
    try {
      const target = new URL(href, window.location.href);
      return target.origin === window.location.origin ? target.href : null;
    } catch {
      return null;
    }
  }

  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function createRelated(item) {
    const relatedIds = listValues(item.relatedContent).slice(0, 3);
    const relatedItems = relatedIds.map((id) => items.find((entry) => entry.id === id)).filter(Boolean);
    if (!relatedItems.length) return null;
    const wrap = makeElement('div', 'archive-related');
    wrap.append(document.createTextNode('Related:'));
    for (const related of relatedItems) {
      const href = safeLocalHref(related.href);
      if (!href) continue;
      const link = makeElement('a', '', related.title);
      link.href = href;
      wrap.append(link);
    }
    return wrap.childElementCount ? wrap : null;
  }

  function createCard(item) {
    const card = makeElement('article', 'archive-result-card');
    const meta = makeElement('div', 'archive-result-meta');
    meta.append(makeElement('span', '', item.category));
    meta.append(makeElement('span', '', item.contentType));
    if (item.format && item.format !== item.contentType) meta.append(makeElement('span', '', item.format));
    if (item.interactive) meta.append(makeElement('span', '', 'Interactive'));
    card.append(meta);

    const heading = makeElement('h4');
    const href = safeLocalHref(item.href);
    if (href) {
      const link = makeElement('a', '', item.title);
      link.href = href;
      heading.append(link);
    } else {
      heading.textContent = item.title;
    }
    card.append(heading);
    card.append(makeElement('p', '', item.description));

    const facts = makeElement('div', 'archive-result-facts');
    for (const value of [item.historicalPeriod, item.location, ...listValues(item.audience)]) {
      if (value && value !== 'Not applicable' && !facts.textContent.includes(value)) {
        facts.append(makeElement('span', '', value));
      }
    }
    if (facts.childElementCount) card.append(facts);
    const related = createRelated(item);
    if (related) card.append(related);
    return card;
  }

  function rank(item, terms) {
    const title = normalize(item.title);
    const location = normalize(item.location);
    const metadata = normalize([
      item.category, item.subcategory, item.subject, item.contentType, item.format,
      ...listValues(item.tags), ...listValues(item.keywords),
      ...listValues(item.relatedTopics), ...listValues(item.relatedPeople), ...listValues(item.relatedPlaces),
    ].join(' '));
    return terms.reduce((score, term) => score
      + (title.startsWith(term) ? 8 : title.includes(term) ? 5 : 0)
      + (location.includes(term) ? 4 : 0)
      + (metadata.includes(term) ? 2 : 0), 0);
  }

  function getFilteredItems() {
    const terms = normalize(search.value).split(/\s+/).filter(Boolean);
    const category = categoryFilter.value;
    const contentType = typeFilter.value;
    const period = periodFilter.value;
    const place = placeFilter.value;
    const audience = audienceFilter.value;
    const interactive = interactiveFilter.value;
    return items.filter((item) => {
      if (category && item.category !== category) return false;
      if (contentType && item.contentType !== contentType && item.format !== contentType) return false;
      if (period && item.historicalPeriod !== period) return false;
      if (place && item.location !== place) return false;
      if (audience && !listValues(item.audience).includes(audience)) return false;
      if (interactive === 'yes' && item.interactive !== true) return false;
      if (interactive === 'no' && item.interactive !== false) return false;
      const text = normalize(allSearchableText(item));
      return terms.every((term) => text.includes(term));
    }).sort((a, b) => {
      const relevance = rank(b, terms) - rank(a, terms);
      return relevance || a.title.localeCompare(b.title);
    });
  }

  function render() {
    const matches = getFilteredItems();
    const pageCount = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
    page = Math.min(page, pageCount);
    const start = (page - 1) * PAGE_SIZE;
    results.replaceChildren();
    if (!matches.length) {
      results.append(makeElement('p', 'archive-empty', 'No items match those filters. Try a broader search or clear the filters.'));
      count.textContent = 'No matching items';
      pagination.hidden = true;
      pagination.replaceChildren();
      return;
    }

    const grid = makeElement('div', 'archive-results-grid');
    for (const item of matches.slice(start, start + PAGE_SIZE)) grid.append(createCard(item));
    results.append(grid);
    count.textContent = `Showing ${start + 1}–${Math.min(start + PAGE_SIZE, matches.length)} of ${matches.length} items`;
    pagination.hidden = pageCount <= 1;
    pagination.replaceChildren();
    if (pageCount > 1) {
      const previous = makeElement('button', '', 'Previous');
      previous.type = 'button';
      previous.disabled = page <= 1;
      previous.addEventListener('click', () => { page -= 1; render(); });
      const summary = makeElement('span', '', `Page ${page} of ${pageCount}`);
      const next = makeElement('button', '', 'Next');
      next.type = 'button';
      next.disabled = page >= pageCount;
      next.addEventListener('click', () => { page += 1; render(); });
      pagination.append(previous, summary, next);
    }
  }

  function applyShortcut(category) {
    if (!category) return;
    interactiveFilter.value = category === 'interactive' ? 'yes' : '';
    categoryFilter.value = category === 'interactive' || ![...categoryFilter.options].some((option) => option.value === category) ? '' : category;
    page = 1;
    render();
    count.focus?.({ preventScroll: true });
  }

  for (const link of document.querySelectorAll('[data-archive-shortcut]')) {
    link.addEventListener('click', () => applyShortcut(link.dataset.archiveShortcut));
  }

  fetch('../data/archive-catalog.json', { headers: { Accept: 'application/json' } })
    .then((response) => {
      if (!response.ok) throw new Error(`Archive catalog request failed (${response.status})`);
      return response.json();
    })
    .then((catalog) => {
      if (!catalog || catalog.schemaVersion !== 2 || !Array.isArray(catalog.items)) throw new Error('Archive catalog has an invalid format');
      // Fail closed: only explicitly approved discovery records with a known
      // public/gated access state may appear. Gated destinations keep their own
      // account/guest-sample enforcement; this filter never grants access.
      items = catalog.items.filter((item) => item
        && item.discoveryState === 'public'
        && ['public', 'gated'].includes(item.accessLevel)
        && ['complete', 'human-review-required'].includes(item.reviewState)
        && (item.accessLevel !== 'gated' || (Array.isArray(item.accessMechanisms) && item.accessMechanisms.some((mechanism) => ['account', 'assignment', 'teacher-role'].includes(mechanism))))
        && typeof item.id === 'string'
        && typeof item.title === 'string'
        && typeof item.description === 'string'
        && typeof item.category === 'string'
        && typeof item.contentType === 'string');
      fillSelect(categoryFilter, items.map((item) => item.category), 'Filter by category');
      fillSelect(typeFilter, items.flatMap((item) => [item.contentType, item.format]), 'Filter by content type');
      fillSelect(periodFilter, items.map((item) => item.historicalPeriod), 'Filter by historical period');
      fillSelect(placeFilter, items.map((item) => item.location), 'Filter by place');
      fillSelect(audienceFilter, items.flatMap((item) => listValues(item.audience)), 'Filter by audience');
      for (const control of controls) control.addEventListener(control === search ? 'input' : 'change', () => { page = 1; render(); });
      form.addEventListener('submit', (event) => event.preventDefault());
      form.addEventListener('reset', () => window.setTimeout(() => { page = 1; render(); }, 0));
      render();
    })
    .catch((error) => {
      console.error('Knowledge Explorer could not load its catalog.', error);
      count.textContent = 'The searchable collection is temporarily unavailable.';
      results.append(makeElement('p', 'archive-empty', 'You can still browse the historical timeline and featured experiences below.'));
      pagination.hidden = true;
    });
})();
