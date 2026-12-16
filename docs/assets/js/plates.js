// Enhance only the visible version of each source plate. The markup is the final frame.
(() => {
  'use strict';
  const { reduced } = window.BookMotion;
  if (reduced.matches || !window.SVG || !window.IntersectionObserver) return;

  const running = new Set();
  function tween(node, ms, delay, paint, restore) {
    const runner = SVG(node).animate(ms, delay, 'now').during(t => {
      paint(1 - (1 - t) ** 3);
    });
    running.add(runner);
    runner.after(() => {
      restore();
      running.delete(runner);
    });
    paint(0);
  }

  function trace(node, delay, duration = 600) {
    const keys = ['pathLength', 'stroke-dasharray', 'stroke-dashoffset'];
    const original = keys.map(key => node.getAttribute(key));
    node.setAttribute('pathLength', '1');
    node.setAttribute('stroke-dasharray', '1 1');
    tween(node, duration, delay, t => node.setAttribute('stroke-dashoffset', 1 - t), () => {
      keys.forEach((key, i) => original[i] === null
        ? node.removeAttribute(key) : node.setAttribute(key, original[i]));
    });
  }

  function appear(node, delay, candle = false) {
    const style = node.style;
    const original = style.cssText;
    style.transformBox = 'fill-box';
    style.transformOrigin = 'center';
    tween(node, 375, delay, t => {
      style.opacity = t;
      style.scale = candle ? '1 ' + t : String(.96 + .04 * t);
    }, () => { style.cssText = original; });
  }

  function draw(root) {
    const candle = root.closest('[data-layout="anatomy"], [data-layout="stories"]');
    const marks = root.querySelectorAll('path, line, polyline, rect, circle, polygon, ellipse, text');
    const interval = Math.min(42, 440 / marks.length);
    marks.forEach((node, i) => {
      if (node.closest('defs, clipPath, mask')) return;
      if (candle && node === root.querySelector('line')) trace(node, 0, 340);
      else if (candle && node.matches('rect')) appear(node, 340, true);
      else if (node.matches('line, polyline, path[stroke]')) trace(node, i * interval);
      else appear(node, i * interval);
    });
  }

  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || reduced.matches) continue;
      observer.unobserve(target);
      draw(target);
    }
  });
  for (const svg of document.querySelectorAll('.prose figure svg')) {
    if (svg.closest('.variant[hidden]')) continue;
    if (svg.closest('.plate-art') && svg.closest('[data-layout="anatomy"], [data-layout="stories"]')) {
      for (const group of svg.querySelectorAll(':scope > g')) observer.observe(group);
    } else observer.observe(svg);
  }
  function finish() {
    for (const runner of running) runner.finish();
  }
  window.addEventListener('beforeprint', finish);
  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    observer.disconnect();
    finish();
  });
})();
