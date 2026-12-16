import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { escape as e } from '../tools/chapter.mjs';
import { sectionName, quiz } from './partials.mjs';

// Frozen in the last index-based edition's order, even if a reader skips releases.
const legacy = JSON.parse(readFileSync(new URL('./legacy-card-ids.json', import.meta.url), 'utf8'));

export function practice(books, chapters) {
  const questions = chapters.flatMap(c => (c.quiz?.questions ?? []).map(question =>
    ({ ...question, title: c.title, href: c.href, book: c.book.key })));
  const chips = books.map(b => `<button type="button" data-book="${b.key}" aria-pressed="true">${sectionName(b)}</button>`).join('');
  return `<div class="session-tools" hidden>
    <fieldset><legend class="label">Books</legend><div class="chips">${chips}</div></fieldset>
    <fieldset><legend class="label">Questions</legend><div class="chips">
      ${['10','20','All'].map(n => `<button type="button" data-count="${n}" aria-pressed="${n === '10'}">${n}</button>`).join('')}
    </div></fieldset>
    <div class="controls"><button type="button" class="primary start">Start</button>
      <span role="status" class="available"></span></div>
    <p class="practice-best label"></p>
  </div>
  ${quiz({ questions }, true)}
  <section class="results study" tabindex="-1" hidden><h2></h2><p></p><ol></ol>
    <div class="controls"><button class="primary restart">New practice</button></div>
  </section>
  <div class="reset" hidden><button type="button">Reset progress</button>
    <p role="status"></p></div>`;
}

export function review(books, chapters) {
  const cards = chapters.flatMap(c => (c.cards ?? []).map(card => {
    const hash = createHash('sha256').update(card.statement).digest('hex').slice(0, 16);
    const index = legacy[c.id]?.indexOf(hash) ?? -1;
    return {
      ...card, id: c.id + ':' + hash, legacyId: index < 0 ? undefined : c.id + ':' + index,
      chapter: c.id, chapterTitle: c.title, book: c.book.key, href: '../' + c.href + '#flashcards'
    };
  }));
  if (new Set(cards.map(c => c.id)).size !== cards.length) throw Error('Duplicate flashcard statement within a chapter');
  return `<script id="review-data" type="application/json">${JSON.stringify(cards).replaceAll('<', '\\u003c')}</script>
    <div class="review-tools" hidden>
      <label class="label">Book <select><option value="">All books</option>
        ${books.map(b => `<option value="${b.key}">${sectionName(b)}</option>`).join('')}
      </select></label><span class="label due" role="status"></span>
    </div>
    <div class="deck study">
      <div class="visually-hidden" aria-live="polite" aria-atomic="true"></div>
      <a class="source-link" hidden></a>
      ${chapters.filter(c => c.cards).map(c =>
        `<noscript><a href="../${c.href}#flashcards">${e(c.title)}</a></noscript>${c.posters}`).join('')}
      <div class="ratings controls" hidden><button class="again">Again</button>
        <button class="primary got">Got it</button></div>
      <p class="key-help" hidden>Press Space to flip the card. Press 1 for Again. Press 2 for Got it.</p>
    </div>
    <p class="done" tabindex="-1" hidden>Review complete. No cards are due today.</p>`;
}
