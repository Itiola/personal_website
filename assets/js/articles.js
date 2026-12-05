const endpoint = 'https://wsojxy9t.api.sanity.io/v2025-02-19/data/query/production';
const articles = '*[_type == "article" && defined(slug.current) && count(body) > 0]';

async function query(groq, parameters = {}) {
  const url = new URL(endpoint);
  url.searchParams.set('perspective', 'published');
  url.searchParams.set('query', groq);
  for (const [key, value] of Object.entries(parameters)) {
    url.searchParams.set('$' + key, JSON.stringify(value));
  }
  const response = await fetch(url, {signal: AbortSignal.timeout(12000)});
  if (!response.ok) throw new Error('Article request failed');
  return (await response.json()).result;
}

function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

function renderBlock(block, container) {
  const tags = {normal: 'p', h1: 'h2', h2: 'h2', h3: 'h3', h4: 'h4', blockquote: 'blockquote'};
  const node = element(block.listItem ? 'li' : (tags[block.style] || 'p'));
  for (const span of block.children || []) {
    if (span._type !== 'span') continue;
    let content = document.createTextNode(span.text || '');
    for (const mark of span.marks || []) {
      const link = block.markDefs?.find((definition) => definition._key === mark);
      let wrapper;
      if (mark === 'strong' || mark === 'em' || mark === 'code') {
        wrapper = element(mark);
      } else if (link?._type === 'link' && /^(https?:\/\/|mailto:)/i.test(link.href || '')) {
        wrapper = element('a');
        wrapper.href = link.href;
      }
      if (wrapper) {
        wrapper.append(content);
        content = wrapper;
      }
    }
    node.append(content);
  }
  if (block.listItem) {
    const tag = block.listItem === 'number' ? 'ol' : 'ul';
    let list = container.lastElementChild;
    if (list?.localName !== tag) {
      list = element(tag);
      container.append(list);
    }
    list.append(node);
  } else {
    container.append(node);
  }
}

const listing = document.getElementById('published-articles');
const directory = document.getElementById('article-directory');
const status = document.getElementById('article-status');

function preview(item) {
  const article = element('article');
  article.className = 'article-preview';
  const heading = element('h3');
  const link = element('a', item.title);
  link.href = 'article.html?slug=' + encodeURIComponent(item.slug);
  heading.append(link);
  const topics = item.topics || [];
  if (topics.length) {
    const label = element('p', topics.join(' / '));
    label.className = 'article-topics';
    article.append(label);
  }
  article.append(heading, element('p', item.summary));
  return article;
}

function renderDirectory(items) {
  const filters = document.getElementById('article-filters');
  const search = document.getElementById('article-search');
  document.getElementById('article-search-control').hidden = !items.length;
  const topics = [...new Set(items.flatMap((item) => item.topics || []))].sort();
  const selected = new Set();
  const stateKey = 'fortune-article-directory';
  try {
    const saved = JSON.parse(sessionStorage.getItem(stateKey));
    search.value = typeof saved?.search === 'string' ? saved.search : '';
    for (const topic of topics) {
      if (Array.isArray(saved?.topics) && saved.topics.includes(topic)) selected.add(topic);
    }
  } catch {
    // Search and filters still work when browser storage is unavailable.
  }
  const buttons = new Map();
  const all = element('button', 'All articles');
  all.type = 'button';
  all.addEventListener('click', () => {
    selected.clear();
    search.value = '';
    update();
  });
  filters.append(all);
  for (const topic of topics) {
    const button = element('button', topic);
    button.type = 'button';
    button.addEventListener('click', () => {
      if (selected.has(topic)) selected.delete(topic);
      else selected.add(topic);
      update();
    });
    buttons.set(topic, button);
    filters.append(button);
  }
  filters.hidden = !topics.length;
  search.addEventListener('input', update);

  function update() {
    try {
      sessionStorage.setItem(stateKey, JSON.stringify({search: search.value, topics: [...selected]}));
    } catch {
      // Browser storage is optional.
    }
    const term = search.value.trim().toLowerCase();
    const matching = items.filter((item) =>
      [...selected].every((topic) => (item.topics || []).includes(topic)) &&
      [item.title, item.summary, ...(item.topics || [])].join(' ').toLowerCase().includes(term)
    );
    all.setAttribute('aria-pressed', String(!selected.size && !term));
    for (const [topic, button] of buttons) {
      button.setAttribute('aria-pressed', String(selected.has(topic)));
    }
    status.textContent = matching.length
      ? `Showing ${matching.length} article${matching.length === 1 ? '' : 's'}`
      : (items.length ? 'No matching articles. Clear the search or select All articles.' : 'No articles have been published yet.');
    directory.replaceChildren(...matching.map(preview));
  }

  update();
}

if (listing || directory) {
  try {
    const items = await query(articles + '|order(_createdAt desc){title, summary, topics, featured, "slug":slug.current}');
    if (directory) renderDirectory(items);
    if (listing && items.length) {
      const featured = items.filter((item) => item.featured);
      listing.replaceChildren(...(featured.length ? featured : items).slice(0, 3).map(preview));
    }
  } catch {
    if (status) status.textContent = 'Articles could not load. Please try again.';
  }
}

const reader = document.getElementById('article-reader');

function enableArticleActions() {
  document.getElementById('article-actions').hidden = false;
  if (!navigator.clipboard?.writeText) return;
  const button = document.getElementById('article-copy-link');
  const feedback = document.getElementById('article-copy-status');
  button.hidden = false;
  button.addEventListener('click', async () => {
    feedback.textContent = '';
    try {
      const url = new URL(location.href);
      url.hash = '';
      await navigator.clipboard.writeText(url.href);
      feedback.textContent = 'Article link copied.';
    } catch {
      feedback.textContent = 'Could not copy the link. You can copy it from the address bar.';
    }
  });
}

if (reader) {
  try {
    const slug = new URLSearchParams(location.search).get('slug');
    const item = slug && await query(articles + '[slug.current == $slug][0]{title, summary, body}', {slug});
    if (item) {
      document.title = item.title + ' | Fortune Itiola';
      const body = element('div');
      body.className = 'section-body article-body';
      for (const block of item.body) {
        if (block._type === 'block') renderBlock(block, body);
      }
      reader.replaceChildren(element('h1', item.title), element('p', item.summary), body);
      enableArticleActions();
    } else {
      reader.replaceChildren(element('p', 'Article not found.'));
    }
  } catch {
    reader.replaceChildren(element('p', 'This article could not load. Please try again.'));
  } finally {
    reader.removeAttribute('aria-busy');
  }
}
