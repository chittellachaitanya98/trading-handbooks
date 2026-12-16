export const sectionName = book => book.kind === 'section' ? e(book.label ?? book.title) : 'Book ' + e(book.roman);
import { escape as e, slug } from '../tools/chapter.mjs';

const roman = book => book.kind === 'section' ? `<span class="roman section-mark" aria-hidden="true">●</span>` : `<span class="roman"><span class="volume-label">Volume </span>${e(book.roman)}</span>`;
const progress = id => `<span class="progress" aria-hidden="true"><span data-progress="${id}"></span></span>`;

function row(chapter, prefix, current, full) {
  const active = chapter === current;
  const label = `<span class="chapter-number">${chapter.number}</span><span class="chapter-name">${e(chapter.heading)}</span>
    ${progress(chapter.id)}`;
  const href = prefix + chapter.href;
  let content = `<a class="toc-row" href="${href}"${active ? ' aria-current="page"' : ''}>${label}</a>`;
  const topics = chapter.outline?.filter(item => !item.isFigure && (!item.study || item.id === 'explorer'));
  if (topics?.length) {
    const links = topics.map(t => `<li><a href="${href}#${encodeURIComponent(t.id)}"${active ? ` data-topic="${e(t.id)}"` : ''}>${e(t.title)}</a></li>`).join('');
    const list = `<ol class="topics">${links}</ol>`;
    content = full ? content + list : `<details class="branch"${active ? ' open' : ''}><summary>${content}</summary>${list}</details>`;
  }
  return `<li id="${chapter.id}">${content}</li>`;
}

export function tree(books, prefix, current, full = false) {
  const groups = books.map(book => {
    const href = book.chapters.find(c => c.href)?.href ?? `contents/index.html#book-${book.key}`;
    const label = `${roman(book)}<a href="${prefix}${href}">${e(book.title)}</a><span class="count" aria-label="${book.chapters.length} chapters">${book.chapters.length}</span>`;
    const rows = book.chapters.map(c => row(c, prefix, current, full)).join('\n');
    const id = `book-${book.key}`;
    if (full) return `<section><h2 id="${id}">${label}</h2><ol>${rows}</ol></section>`;
    const open = current ? current.book === book : book === books[0];
    return `<details class="volume" id="${id}"${open ? ' open' : ''}><summary>${label}</summary><ol>${rows}</ol></details>`;
  });
  if (current) return groups.join('\n');
  const split = Math.ceil(groups.length / 2);
  return [groups.slice(0, split), groups.slice(split)].map(column => `<div class="toc-column">${column.join('\n')}</div>`).join('');
}

export function outline(chapter) {
  if (!chapter.outline.length) return '';
  const list = chapter.outline.map(({ id, title }) => {
    const label = e(title).replace(/^(Fig\. \S+)/, '<span class="fig-no">$1</span>');
    return `<li><a href="#${encodeURIComponent(id)}" data-anchor="${e(id)}">${label}</a></li>`;
  }).join('');
  return `<nav class="outline" aria-label="On this page">
    <p class="label">On this page</p><ol>${list}</ol></nav>
    <details class="compact-outline"><summary class="label">On this page</summary><ol>${list}</ol></details>`;
}

export function pager(prev, next) {
  function card(c, direction, rel) {
    if (!c) return '';
    return `<a rel="${rel}" href="../../../${c.href}"><span class="label">${direction}</span>
      <span class="book-name">${c.book.kind === 'section' ? e(c.book.label ?? c.book.title) : sectionName(c.book) + ' · ' + e(c.book.title)}</span>
      <span>${e(c.title)}</span></a>`;
  }
  return `<nav class="pager" aria-label="Chapters">${card(prev, '← Previous', 'prev')}${card(next, 'Next →', 'next')}</nav>`;
}

export function quiz(data) {
  if (!data?.questions.length) return '';
  const list = data.questions.map(question => `<li data-answer="${question.answer}">
    <p>${e(question.q)}</p><ol>${question.options.map(option => `<li>${e(option)}</li>`).join('')}</ol>
    <details><summary>Answer</summary><strong>${e(question.options[question.answer])}</strong>
    <blockquote>${e(question.quote)}</blockquote></details></li>`).join('');
  return `<section class="quiz" aria-labelledby="self-check">
    <header><h2 id="self-check">Self-check</h2><span class="counter label"></span></header>
    <ol class="questions">${list}</ol>
    <div class="exercise" hidden>
      <p class="prompt" tabindex="-1"></p><div class="options"></div>
      <div id="quiz-feedback" role="status" aria-atomic="true"></div><button class="advance" aria-describedby="quiz-feedback" hidden></button>
    </div></section>`;
}

export function glossary(books, terms) {
  const entries = terms.map(item => {
    const book = books.find(b => b.key === item.book);
    const chapter = book.chapters.find(c => c.id === item.chapter);
    const href = chapter.href;
    const definition = item.emphasis
      ? `${e(item.emphasis)}<details><summary>Full sentence</summary>${e(item.definition)}</details>`
      : e(item.definition);
    return `<div id="${slug(item.term)}"><dt>${e(item.term)}</dt><dd>${item.context ? `<p>${e(item.context)}</p>` : ''}${definition}
      <a href="../${href}">${book.kind === 'section' ? e(book.label ?? book.title) : 'Book ' + e(book.roman)} · ${e(chapter.title)}</a></dd></div>`;
  }).join('\n');
  return `<label class="label" hidden>Filter glossary<input type="search" autocomplete="off"></label>
    <dl>${entries}</dl><p role="status"></p>`;
}

export function actions(prefix, path) {
  return `<div class="actions">
    ${path === 'contents/index.html' ? '' : `<a href="${prefix}contents/index.html">Full contents</a>`}
    ${path === 'glossary/index.html' ? '' : `<a href="${prefix}glossary/index.html">Glossary</a>`}
    <button type="button" data-dialog="golden-rules" hidden>Golden Rules <kbd>[G]</kbd></button>
    <button type="button" data-dialog="search" hidden>Search <kbd>[Ctrl K]</kbd></button>
  </div>`;
}

export function dialogs(prefix, rules) {
  const close = '<form method="dialog"><button aria-label="Close">Close</button></form>';
  return `<dialog id="golden-rules" aria-labelledby="rules-title">
    <header><h2 id="rules-title">Golden Rules</h2>${close}</header>
    <p class="rule-source">These quotes come from the playbook.</p>
    <ol>${rules.map(rule => `<li id="rule-${e(rule.n)}" tabindex="-1"><span class="roman">${e(rule.n)}</span><div><strong>${e(rule.title)}</strong><blockquote>${rule.sourceTitle ? e(rule.sourceTitle) + '<br>' : ''}${e(rule.text)}</blockquote></div></li>`).join('')}</ol>
  </dialog>
  <dialog id="search" aria-labelledby="search-title" data-prefix="${prefix}">
    <header><h2 id="search-title">Search</h2>${close}</header>
    <input type="search" aria-label="Search chapters" aria-controls="search-results" autocomplete="off" autofocus>
    <p class="label" role="status"></p><ol id="search-results"></ol>
  </dialog>`;
}
