import playbook from '../assets/js/playbook.js';

export const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export const slug = text => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/['’]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'section';

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…' };
export function plain(html) {
  return html.replace(/<br\s*\/?>|<\/(?:p|li|text|td|th|h3|div|a)>/gi, ' ').replace(/<[^>]*>/g, '').replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (original, key) => {
    if (key.startsWith('#')) return String.fromCodePoint(Number(key.slice(1).replace(/^x/i, '0x')));
    return entities[key] ?? original;
  }).replace(/\s+/g, ' ').trim();
}

// Serialize the same drawing commands that SVG.js uses in the reader.
function playbookPlate(art) {
  const id = art.match(/id="fig-(prop|entries|tp|compound|oi|flow|scores)"/)?.[1];
  if (!id) return art;
  const labels = Array.from(art.matchAll(/<text\b[^>]*>(.*?)<\/text>/g), m => m[1]);
  const render = small => {
    let content = '';
    const [width, height] = playbook(id, labels, small, (tag, props, text = '') => {
      const attrs = Object.entries(props).map(([key, value]) => ` ${key}="${escape(value)}"`).join('');
      content += `<${tag}${attrs}>${text}</${tag}>`;
    });
    return `<svg class="pb-${small ? 'small' : 'wide'}" aria-hidden="true" viewBox="0 0 ${width} ${height}">${content}</svg>`;
  };
  return art.replace('class="frame"', `class="frame" data-playbook="${id}"`)
    .replace(/<svg\b[\s\S]*?<\/svg>/, () => render(false) + render(true));
}

function plate(inner, attrs, fallback, views) {
  const caption = inner.match(/<figcaption\b([^>]*)>([\s\S]*?)<\/figcaption>/i);
  // The exported charts hide all but the initial multiple. Expose all without JS.
  const art = (caption ? inner.replace(caption[0], '') : inner)
    .replace(/viewbox=/g, 'viewBox=')
    .replace(/(<div class="variant" data-r="\d+") hidden=""/g, '$1');
  const text = plain(caption?.[2] ?? '');
  const number = text.match(/^Fig\.\s+(\S+)/i)?.[1] ?? attrs.match(/data-fig=["']([^"']+)/)?.[1] ?? fallback;
  const label = `Fig. ${number}`;
  const hasLabel = /^Fig\.\s/i.test(text);
  const title = hasLabel ? text : (label + ' ' + text).trim();
  const legend = hasLabel ? caption[0] :
    `<figcaption${caption?.[1] ?? ''}><span class="fig-no">${escape(label)}</span> ${caption?.[2] ?? ''}</figcaption>`;

  const compact = views?.[number] ?? '';
  if (attrs.includes('data-layout=') && !compact) throw Error('Missing narrow view for ' + label);
  return { number, title, text, html: playbookPlate(art) + compact + legend };
}

// Add anchors without reserializing the chapter text or the SVGs.
export function annotate(chapter, nextFigure) {
  const used = new Set(['chapter', 'rail', 'drawer', 'search', 'search-results', 'search-title', 'golden-rules', 'rules-title', 'self-check']);
  const idPattern = /\sid\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i;
  const idOf = match => match && (match[1] ?? match[2] ?? match[3]);
  for (const match of chapter.body.matchAll(new RegExp(idPattern, 'gi'))) {
    const id = idOf(match);
    if (used.has(id)) throw Error(`Duplicate id "${id}" in ${chapter.file}`);
    used.add(id);
  }
  function unique(text) {
    const base = slug(text);
    let id = base;
    for (let i = 2; used.has(id); i++) id = base + '-' + i;
    used.add(id);
    return id;
  }

  const titleId = unique(chapter.title);
  const outline = [];
  const entries = [];
  function entry(anchor, subtopic = '') {
    const record = { book: chapter.book.title, chapter: chapter.title, subtopic, anchor,
      href: chapter.href + (anchor ? '#' + encodeURIComponent(anchor) : ''), snippets: [] };
    entries.push(record);
    return record;
  }
  let section = entry(titleId);
  let start = 0;
  function indexProse(end) {
    const prose = chapter.body.slice(start, end);
    for (const [, , body] of prose.matchAll(/<(p|li|dd|dt|th|td|a)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
      const text = plain(body);
      if (text) section.snippets.push(text);
    }
  }
  const html = chapter.body.replace(/<(h[1-6]|figure)\b([^>]*)>([\s\S]*?)<\/\1>/gi, (original, tag, attrs, inner, offset) => {
    indexProse(offset);
    start = offset + original.length;
    tag = tag.toLowerCase();
    const figure = tag === 'figure' ? plate(inner, attrs, nextFigure(), chapter.plates?.views) : null;
    const title = figure?.title ?? plain(inner);
    const existing = idOf(attrs.match(idPattern));
    const id = existing ?? unique(title);
    if (!existing) attrs += ` id="${id}"`;
    if (tag === 'h3' || figure) outline.push({ id, title, isFigure: !!figure });
    if (figure) {
      if (!attrs.includes('data-fig=')) attrs += ` data-fig="${escape(figure.number)}"`;
      const item = entry(id, title);
      if (figure.text) item.snippets.push(figure.text);
      for (const [, label] of inner.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/gi)) {
        item.snippets.push(plain(label));
      }
      // A label can span multiple <text> lines inside one SVG group.
      for (const [, group] of inner.matchAll(/<g\b[^>]*>((?:\s*<text\b[^>]*>[^<]*<\/text>){2,})\s*<\/g>/gi)) {
        item.snippets.push(plain(group));
      }
      inner = figure.html;
    } else {
      section = entry(id, title);
      if (tag === 'h3') inner += `<a class="permalink" href="#${encodeURIComponent(id)}" aria-label="Link to ${escape(title)}"></a>`;
    }
    return `<${tag}${attrs}>${inner}</${tag}>`;
  });
  indexProse(chapter.body.length);
  return { html, titleId, outline, entries };
}
