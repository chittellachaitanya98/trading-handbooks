(() => {
  'use strict';
  const progressKey = 'th:progress:v1';
  const reviewKey = 'th:srs:v1';
  const readingKey = 'th:reading:v1';
  const memory = new Map();
  const unsaved = new Set();
  const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  function validScore(value) {
    return record(value) && Number.isSafeInteger(value.total) && value.total > 0 &&
      Number.isSafeInteger(value.best) && value.best >= 0 && value.best <= value.total &&
      (value.last === undefined || (Number.isSafeInteger(value.last) && value.last >= 0 && value.last <= value.best)) &&
      (value.date === undefined || (typeof value.date === 'string' && Number.isFinite(Date.parse(value.date))));
  }
  function validate(key, value) {
    if (key === readingKey) return value === true;
    const clean = Object.create(null);
    if (!record(value)) return clean;
    for (const [id, item] of Object.entries(value)) {
      if (!record(item)) continue;
      if (key === reviewKey) {
        if (Number.isInteger(item.box) && item.box >= 1 && item.box <= 5 &&
            Number.isSafeInteger(item.due) && item.due >= 0) clean[id] = item;
      } else if (id === 'practice') {
        if (validScore(item)) clean[id] = item;
      } else {
        const entry = {};
        if (item.read === true) entry.read = true;
        if (validScore(item.quiz)) entry.quiz = item.quiz;
        if (entry.read || entry.quiz) clean[id] = entry;
      }
    }
    return clean;
  }
  function read(key) {
    if (unsaved.has(key)) return memory.get(key);
    let raw, parsed;
    try { raw = localStorage.getItem(key); }
    catch { return memory.get(key) ?? validate(key, null); }
    try { parsed = JSON.parse(raw); }
    catch { /* Ignore malformed JSON for this key only. */ }
    const value = validate(key, parsed);
    memory.set(key, value);
    return value;
  }
  function write(key, value) {
    memory.set(key, value ?? validate(key, null));
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
      unsaved.delete(key);
      return true;
    } catch {
      unsaved.add(key);
      return false;
    }
  }

  const chapter = document.body.dataset.chapter;
  const toggle = document.querySelector('.reading-toggle');
  const meters = document.querySelectorAll('.read-mark');
  const groups = document.querySelectorAll('.read-count');
  const best = document.querySelector(chapter ? '.quiz .best' : '.practice-best');
  const readingTime = 60000;
  let completed, remaining = readingTime, started, timer;
  function render() {
    const data = read(progressKey);
    const cleared = completed && !data[chapter]?.read;
    completed = !!chapter && !!data[chapter]?.read;
    if (cleared) {
      // A frozen chapter can miss the storage event while Practice resets it.
      resume(true);
    }
    for (const mark of meters) {
      const done = !!data[mark.dataset.progress]?.read;
      mark.hidden = false;
      mark.classList.toggle('read', done);
      mark.title = done ? 'Read' : 'Unread';
      mark.setAttribute('aria-label', mark.title);
      mark.setAttribute('role', 'img');
      mark.textContent = done ? '✓' : '';
    }
    for (const count of groups) {
      const book = count.closest('section, .volume');
      count.textContent = book.querySelectorAll('.read').length + ' of ' +
        book.querySelectorAll('.read-mark').length + ' read';
      count.hidden = false;
    }
    if (best) {
      const record = chapter ? data[chapter]?.quiz : data.practice;
      best.textContent = record ? 'Best ' + record.best + ' / ' + record.total : '';
    }
  }
  function score(correct, total) {
    const data = read(progressKey);
    const previous = chapter ? data[chapter]?.quiz : data.practice;
    const date = new Date().toISOString();
    if (chapter) {
      const record = data[chapter] ??= {};
      const best = previous?.total === total ? Math.max(previous.best, correct) : correct;
      record.quiz = { last: correct, best, total, date };
    } else if (!previous || correct * previous.total > previous.best * total ||
        (correct * previous.total === previous.best * total && total > previous.total)) {
      data.practice = { best: correct, total, date };
    }
    write(progressKey, data);
    render();
  }
  function reset() {
    const scores = write(progressKey, null);
    const reviews = write(reviewKey, null);
    render();
    return scores && reviews;
  }
  window.Handbooks = { read, write, reviewKey, score, reset };
  render();
  window.addEventListener('storage', event => {
    if (!event.key) unsaved.clear();
    else unsaved.delete(event.key);
    if (!event.key || event.key === progressKey) render();
    if (chapter && (!event.key || event.key === readingKey)) syncReading();
  });
  window.addEventListener('pageshow', render);
  if (!chapter) return;

  function reading(active) {
    document.body.classList.toggle('reading', active);
    toggle.setAttribute('aria-pressed', active);
  }
  function syncReading() { reading(read(readingKey)); }
  syncReading();
  window.addEventListener('pageshow', syncReading);
  toggle.hidden = false;
  document.querySelector('.reading-help').hidden = false;
  toggle.addEventListener('click', () => {
    const active = !document.body.classList.contains('reading');
    reading(active);
    write(readingKey, active);
  });

  const pager = document.querySelector('.pager');
  const bar = document.querySelector('.running-head [data-progress]');
  function complete() {
    const data = read(progressKey);
    const record = data[chapter] ??= {};
    if (record.read) return;
    record.read = true;
    write(progressKey, data);
    render();
  }
  // Restoring the pager at the old scroll position is not a new arrival.
  let atPager = performance.getEntriesByType?.('navigation')[0]?.type === 'back_forward';
  function checkPager(visible) {
    if (document.hidden) return;
    const arrived = visible && !atPager;
    atPager = visible;
    if (arrived && !completed) complete();
  }
  // Count visible reading time. Recheck both conditions on scrolling and at 60 s.
  function update() {
    const range = document.documentElement.scrollHeight - innerHeight;
    const ratio = range > 0 ? Math.min(1, Math.max(0, scrollY / range)) : 1;
    bar.style.transform = 'scaleX(' + ratio + ')';
    if (!window.IntersectionObserver) checkPager(pager.getBoundingClientRect().top < innerHeight);
    if (!document.hidden && !completed && ratio >= .8 && remaining <= 0) complete();
  }
  function pause() {
    clearTimeout(timer);
    if (started != null) remaining -= performance.now() - started;
    started = null;
  }
  function resume(restart = false) {
    pause();
    if (restart) remaining = readingTime;
    if (document.hidden) return;
    if (!completed && remaining > 0) {
      started = performance.now();
      timer = setTimeout(() => { remaining = 0; started = null; update(); }, remaining);
    }
    update();
  }
  if (window.IntersectionObserver) {
    new IntersectionObserver(entries => {
      checkPager(entries.at(-1).isIntersecting);
    }).observe(pager);
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  window.addEventListener('pageshow', () => resume());
  window.addEventListener('pagehide', pause);
  document.addEventListener('visibilitychange', () => resume());
  resume();
})();
