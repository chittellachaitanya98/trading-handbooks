(() => {
  'use strict';
  const { animate, roll, reduced } = window.BookMotion;
  const one = (root, selector) => root.querySelector(selector);
  const all = (root, selector) => Array.from(root.querySelectorAll(selector));
  const price = n => n.toLocaleString('en-US');
  function setupDeck(root) {
    const reviewing = root.closest('.review');
    const cards = all(root, '.flashcard');
    const [prev, next] = all(root, '.controls button');
    let current = 0;
    const resets = new Map();
    const announcement = one(root, ':scope > [aria-live]');
    const counter = one(root, '.controls span');
    const name = document.createElement('span');
    name.className = 'visually-hidden';
    function select(index) {
      if (!cards[index]) return;
      const moveFocus = cards[current].contains(document.activeElement);
      announcement.textContent = '';
      resets.get(cards[current])();
      current = index;
      cards.forEach((card, i) => { card.hidden = index !== i; });
      prev.setAttribute('aria-disabled', index === 0);
      next.setAttribute('aria-disabled', index === cards.length - 1);
      name.textContent = ' · ' + one(cards[index], 'h3').textContent;
      counter.replaceChildren((index + 1) + ' / ' + cards.length, name);
      if (moveFocus) one(cards[index], '.flip').focus();
    }
    function prepare(card) {
      if (resets.has(card)) return;
      const faces = one(card, '.faces');
      const button = one(card, '.flip');
      const number = one(card, '.takeaway strong');
      const value = number?.textContent || '';
      // Capture the original number before the takeaway animation starts.
      const answer = all(card, '.back-face p, .takeaway strong, .takeaway span')
        .map(node => node.textContent).join(' ');
      let flipped = false, rotation = 0, animation;
      function rotate(angle) {
        rotation = angle;
        faces.style.transform = 'rotateY(' + angle + 'deg)';
      }
      function flip(toBack, instant = false) {
        flipped = toBack;
        const target = flipped ? 180 : 0;
        animation?.stop();
        one(card, '.front').setAttribute('aria-hidden', flipped);
        one(card, '.back-face').setAttribute('aria-hidden', !flipped);
        button.textContent = flipped ? 'Show question' : 'Show answer';
        if (!instant) announcement.textContent = flipped ? answer : one(card, '.front p').textContent;
        if (instant || reduced.matches || !window.Motion) rotate(target);
        else animation = animate(rotation, target, { onUpdate: rotate, onComplete: () => rotate(target) });
        if (flipped && /^\d[\d,]*$/.test(value)) {
          roll(number, 0, Number(value.replaceAll(',', '')), n => price(Math.round(n)), value);
        }
      }
      const reset = () => flip(false, true);
      resets.set(card, reset);
      reset();
      button.hidden = false;
      // Native button activation bubbles here for Enter and Space as well.
      card.addEventListener('click', event => {
        if (window.getSelection()?.toString() && (event.detail || event.target !== button)) return;
        flip(!flipped);
      });
    }
    root.classList.add('interactive');
    if (reviewing) return setupReview(reviewing, cards, prepare, resets, announcement);
    cards.forEach(prepare);
    one(root, '.controls').hidden = false;
    prev.addEventListener('click', () => select(current - 1));
    next.addEventListener('click', () => select(current + 1));
    root.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.altKey || event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      select(current + (event.key === 'ArrowLeft' ? -1 : 1));
    });
    select(0);
  }

  // Calendar days keep tomorrow's queue stable across daylight saving changes.
  function day(offset = 0) {
    const now = new Date();
    return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + offset) / 86400000;
  }
  function setupReview(root, cards, prepare, resets, announcement) {
    const { read, write, reviewKey } = window.Handbooks;
    const data = JSON.parse(one(root, '#review-data').textContent);
    const filter = one(root, 'select');
    const link = one(root, '.source-link');
    const done = one(root, '.done');
    const deck = one(root, '.deck');
    const intervals = [0, 1, 3, 7, 16];
    let queue, current, loadedDay, midnight;
    cards.forEach(card => { card.hidden = true; });
    for (const el of all(root, '.review-tools, .ratings, .key-help, .source-link')) el.hidden = false;
    function show(focus = false) {
      if (current) {
        resets.get(current)();
        current.hidden = true;
      }
      one(root, '.due').textContent = queue.length + ' due today';
      done.hidden = queue.length !== 0;
      deck.hidden = !done.hidden;
      current = cards[queue[0]];
      if (!current) {
        announcement.textContent = '';
        if (focus) done.focus();
        return;
      }
      const card = data[queue[0]];
      link.href = card.href;
      link.textContent = card.chapterTitle;
      prepare(current);
      current.hidden = false;
      if (focus) one(current, '.flip').focus({ preventScroll: true });
      announcement.textContent = card.question;
    }
    function load() {
      const state = read(reviewKey);
      let migrated = false;
      for (const { id, legacyId } of data) {
        if (!legacyId || !state[legacyId]) continue;
        state[id] ??= state[legacyId];
        delete state[legacyId];
        migrated = true;
      }
      if (migrated) write(reviewKey, state);
      const today = loadedDay = day();
      queue = data.flatMap(({ id, book }, i) => (
        (!filter.value || book === filter.value) && (state[id]?.due ?? 0) <= today ? [i] : []
      ));
      show();
      clearTimeout(midnight);
      const now = new Date();
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      midnight = setTimeout(load, next - now);
    }
    function rate(got) {
      if (!current) return;
      const i = queue.shift();
      const { id } = data[i];
      const state = read(reviewKey);
      const box = got ? Math.min(5, (state[id]?.box ?? 1) + 1) : 1;
      state[id] = { box, due: day(intervals[box - 1]) };
      write(reviewKey, state);
      if (!got) queue.push(i);
      show(true);
    }
    one(root, '.again').addEventListener('click', () => rate(false));
    one(root, '.got').addEventListener('click', () => rate(true));
    filter.addEventListener('change', load);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && day() !== loadedDay) load();
    });
    window.addEventListener('storage', event => { if (event.key === reviewKey || !event.key) load(); });
    window.addEventListener('pageshow', event => { if (event.persisted) load(); });
    document.addEventListener('keydown', event => {
      if (!current || event.altKey || event.ctrlKey || event.metaKey || event.repeat ||
          document.querySelector('dialog[open]') || event.target.closest('input,select,textarea')) return;
      if (![' ', '1', '2'].includes(event.key)) return;
      if (event.key === ' ' && event.target.closest('button:not(.flip), a')) return;
      event.preventDefault();
      if (event.key === ' ') one(current, '.flip').click();
      else rate(event.key === '2');
    });
    load();
  }
  const deck = document.querySelector('.deck');
  if (deck) setupDeck(deck);
})();
