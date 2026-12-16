import * as fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { head } from '../_templates/head.mjs';
import { practice, review } from '../_templates/learning.mjs';
import { clipList } from '../_templates/clips.mjs';
import { dirname } from 'node:path';
import { annotate, escape, plain, slug } from './chapter.mjs';
import { addStudy } from '../_templates/study.mjs';
import { tree, outline, pager, quiz, glossary, dialogs, actions } from '../_templates/partials.mjs';

const dist = 'dist-pages';
const read = path => fs.readFile(path, 'utf8');
const json = async path => JSON.parse(await read(path));
async function studyData(dir, id) {
  const data = await json(`content/${dir}/${id}.json`).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (data && data.chapter !== id) throw Error(`Mismatched chapter in ${dir}/${id}.json`);
  return data;
}

// Node 20 has no fs.glob. Both patterns have just one wildcard component.
async function files(pattern) {
  if (fs.glob) return Array.fromAsync(fs.glob(pattern));
  const [base, suffix] = pattern.split('*');
  const entries = await fs.readdir(base, { withFileTypes: true }).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const paths = [];
  for (const entry of entries) {
    const path = base + entry.name;
    if (entry.isDirectory() && suffix.startsWith('/') && (await fs.stat(path + suffix).catch(() => null))?.isFile()) paths.push(path + suffix);
    if (entry.isFile() && entry.name.endsWith(suffix)) paths.push(path);
  }
  return paths;
}

const books = [];
const ids = new Set();
const routes = new Set();
const search = [];
const clips = await json('content/clips.json');
const clipFiles = new Set();
for (const { id } of clips) {
  if (!/^[\w-]+$/.test(id) || clipFiles.has(`assets/clips/${id}.mp4`)) throw Error('Invalid or duplicate clip: ' + id);
  for (const ext of ['mp4', 'poster.webp', 'poster.jpg', 'vtt']) {
    const file = `assets/clips/${id}.${ext}`;
    await fs.access(file);
    clipFiles.add(file);
  }
}
for (const path of await files('content/books/*/book.json')) {
  const book = await json(path);
  if (!/^[\w-]+$/.test(book.key) || books.some(b => b.key === book.key)) throw Error(`Invalid or duplicate key in ${path}`);
  books.push({ ...book, dir: dirname(path) });
}
books.sort((a, b) => a.order - b.order);

for (const book of books) {
  const chapters = book.chapters;
  for (const path of await files(`${book.dir}/chapters/*.html`)) {
    const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(await read(path));
    if (!match) throw Error(`Expected JSON front matter in ${path}`);
    const meta = JSON.parse(match[1]);
    if (meta.book !== book.key || !/^[\w-]+$/.test(meta.slug)) throw Error(`Check book and slug in ${path}`);
    const file = path.slice(book.dir.length + 1);
    let chapter = chapters.find(c => c.id === meta.id);
    if (!chapter) {
      chapter = { ...meta };
      chapters.push(chapter);
    }
    if (chapter.n !== meta.n || chapter.title !== meta.title || (chapter.file && chapter.file !== file)) {
      throw Error(`Chapter metadata disagrees with book.json in ${path}`);
    }
    const href = `read/${book.key}/${meta.slug}/index.html`;
    if (routes.has(href)) throw Error(`Duplicate route ${href}`);
    routes.add(href);
    Object.assign(chapter, { file, href, body: match[2] });
  }

  chapters.sort((a, b) => a.n - b.n);
  let figure = 0;
  for (const chapter of chapters) {
    if (!/^[\w-]+$/.test(chapter.id) || ids.has(chapter.id)) throw Error(`Invalid or duplicate id: ${chapter.id}`);
    ids.add(chapter.id);
    const prefix = /^(\d+)\s+(?:·\s*)?/.exec(chapter.title);
    chapter.number = prefix?.[1] ?? (book.key === 'pb' ? String(chapter.n).padStart(2, '0') : '');
    chapter.heading = chapter.title.slice(prefix?.[0].length ?? 0);
    if (!chapter.href) throw Error(`Missing chapter: ${book.dir}/${chapter.file ?? chapter.id}`);
    chapter.book = book;
    chapter.plates = await studyData('plates', chapter.id);
    Object.assign(chapter, annotate(chapter, () => `${book.order}.${++figure}`));
    chapter.explorer = await studyData('explorers', chapter.id);
    chapter.quiz = await studyData('quizzes', chapter.id);
    chapter.clips = clips.filter(clip => clip.chapter === chapter.id);
    const stage = await studyData('stages', chapter.id);
    if (stage && !/^[\w-]+$/.test(stage.id)) throw Error(`Invalid stage id: ${stage.id}`);
    chapter.html = addStudy(chapter, stage, await studyData('flashcards', chapter.id), chapter.quiz);
    search.push(...chapter.entries);
  }
}

