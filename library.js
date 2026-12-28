(() => {
  const catalog = document.querySelector('#catalog');
  const form = catalog.querySelector('form');
  const { q, filter, year, sort } = form.elements;
  const viewButtons = form.querySelectorAll('[data-view]');
  const articles = window.ALICANTE_ARTICLES || [];
  const readings = window.ALICANTE_READINGS || {};
  const articleGrid = catalog.querySelector('#articleGrid');
  const sourceGrid = catalog.querySelector('#sourceGrid');
  const template = document.querySelector('#recordTemplate');
  const flags = {
    'CFT18840226-01.2.5': 'Namesake match. This dispatch concerns Alicante, Spain.',
    'LDD18810101.2.18': 'Possible date conflict. The text appears to include later mining claims. Check the issue date and column against the scan.',
  };

  // Keep editorial spellings in the index, separate from the transcriptions.
  const indexTerms = {
    'RMD18810715-01.2.99': 'Alicante post office',
    'LDH18840424.2.21': 'Alicante post office',
    'LDH18811104.2.26': 'Alicante post office',
    'LDH18820916.2.27': 'Alicante post office',
    'WRC18820929-01.2.39': 'Alicante post office',
    'CCL18840202-01.2.55': 'Jay T. tunnel',
    'CCL18850228-01.2.26': 'Robinson, Braddock, snowshoe mail',
  };
  // Provide short catalog headings where the imported title is absent or garbled.
  // The catalog also keeps the imported heading and both earlier OCR versions.
  const headings = {
    'CCL18800828.2.39': 'Mining Application No. 557',
    'CCL18800828.2.5': 'Our Mines. Late Proceedings in the Alicante Mining District',
    'LDH18801106.2.37': 'Mining notes and transfers',
    'LDD18810101.2.18': 'Mineral locations made',
    'RMD18810715-01.2.99': 'New post offices at Alicante and Cooper',
    'LDH18820818.2.18': 'Mining notices including the Tip Top mine',
    'LDH18820828.2.17': 'Mining notices including the Tip Top mine',
    'LDH18820915.2.23': 'Local reports including a dispatch from Alicante',
    'LDH18820921.2.28': 'Tip Top mining application',
    'LDH18820922.2.39': 'Tip Top mining application',
    'LDH18840313.2.10': 'Public auction of mining claims',
    'LDH18840315.2.12': 'Public auction of mining claims',
    'LDH18840426.2.19': 'Notice of forfeiture',
    'LDH18840911.2.21': 'Forfeiture notices',
    'LDH18840917.2.19': 'Forfeiture notices',
    'LDH18840919.2.22': 'Forfeiture notices',
    'LDH18840924.2.19': 'Forfeiture notices',
  };
  // The original issue-wide tags sometimes describe unrelated columns.
  const catalogTopics = {
    'RMD18810715-01.2.99': ['Mail & Post Office', 'Town Record'],
    'LDH18840424.2.21': ['Mail & Post Office', 'Town Record'],
    'LDH18820906.2.29': ['Town Record'],
    'LDH18820909.2.32': ['Town Record'],
  };
  const topicKeys = {
    'Crime & Accidents': 'incident',
    'Law & Land': 'legal',
    'Mail & Post Office': 'mail',
    'Mining': 'mining',
    'Railroad & Travel': 'railroad',
    'Town Record': 'town',
    'Weather': 'weather',
  };

  // Treat punctuation in names and phrases literally, allowing for typesetting.
  function searchPattern(value) {
    const words = value.trim().split(/[\s_–—-]+/).filter(Boolean);
    if (!words.length) return null;
    const pattern = words.map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(/['’‘]/g, "['’‘]")
      .replace(/^snow(shoe|bound)/i, 'snow[\\s_–—-]*$1'))
      .join('[\\s_–—-]+');
    return new RegExp(pattern, 'i');
  }

  function showText(node, text, pattern) {
    if (!pattern) {
      node.textContent = text;
      return;
    }
    const parts = text.split(new RegExp('(' + pattern.source + ')', 'i'));
    node.replaceChildren(...parts.map((part, i) => {
      if (i % 2 === 0) return part;
      const mark = document.createElement('mark');
      mark.textContent = part;
      return mark;
    }));
  }

  function showExcerpt(entry, pattern) {
    const node = entry.node.querySelector('.record-excerpt');
    node.replaceChildren();
    if (!pattern) return;
    const text = Object.values(entry.versions).find(value => pattern.test(value));
    if (!text) {
      const terms = indexTerms[entry.article.id];
      if (terms && pattern.test(terms)) showText(node, 'Indexed under ' + terms, pattern);
      return;
    }
    const match = pattern.exec(text);
    const start = Math.max(0, match.index - 64);
    const end = match.index + match[0].length + 96;
    const before = text.slice(start, match.index);
    const after = text.slice(match.index + match[0].length, end);
    const prefix = start ? '…' + before.replace(/^\S*\s+/, '') : before;
    const suffix = end < text.length ? after.replace(/\s+\S*$/, '') + '…' : after;
    showText(node, prefix + match[0] + suffix, pattern);
  }

  function read(record, versions, version, excerpt) {
    const reader = record.querySelector('.record-text');
    for (const button of record.querySelectorAll('[data-version]')) {
      button.setAttribute('aria-pressed', String(button.dataset.version === version));
    }
    const method = record.querySelector('.record-method');
    const restored = version === 'restored';
    method.querySelector('strong').textContent = restored && excerpt ? 'Restored excerpt.' : '';
    method.querySelector('span').textContent = {
      restored: 'We corrected likely scanning errors. [unclear] marks uncertain text and […] marks omissions.',
      cleanText: 'Automated corrections fix some spacing and spelling errors in the machine transcription.',
      rawOcr: 'This is the original machine transcription. Optical character recognition (OCR) can misread type and mix columns.',
    }[version];
    record.querySelector('.record-heading').hidden = restored;
    reader.classList.toggle('raw', version === 'rawOcr');
    showText(reader, versions[version], searchPattern(q.value));
    const hit = reader.querySelector('mark');
    reader.scrollTop = hit ? hit.offsetTop - reader.clientHeight / 3 : 0;
  }

  const readerSize = new ResizeObserver(entries => {
    for (const { target } of entries) {
      const button = target.parentElement.querySelector('.record-expand');
      button.hidden = !target.classList.contains('expanded') && target.scrollHeight <= target.clientHeight;
    }
  });

  function newspaperEntry(article) {
    const node = template.content.firstElementChild.cloneNode(true);
    const time = node.querySelector('time');
    time.dateTime = article.dateIso;
    time.textContent = article.date;
    const reading = readings[article.id];
    const title = reading?.title || headings[article.id] || article.title;
    const versions = {};
    if (reading?.text) versions.restored = reading.text;
    else node.querySelector('[data-version="restored"]').hidden = true;
    versions.cleanText = article.cleanText;
    versions.rawOcr = article.rawOcr;
    node.querySelector('.record-title').textContent = title;
    node.querySelector('.record-paper').textContent = article.newspaper;
    node.querySelector('.record-flag').textContent = flags[article.id] || '';
    const topics = catalogTopics[article.id] || article.topics;
    node.querySelector('.record-topics').textContent = topics.join(' · ');
    node.querySelector('.record-issue').textContent = article.sourceLabel;
    node.querySelector('.record-link').href = 'library.html#id=' + article.id;
    if (title !== article.title) {
      node.querySelector('.record-heading').textContent = article.title === 'UNKNOWN'
        ? 'The original index lists the title as “UNKNOWN”.'
        : 'The original index reads “' + article.title + '”.';
    }
    const terms = indexTerms[article.id];
    if (terms) node.querySelector('.record-index').textContent = 'Indexed under ' + terms;
    if (article.id === 'LDH18811204.2.2') {
      const note = node.querySelector('.record-index');
      note.textContent = 'Our first reading gave 1037. The Section 13 map and Cain’s directory suggest 1937. The printed digit still needs checking.';
      const evidence = document.createElement('a');
      evidence.href = 'claims.html#great-western';
      evidence.textContent = 'Compare the Great Western records';
      note.append(evidence);
    }
    node.querySelector('.record-original').href = article.url;
    const pdf = node.querySelector('.record-pdf');
    if (article.issuePdfUrl) {
      pdf.href = article.issuePdfUrl;
      pdf.textContent = 'Full issue PDF' + (article.issuePdfSize ? ' (' + article.issuePdfSize + ')' : '');
    } else {
      pdf.remove();
    }
    const feature = window.ALICANTE_HIGHLIGHTS?.find(item => item.id === article.id);
    if (feature) {
      const link = node.querySelector('.record-feature');
      link.href = feature.href;
      link.hidden = false;
    }
    const reader = node.querySelector('.record-text');
    const expand = node.querySelector('.record-expand');
    reader.id = 'transcription-' + article.id;
    expand.setAttribute('aria-controls', reader.id);
    function expandReading(expanded) {
      reader.classList.toggle('expanded', expanded);
      expand.textContent = expanded ? 'Collapse reading area' : 'Expand reading area';
      expand.setAttribute('aria-expanded', String(expanded));
    }
    expand.addEventListener('click', () => {
      const expanded = !reader.classList.contains('expanded');
      const offset = reader.scrollTop;
      expandReading(expanded);
      if (expanded) {
        reader.focus({ preventScroll: true });
        window.scrollBy({ top: offset, behavior: 'instant' });
      } else {
        node.focus({ preventScroll: true });
        node.scrollIntoView();
      }
    });
    // Some articles exceed 50,000 characters. Only typeset the active text.
    node.addEventListener('toggle', () => {
      if (node.open) {
        const pattern = searchPattern(q.value);
        const modes = Object.keys(versions);
        const match = pattern && modes.find(mode => pattern.test(versions[mode]));
        read(node, versions, match || modes[0], reading?.excerpt);
        readerSize.observe(reader);
        if (node.getBoundingClientRect().top > innerHeight * .4) node.scrollIntoView();
      } else {
        readerSize.unobserve(reader);
        expandReading(false);
        reader.replaceChildren();
      }
    });
    node.querySelectorAll('[data-version]').forEach(button => {
      button.addEventListener('click', () => read(node, versions, button.dataset.version, reading?.excerpt));
    });
    const tags = topics.map(topic => topicKeys[topic]);
    const searchText = [
      title, article.title, article.sourceLabel, article.dateIso, topics.join(' '),
      tags.join(' '), terms, node.querySelector('.record-index').textContent, 'CHNC Colorado Historic Newspapers article',
      flags[article.id], article.summary, ...Object.values(versions),
    ].join('\n');
    return { node, article, versions, title, tags, searchText };
  }

  const newspapers = articles.map(newspaperEntry);
  const references = Array.from(sourceGrid.querySelectorAll('.reference-entry'), node => {
    const title = node.querySelector('h3').textContent;
    node.querySelector('a').setAttribute('aria-label', 'Open source for ' + title);
    const tags = node.dataset.tags.split(' ');
    if (tags.includes('post')) tags.push('mail');
    return { node, title, tags, searchText: node.textContent + '\n' + tags.join(' ') };
  });

  for (const value of [...new Set(articles.map(article => article.dateIso.slice(0, 4)))].sort()) {
    year.add(new Option(value, value));
  }
  const params = new URLSearchParams(location.search);
  q.value = (params.get('q') || '').slice(0, q.maxLength);
  for (const field of [filter, year, sort]) {
    const value = params.get(field.name);
    if ([...field.options].some(option => option.value === value)) field.value = value;
  }
  let view = params.get('filter') === 'article' ? 'article' : params.get('view') || 'all';
  if (![...viewButtons].some(button => button.dataset.view === view)) view = 'all';

  function render() {
    const pattern = searchPattern(q.value);
    function matches(entry) {
      return (!year.value || entry.article?.dateIso.startsWith(year.value))
        && (filter.value === 'all' || entry.tags.includes(filter.value))
        && (!pattern || pattern.test(entry.searchText));
    }
    const papers = newspapers.filter(matches);
    const sources = references.filter(matches);
    const counts = { all: papers.length + sources.length, article: papers.length, reference: sources.length };
    if (sort.value === 'title') {
      const byTitle = (a, b) => a.title.localeCompare(b.title, 'en');
      papers.sort(byTitle);
      sources.sort(byTitle);
    } else if (sort.value === 'newest') {
      papers.reverse();
    }
    for (const entry of papers) {
      entry.node.open = false;
      showExcerpt(entry, pattern);
    }
    for (const entry of sources) {
      entry.node.querySelectorAll('h3, p').forEach(node => showText(node, node.textContent, pattern));
    }
    articleGrid.hidden = view === 'reference' || !papers.length;
    articleGrid.replaceChildren(...papers.map(entry => entry.node));
    sourceGrid.hidden = view === 'article' || !sources.length;
    sourceGrid.replaceChildren(sourceGrid.querySelector('h2'), ...sources.map(entry => entry.node));
    for (const button of viewButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.view === view));
      button.querySelector('span').textContent = counts[button.dataset.view];
    }
    const count = counts[view];
    form.querySelector('#resultCount').textContent = count + (count === 1 ? ' record' : ' records');
    catalog.querySelector('.catalog-collection').hidden = filter.value !== 'photo';
    catalog.querySelector('#emptyState').hidden = count > 0;
    form.querySelector('[type="reset"]').hidden = !q.value && filter.value === 'all'
      && !year.value && sort.value === 'oldest' && view === 'all';
  }

  function update() {
    render();
    catalog.querySelector('#missingRecord').hidden = true;
    // Browsers restrict URL changes for files opened directly from disk.
    if (location.protocol === 'file:') return;
    const url = new URL(location.href);
    url.search = '';
    if (url.hash.startsWith('#id=')) url.hash = '';
    if (q.value.trim()) url.searchParams.set('q', q.value.trim());
    if (filter.value !== 'all') url.searchParams.set('filter', filter.value);
    if (view !== 'all') url.searchParams.set('view', view);
    if (year.value) url.searchParams.set('year', year.value);
    if (sort.value !== 'oldest') url.searchParams.set('sort', sort.value);
    history.replaceState(null, '', url);
  }

  form.addEventListener('input', update);
  form.addEventListener('submit', event => {
    event.preventDefault();
    q.blur();
    catalog.scrollIntoView();
  });
  for (const button of viewButtons) {
    button.addEventListener('click', () => {
      view = button.dataset.view;
      update();
    });
  }
  function clearFilters() {
    q.value = year.value = '';
    filter.value = view = 'all';
    sort.value = 'oldest';
  }
  form.addEventListener('reset', event => {
    event.preventDefault();
    clearFilters();
    update();
    q.focus();
  });
  catalog.querySelector('#emptyState button').addEventListener('click', () => form.reset());

  catalog.querySelector('#catalogNotice').hidden = articles.length > 0;
  form.hidden = false;
  render();
  // Let the browser finish its fragment navigation before moving focus.
  function followLink() {
    const missing = catalog.querySelector('#missingRecord');
    missing.hidden = true;
    if (location.hash === '#catalog') {
      requestAnimationFrame(() => q.focus({ preventScroll: true }));
    } else if (location.hash.startsWith('#id=')) {
      const id = new URLSearchParams(location.hash.slice(1)).get('id');
      const entry = newspapers.find(item => item.article.id === id);
      if (!entry) {
        missing.hidden = false;
        catalog.scrollIntoView({ behavior: 'instant' });
        return;
      }
      if (articleGrid.hidden || !entry.node.isConnected) {
        clearFilters();
        render();
        if (location.protocol !== 'file:') history.replaceState(null, '', location.pathname + location.hash);
      }
      for (const record of articleGrid.querySelectorAll('details[open]')) {
        if (record !== entry.node) record.open = false;
      }
      entry.node.open = true;
      entry.node.focus({ preventScroll: true });
      entry.node.scrollIntoView({ behavior: 'instant' });
    }
  }
  window.addEventListener('load', followLink);
  window.addEventListener('hashchange', followLink);
  if (params.size && !location.hash) catalog.scrollIntoView({ behavior: 'instant' });
})();
