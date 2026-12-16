import { escape as e, plain } from '../tools/chapter.mjs';
import { clipPlate } from './clips.mjs';

function lesson({ id, data, title, steps, type, figure }) {
  const list = steps.map(step => {
    const marker = step.marker ? step.marker + ' ' : '';
    const text = marker && step.text?.startsWith(marker) ? step.text.slice(marker.length) : step.text;
    return `<li id="${id}-step-${step.n}" data-focus="${e(step.focus ?? '')}" data-figure="${e(step.figure ?? figure ?? '')}" data-frame="${e(JSON.stringify(step.frame ?? null))}">
      ${marker ? `<span class="label">${e(marker)}</span>` : ''}<strong>${e(step.label)}</strong>${text ? `<p>${e(text)}</p>` : ''}
      ${step.note ? `<p class="note">${e(step.note)}</p>` : ''}</li>`;
  }).join('');
  const dots = steps.map(step => `<button type="button" aria-label="Step ${e(step.marker ?? step.n)} · ${e(step.label)}"><span>${e(step.marker ?? step.n)}</span></button>`).join('');
  return `<section class="lesson study" id="${id}" aria-labelledby="${id}-title" data-type="${type}" data-stage="${e(JSON.stringify(data ?? {}))}">
    <h2 id="${id}-title">${e(title)}</h2>
    <ol class="steps${steps.some(step => step.marker) ? ' marked' : ''}">${list}</ol>
    <div class="walkthrough" hidden>
      <div class="diagram"></div>
      <div class="step-panel">
        <div aria-live="polite" aria-atomic="true"><p class="label"></p><h3></h3><div class="explanation"></div></div>
        <div class="controls"><button class="back">Back</button><button class="next primary">Next</button></div>
      </div>
      <div class="timeline" role="group" aria-label="Lesson steps">${dots}</div>
      <p class="step-help">Use the left and right arrow keys to change the step.</p>
    </div>
  </section>`;
}