const published = books.flatMap(b => b.chapters);
for (const clip of clips) {
  if (!ids.has(clip.chapter)) throw Error('Unknown clip chapter: ' + clip.chapter);
}
for (const path of await files('content/flashcards/*.json')) {
  if (!ids.has(path.split('/').at(-1).slice(0, -5))) throw Error('Unknown flashcard chapter: ' + path);
}
const offlineMessage = 'This page is not saved on this device. Connect to the internet to open it.';
for (const [anchor, name, path, snippets] of [
  ['review', 'Review', 'review/index.html', ['Flashcards · Spaced repetition']],
  ['practice', 'Practice', 'practice/index.html', ['Mixed quiz questions']],
  ['offline', 'You are offline', 'offline.html', [offlineMessage]],
  ['clips', 'Clips', 'contents/index.html', clips.map(clip => clip.title)]
]) {
  search.unshift({ book: 'The Trading Handbooks', chapter: name, subtopic: '', anchor,
    href: path + '#' + anchor, snippets });
}
const volumes = books.filter(b => b.kind !== 'section');
const rules = (await json('content/golden-rules.json')).rules;
const terms = (await json('content/glossary.json')).terms;
for (const item of terms) {
  const book = books.find(b => b.key === item.book);
  const chapter = book.chapters.find(c => c.id === item.chapter);
  if ((item.emphasis && !item.definition.includes(item.emphasis)) || [item.definition, item.context].some(value => value && !plain(chapter.body).includes(value))) {
    throw Error(`Definition not in ${item.chapter}: ${item.term}`);
  }
  const anchor = slug(item.term);
  search.push({ book: 'Glossary', chapter: chapter.title, subtopic: item.term,
    anchor, href: 'glossary/index.html#' + anchor, snippets: [item.definition, item.context].filter(Boolean) });
}
for (const rule of rules) {
  const anchor = 'rule-' + rule.n;
  search.push({ book: 'Golden Rules', chapter: rule.n, subtopic: rule.title,
    anchor, href: 'index.html#' + anchor, snippets: [rule.sourceTitle ?? rule.title, rule.text] });
}

// Replace only generated output. Copy runtime files from the two allowed trees.
await fs.rm(dist, { recursive: true, force: true });
await fs.mkdir(dist);
for (const dir of ['assets', 'vendor']) {
  await fs.cp(dir, dist + '/' + dir, { recursive: true, filter: async path =>
    !['assets/fonts-src', 'assets/js/search-local.js', 'assets/js/playbook.js', 'vendor/anime.min.js'].includes(path) &&
    !path.split('/').some(part => part.startsWith('.')) &&
    (path === 'vendor/LICENSES.txt' || clipFiles.has(path) || (await fs.lstat(path)).isDirectory() || /\.(?:js|css|woff2|png)$/.test(path)) });
}
async function output(path, data) {
  path = dist + '/' + path;
  await fs.mkdir(dirname(path), { recursive: true });
  await fs.writeFile(path, data);
  console.log(path);
}
async function render(path, template, fields, current) {
  const prefix = '../'.repeat(path.split('/').length - 1);
  const source = await read(`_templates/${template}.html`);
  const values = {
    PREFIX: prefix,
    HEAD: head(prefix, template === 'reference' ? fields.ID : template, current),
    PAGE_CLASS: 'toc',
    TOC: source.includes('{{TOC}}') ? tree(books, prefix, current) : '',
    ACTIONS: actions(prefix, path),
    DIALOGS: dialogs(prefix, rules),
    ...fields,
  };
  const html = source.replace(/{{(\w+)}}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) throw Error(`Unknown template field: ${key}`);
    return values[key];
  });
  const page = html.replace('</body>', `  <footer class="print-url" hidden>${path}</footer>\n</body>`);
  await output(path, page.replace(/<img\b[^>]*>/gi, tag => tag.replace(/^<img/i,
    '<img' + (/\sloading=/i.test(tag) ? '' : ' loading="lazy"') + (/\sdecoding=/i.test(tag) ? '' : ' decoding="async"'))));
}

