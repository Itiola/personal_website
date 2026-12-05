const endpoint = 'https://wsojxy9t.api.sanity.io/v2025-02-19/data/query/production';
const articles = '*[_type == "article" && defined(slug.current) && count(body) > 0]';

async function query(groq, parameters = {}) {
  const url = new URL(endpoint);
  url.searchParams.set('perspective', 'published');
  url.searchParams.set('query', groq);
  for (const [key, value] of Object.entries(parameters)) {
    url.searchParams.set('$' + key, JSON.stringify(value));
  }
  const response = await fetch(url);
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
if (listing) {
  try {
    const items = await query(articles + '|order(_createdAt desc){title, summary, "slug":slug.current}');
    if (items.length) {
      listing.replaceChildren(...items.map((item) => {
        const article = element('article');
        article.className = 'article-preview';
        const heading = element('h3');
        const link = element('a', item.title);
        link.href = 'article.html?slug=' + encodeURIComponent(item.slug);
        heading.append(link);
        article.append(heading, element('p', item.summary));
        return article;
      }));
    }
  } catch {
    // Keep the existing previews available when Sanity is unreachable.
  }
}

const reader = document.getElementById('article-reader');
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
    } else {
      reader.replaceChildren(element('p', 'Article not found.'));
    }
  } catch {
    reader.replaceChildren(element('p', 'This article could not load. Please try again.'));
  } finally {
    reader.removeAttribute('aria-busy');
  }
}