function mini(name, figures) {
  if (!name || name === 'none') return '';
  if (name.figure) {
    const source = figures.get(name.figure);
    if (!source) throw Error('Unknown flashcard figure ' + name.figure);
    return source.replace(/<svg\b[^>]*>/, tag => tag.replace(/ (?:role|aria-label)="[^"]*"/g, '').replace('<svg', '<svg aria-hidden="true"'))
      .replace(/<text\b[^>]*>[\s\S]*?<\/text>/g, '');
  }
  if (!['anatomy-mini', 'hammer-mini'].includes(name)) throw Error('Unknown mini ' + name);
  const anatomy = name === 'anatomy-mini';
  const drawing = anatomy
    ? '<path stroke="var(--cobalt)" d="M87 8V33 M66 33H108V102H66Z M87 102V132"/><path d="M173 13V45 M152 45H194V109H152Z M173 109V132"/>'
    : '<path stroke="var(--cobalt)" d="M130 8V19 M109 19H151V38H109Z M130 38V132"/>';
  return `<svg class="${e(name)}" viewBox="0 0 260 140" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">${drawing}</svg>`;
}

function posters(cards, figures) {
  return cards.map(c => `<div class="flashcard">
    <div class="strip label">${c.strip.map(e).join(' · ')}</div>
    <div class="faces">
      <div class="front">
        <h3>${e(c.title)}</h3><p>${e(c.question)}</p>${mini(c.diagram, figures)}
      </div>
      <div class="back-face">
        <p>${e(c.statement)}</p>${c.restatement ? `<p>${e(c.restatement)}</p>` : ''}
        ${c.takeaway ? `<div class="takeaway">${c.takeaway.number ? `<strong>${e(c.takeaway.number)}</strong>` : ''}
          ${(c.takeaway.story ?? []).map(line => `<span>${e(line)}</span>`).join(' ')}
        </div>` : ''}
        <footer>${e(c.footer)}</footer>
      </div>
    </div>
    <button class="flip" hidden>Show answer</button>
  </div>`).join('');
}

function deck(stack) {
  return `<section class="deck study" id="flashcards" aria-labelledby="deck-title">
    <header><h2 id="deck-title">Flashcards</h2>
      <div class="controls" hidden><button aria-label="Previous card">←</button>
        <span class="label" aria-live="polite" aria-atomic="true"></span><button aria-label="Next card">→</button></div>
    </header><div class="visually-hidden" aria-live="polite" aria-atomic="true"></div>${stack}</section>`;
}

// Keep generated study UI separate from the source text and its search snippets.
export function addStudy(chapter, stage, cards, quiz) {
  const figures = new Map();
  for (const [, number, svg] of chapter.body.matchAll(/<figure\b[^>]*data-fig="([^"]+)"[^>]*>[\s\S]*?(<svg\b[^>]*>[\s\S]*?<\/svg>)/gi)) {
    figures.set(number, svg);
  }
  // Playbook captions are source paragraphs. Canvas figure captions are editorial.
  const source = plain(chapter.book.key === 'pb' ? chapter.body : chapter.body.replace(/<figcaption\b[^>]*>[\s\S]*?<\/figcaption>/g, ''));
  function check(value) {
    if (!value || !source.includes(value.replace(/\s+/g, ' '))) throw Error(`Not in ${chapter.id}: ${value}`);
  }
  if (quiz) {
    const minimum = ['p2-ch9', 'p2-ch10', 'pb-ch13'].includes(chapter.id) ? 2 : 3;
    if (quiz.questions.length < minimum || quiz.questions.length > 5) throw Error('Check quiz length for ' + chapter.id);
    for (const question of quiz.questions) {
      question.options.forEach(check);
      check(question.quote);
      if (!Number.isInteger(question.answer) || !question.options[question.answer]) throw Error('Check answer for ' + question.q);
    }
  }
  if (cards) {
    if (cards.cards.length < 2 || cards.cards.length > 4) throw Error('Check deck length for ' + chapter.id);
    for (const card of cards.cards) {
      check(card.statement);
      if (card.restatement) check(card.restatement);
      if (card.takeaway?.number) check(card.takeaway.number);
      card.takeaway?.story?.forEach(check);
    }
  }
  let html = chapter.html;
  function insert(after, markup, id, title) {
    const anchor = chapter.outline.findLastIndex(item => html.indexOf(`id="${item.id}"`) < after);
    chapter.outline.splice(anchor + 1, 0, { id, title, study: true });
    html = html.slice(0, after) + markup + html.slice(after);
  }
  function afterFigure(number) {
    const plate = [...html.matchAll(/<figure\b[^>]*>[\s\S]*?<\/figure>/gi)]
      .find(match => match[0].includes(`data-fig="${number}"`));
    if (!plate) throw Error(`Missing figure ${number} in ${chapter.id}`);
    return plate.index + plate[0].length;
  }
  if (chapter.id === 'p2-ch4') {
    html = html.replace('</dl>', '</dl><a class="related" href="../../pb/price-cvd-oi/index.html#explorer">See the OI and CVD explorer</a>');
  }
  if (chapter.explorer) {
    const { title, figure, rows, layout, initial = 0, headers = [] } = chapter.explorer;
    if (!Number.isInteger(initial) || !rows[initial]) throw Error('Invalid explorer selection');
    const local = figure && plain(figures.get(figure) ?? '');
    if (figure && !local) throw Error('Missing explorer figure ' + figure);
    headers.forEach(check);
    const markup = rows.map(({ values, read, caption }) => {
      if (!values.length || (headers.length && values.length !== headers.length)) throw Error('Invalid row in ' + title);
      values.forEach(check);
      check(caption);
      if (local && !local.includes(values.join(' '))) throw Error('Unknown row in ' + title);
      if (layout === 'grid') {
        check([...values, read, caption].join(' '));
        return '';
      }
      if (figure) return '';
      const cells = values.map((value, i) => `<span>${headers[i] ? e(headers[i]) + ' ' : ''}${e(value)}</span>`).join('');
      return `<div class="explorer-row">${cells}<strong>${e(caption)}</strong></div>`;
    }).join('');
    const attr = `data-explorer="${e(JSON.stringify(chapter.explorer))}"`;
    if (layout === 'grid') {
      const combinations = new Set(rows.map(row => row.values.join('')));
      if (rows.length !== 8 || combinations.size !== 8 || rows.some(r => !/^[↑↓]{3}$/.test(r.values.join('')))) {
        throw Error('Expected all eight Price, CVD and OI combinations');
      }
      insert(html.indexOf('<figure'), `<section class="study combo" id="explorer" ${attr}><h2>${e(title)}</h2></section>`, 'explorer', title);
      chapter.entries.push({ book: chapter.book.title, chapter: chapter.title, subtopic: title,
        anchor: 'explorer', href: chapter.href + '#explorer', snippets: rows.map(r => r.read + ' · ' + r.caption) });
    } else if (figure) {
      const view = chapter.plates?.views[figure] ?? '';
      if ((view.match(/class="explorer-row\b/g) ?? []).length !== rows.length) throw Error('Check explorer row count');
      html = html.replace(view, () => view.replace('<div ', () => `<div ${attr} `));
    } else {
      insert(html.length, `<section id="explorer" class="study" ${attr}><h2>${e(title)}</h2>${markup}</section>`, 'explorer', title);
    }
  }
  if (stage) {
    if (!['ohlc', 'figure'].includes(stage.type) || !stage.steps.length) throw Error('Check stage ' + stage.id);
    if (stage.type === 'ohlc') {
      const { o, h, l, c } = stage.data;
      if (![o, h, l, c].every(Number.isFinite) || h <= l || h < Math.max(o,c) || l > Math.min(o,c)) {
        throw Error('Check OHLC values for ' + stage.id);
      }
    }
    stage.steps.forEach((step, i) => {
      if (step.n !== i + 1) throw Error('Check step number in ' + stage.id);
      if (step.text || !step.frame) check(step.text);
      if (step.frame) {
        check(step.label);
        if (step.frame.panel) check(step.frame.panel);
        const { flow, box, levelKey } = step.frame;
        if (levelKey && !chapter.plates.views[step.figure ?? stage.figure].includes(`data-level="${e(levelKey)}"`)) {
          throw Error('Missing price level in ' + stage.id);
        }
        if (flow) {
          const boxes = chapter.plates.views[flow]?.match(/<div class="flow-box">.*?<\/div>/g);
          if (!Number.isInteger(box) || plain(boxes?.[box - 1] ?? '') !== step.label + ' ' + step.text) {
            throw Error('Unknown flow step ' + step.n);
          }
        }
        if (step.marker) check(step.marker);
      }
      if (step.note) check(step.note);
      if (stage.type === 'figure' && !figures.has(step.figure ?? stage.figure)) throw Error('Missing step figure');
    });
    insert(stage.afterFigure ? afterFigure(stage.afterFigure) : html.length, lesson(stage), stage.id, stage.title);
  }
  for (const clip of chapter.clips) {
    const anchor = 'clip-' + clip.id;
    insert(afterFigure(clip.afterFigure), clipPlate(clip), anchor, 'Explainer clip');
    chapter.entries.push({ book: chapter.book.title, chapter: chapter.title, subtopic: 'Explainer clip · ' + clip.title,
      anchor, href: chapter.href + '#' + anchor, snippets: clip.transcript.flat() });
  }
  if (cards?.cards.length) {
    chapter.cards = cards.cards;
    chapter.posters = posters(cards.cards, figures);
    const block = /<div\b[^>]*class=["']proscons["'][^>]*>/i.exec(html);
    let end = html.length;
    if (block) {
      let depth = 0;
      for (const tag of html.slice(block.index).matchAll(/<\/?div\b[^>]*>/gi)) {
        depth += tag[0][1] === '/' ? -1 : 1;
        if (!depth) { end = block.index + tag.index + tag[0].length; break; }
      }
    }
    insert(end, deck(chapter.posters), 'flashcards', 'Flashcards');
  }
  if (quiz?.questions.length) chapter.outline.push({ id: 'self-check', title: 'Self-check', study: true });
  return html;
}