await output('.nojekyll', '');
await output('manifest.webmanifest', await read('manifest.webmanifest'));
await render('404.html', '404', { ID: 'not-found', TITLE: 'Page not found', CODE: '404', MESSAGE: 'Check the address. Use the contents to find a chapter.' });
await render('offline.html', '404', { ID: 'offline', TITLE: 'You are offline', CODE: 'Offline', MESSAGE: offlineMessage });
await render('review/index.html', 'reference', { TITLE: 'Review', ID: 'review', PAGE_CLASS: '', BODY: review(books, published) });
await render('practice/index.html', 'reference', { TITLE: 'Practice', ID: 'practice', PAGE_CLASS: '', BODY: practice(books, published) });
await render('index.html', 'index', {
  CHAPTERS: published.length,
  COUNT: ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][volumes.length] ?? volumes.length,
  VOLUMES: volumes.map(b => `<li><span class="roman">${escape(b.roman)}</span><span>${escape(b.title)}</span></li>`).join('\n'),
  META: escape(books.find(b => b.pageMeta)?.pageMeta ?? ''),
});
await render('contents/index.html', 'reference', { TITLE: 'Contents', ID: 'contents',
  BODY: tree(books, '../', null, true) + clipList(clips, published) });
await render('glossary/index.html', 'reference', { TITLE: 'Glossary', ID: 'glossary', BODY: glossary(books, terms) });
for (const [i, c] of published.entries()) {
  await render(c.href, 'chapter', {
    ID: c.id, TITLE: escape(c.title), TITLE_ID: c.titleId, BOOK: escape(c.book.title),
    CRUMB: c.book.kind === 'section' ? escape(c.book.label ?? c.book.title) : 'Book ' + escape(c.book.roman) + ' · ' + escape(c.book.title),
    SECTION: c.book.kind === 'section' ? escape(c.book.label ?? c.book.title) : 'Book ' + escape(c.book.roman),
    DESC: escape(c.book.kind === 'section' ? `${c.title} from ${c.book.label ?? c.book.title} of The Trading Handbooks.` : `${c.title} from Book ${c.book.roman} of The Trading Handbooks.`),
    ROMAN: escape(c.book.roman), KEY: c.book.key, BODY: c.html,
    HEADING: c.title !== c.heading
      ? `<span class="visually-hidden">${escape(c.title.slice(0, -c.heading.length))}</span>${escape(c.heading)}`
      : escape(c.title),
    NUMERAL: c.number ? `<span class="numeral" aria-hidden="true">${c.number}</span>` : '',
    CHAPTER_LABEL: c.number ? ` · Chapter ${c.number}` : '',
    OUTLINE: outline(c), QUIZ: quiz(c.quiz), PAGER: pager(published[i - 1], published[i + 1]),
  }, c);
}
await output('search-index.json', JSON.stringify(search) + '\n');
// A classic script also works when the browser blocks fetch from file://.
await output('assets/js/search-local.js', `document.currentScript.entries = ${JSON.stringify(search)};\n`);

// Hash the complete edition, including articles that are only cached on demand.
const worker = await read('_templates/sw.js');
const hash = createHash('sha256').update(worker);
const shell = [];
for (const file of (await fs.readdir(dist, { recursive: true })).sort()) {
  const path = dist + '/' + file;
  if (!(await fs.stat(path)).isFile()) continue;
  hash.update(file).update(await fs.readFile(path));
  // WebGL is opt-in by capability and motion preference. Cache it on first use.
  if (!file.startsWith('read/') && !file.startsWith('assets/clips/') && !['.nojekyll', 'vendor/three.trim.min.js', 'vendor/LICENSES.txt',
      'assets/js/search-local.js'].includes(file)) shell.push('./' + file);
}
await output('sw.js', worker.replace('{{HASH}}', hash.digest('hex').slice(0, 16))
  .replace('{{SHELL}}', JSON.stringify(shell)));
