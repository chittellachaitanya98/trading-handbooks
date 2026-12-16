(() => {
  'use strict';
  const quiz = document.querySelector('.quiz');
  const practice = document.querySelector('.practice');
  const pool = [...quiz.querySelectorAll('[data-answer]')];
  const prompt = quiz.querySelector('.prompt');
  const options = quiz.querySelector('.options');
  const feedback = quiz.querySelector('[role="status"]');
  const next = quiz.querySelector('.advance');
  const counter = quiz.querySelector('.counter');
  const results = practice?.querySelector('.results');
  const tools = practice?.querySelector('.session-tools');
  const { score, reset } = window.Handbooks;
  let questions, missed, step, seed;

  // One seed per attempt drives both question order and answer order.
  function shuffled(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = Math.floor(seed / 4294967296 * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  function start(items, count) {
    seed = crypto.getRandomValues(new Uint32Array(1))[0];
    questions = practice ? shuffled(items).slice(0, count) : items;
    missed = [];
    step = 0;
    quiz.hidden = false;
    quiz.querySelector('.questions').hidden = true;
    quiz.querySelector('.exercise').hidden = false;
    show();
    if (practice) prompt.focus();
  }
  function show() {
    const question = questions[step];
    const choices = question.querySelectorAll('ol li');
    const correct = choices[Number(question.dataset.answer)];
    counter.textContent = (step + 1) + ' / ' + questions.length;
    prompt.textContent = question.querySelector('p').textContent;
    feedback.replaceChildren();
    next.hidden = true;
    options.replaceChildren();
    if (practice) quiz.querySelector('.best').textContent = question.querySelector('a').textContent;
    let correctButton;
    for (const item of shuffled(choices)) {
      const button = document.createElement('button');
      const label = document.createElement('span');
      label.textContent = item.textContent;
      button.append(label);
      if (item === correct) correctButton = button;
      button.addEventListener('click', () => {
        for (const option of options.children) option.disabled = true;
        correctButton.className = 'correct';
        if (item !== correct) {
          button.className = 'wrong';
          missed.push(question);
        }
        const verdict = item === correct ? 'Correct.' : 'Incorrect. The correct answer is “' + correct.textContent + '”.';
        feedback.append(verdict, question.querySelector('blockquote').cloneNode(true));
        const last = step === questions.length - 1;
        if (last) {
          const right = questions.length - missed.length;
          counter.textContent = 'Score ' + right + ' / ' + questions.length;
          score(right, questions.length);
        }
        next.textContent = last ? (practice ? 'Show results' : 'Try again') : 'Next question';
        next.hidden = false;
        next.focus({ preventScroll: true });
        next.scrollIntoView({ block: 'nearest' });
        window.BookMotion?.reveal([feedback, next]);
      });
      options.append(button);
    }
  }
  function finish() {
    quiz.hidden = true;
    results.hidden = false;
    results.querySelector('h2').textContent = counter.textContent;
    const list = results.querySelector('ol');
    list.replaceChildren();
    results.querySelector('p').textContent = missed.length ? 'Missed questions' : 'All answers are correct.';
    for (const question of missed) {
      const row = document.createElement('li');
      const link = question.querySelector('a').cloneNode(true);
      link.textContent = question.querySelector('p').textContent;
      row.append(link);
      list.append(row);
    }
    results.focus();
  }
  next.addEventListener('click', () => {
    if (++step === questions.length) {
      if (practice) return finish();
      start(pool);
    } else show();
    prompt.focus();
    window.BookMotion?.reveal([prompt, ...options.children]);
  });
  if (!practice) return start(pool);

  const chips = [...tools.querySelectorAll('[data-book]')];
  const counts = [...tools.querySelectorAll('[data-count]')];
  const begin = tools.querySelector('.start');
  const resetPanel = practice.querySelector('.reset');
  const active = button => button.getAttribute('aria-pressed') === 'true';
  function selected() {
    const books = new Set(chips.filter(active).map(chip => chip.dataset.book));
    return pool.filter(question => books.has(question.dataset.book));
  }
  function sessionSize(n) {
    return Number(counts.find(active).dataset.count) || n;
  }
  function available() {
    const n = selected().length;
    begin.disabled = !n;
    for (const button of counts) button.disabled = !n || Number(button.dataset.count) > n;
    if (counts.find(active).disabled) {
      counts.forEach(button => button.setAttribute('aria-pressed', button.dataset.count === 'All'));
    }
    tools.querySelector('.available').textContent = n
      ? sessionSize(n) + ' of ' + n + ' available questions' : 'Select a book.';
  }
  for (const chip of chips) chip.addEventListener('click', () => {
    chip.setAttribute('aria-pressed', !active(chip));
    available();
  });
  for (const button of counts) button.addEventListener('click', () => {
    counts.forEach(b => b.setAttribute('aria-pressed', b === button));
    available();
  });
  begin.addEventListener('click', () => {
    const items = selected();
    if (!items.length) return;
    tools.hidden = resetPanel.hidden = true;
    start(items, sessionSize(items.length));
  });
  results.querySelector('.restart').addEventListener('click', () => {
    results.hidden = true;
    tools.hidden = resetPanel.hidden = false;
    begin.focus();
  });
  resetPanel.querySelector('button').addEventListener('click', () => {
    if (!confirm('Delete all reading progress, scores and review dates on this device?')) return;
    resetPanel.querySelector('p').textContent = reset() ? 'Progress reset.' : 'This page cannot save changes.';
  });
  quiz.hidden = true;
  tools.hidden = resetPanel.hidden = false;
  available();
})();
