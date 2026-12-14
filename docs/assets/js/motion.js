(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const spring = { type: 'spring', stiffness: 300, damping: 22 };
  const playing = new Set();
  function animate(target, keyframes, options = {}) {
    if (reduced.matches || !window.Motion) return;
    const animation = Motion.animate(target, keyframes, { ...spring, ...options });
    playing.add(animation);
    animation.then(() => playing.delete(animation));
    return animation;
  }

  function reveal(elements) {
    if (!window.Motion || reduced.matches || !elements.length) return;
    animate(Array.from(elements), { scale: [.96, 1], opacity: [0, 1] }, { delay: Motion.stagger(.05) });
  }

  function observe() {
    if (!window.Motion || reduced.matches) return;
    const groups = document.querySelectorAll('.title-page, .contents-page, .toc-column, .opener, .study, .pc, .quiz, .pager, .remember, .glossary dl');
    Motion.inView(groups, ({ target }) => {
      if (target.matches('.title-page,.toc-column,.opener,.pager,.glossary dl')) reveal(target.children);
      else if (target.matches('.contents-page')) reveal(target.querySelectorAll(':scope > :is(h1,h2,.actions)'));
      else if (target.matches('.quiz')) reveal(target.querySelectorAll('header,.prompt,.options button'));
      else reveal([target]);
    });
  }

  const rolls = new Map();
  function roll(node, from, to, format, finalText = format(to)) {
    rolls.get(node)?.stop();
    rolls.delete(node);
    if (reduced.matches || !window.Motion || from === to) {
      node.textContent = finalText;
      return;
    }
    node.textContent = format(from);
    const animation = animate(from, to, {
      type: 'tween', ease: 'easeOut', duration: .48,
      onUpdate: value => { node.textContent = format(value); },
      onComplete: () => {
        node.textContent = finalText;
        rolls.delete(node);
      },
    });
    rolls.set(node, animation);
  }

  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      for (const animation of playing) animation.complete();
      playing.clear();
    }
  });
  window.BookMotion = { reduced, animate, reveal, observe, roll };
})();
