(() => {
  'use strict';
  const { animate, roll, reduced } = window.BookMotion;
  const one = (root, selector) => root.querySelector(selector);
  const all = (root, selector) => Array.from(root.querySelectorAll(selector));
  const ink = 'var(--ink)', secondary = 'var(--ink-2)', accent = 'var(--cobalt)';
  const price = n => n.toLocaleString('en-US');
  const chart = (width, height) => SVG().viewbox(0, 0, width, height).attr('aria-hidden', 'true');
  function label(parent, text, x, y, fill = ink, anchor = 'middle', size = 15) {
    return parent.plain(text).attr({ x, y, fill, 'font-size': size, 'text-anchor': anchor });
  }

  // Finish interrupted drawings on the same element before starting the next one.
  const runners = new Map();
  function morph(element, attrs, duration = 420) {
    runners.get(element)?.finish();
    if (reduced.matches) return element.attr(attrs);
    const runner = element.animate(duration, 0, 'now').ease('>').attr(attrs);
    runners.set(element, runner);
    runner.after(() => runners.delete(element));
  }
  reduced.addEventListener('change', () => {
    if (reduced.matches) for (const runner of runners.values()) runner.finish();
  });

  function candleStage(diagram, { o, h, l, c }) {
    const y = value => 35 + 245 * (h - value) / (h - l);
    const draw = chart(300, 350).addTo(diagram);
    const axis = 90, x = 186, half = 45;
    const between = (a, b, fraction) => y(a + (b - a) * fraction);
    draw.line(axis, 20, axis, 296).stroke({ color: secondary, width: 1 });
    for (const [key, value, offset] of [['H', h, -1], ['C', c, 6], ['O', o, 6], ['L', l, 5]]) {
      draw.line(axis, y(value), 285, y(value)).attr({ stroke: 'var(--line)', 'stroke-dasharray': '4 4' });
      draw.line(axis - 5, y(value), axis + 4, y(value)).stroke(secondary);
      label(draw, key + ' ' + price(value), axis - 10, y(value) + offset, ink, 'end', 14);
    }
    const layer = draw.group();
    function trace(path, active) {
      const line = layer.path(path).fill('none').stroke({ color: secondary, width: 1.25, linecap: 'round' }).opacity(.55);
      if (!active || reduced.matches) return;
      // A deep link can draw before the fallback list has been replaced.
      line.attr({ pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
      morph(line, { 'stroke-dashoffset': 0 }, 560);
    }
    function paint(step, number) {
      layer.clear();
      const phase = step.dataset.focus;
      const close = phase === 'close' || phase === 'read';
      if (phase === 'read') {
        const zone = layer.group();
        zone.rect(194, 26).move(axis + 1, y(l)).radius(5).fill('var(--cobalt-soft)');
        label(zone, 'support', 188, y(l) + 18, accent);
        morph(zone.opacity(0), { opacity: 1 });
      }
      if (phase !== 'open') {
        trace(`M${x-half} ${y(o)} H108 L119 ${between(o,l,.3)} L137 ${between(o,l,.44)} L151 ${between(o,l,.7)} L${x} ${y(l)}`, phase === 'low');
        const wick = layer.line(x, y(o), x, phase === 'low' ? y(o) : y(l)).stroke({ color: accent, width: 3 });
        if (phase === 'low') morph(wick, { y2: y(l) }, 540);
      }
      layer.line(x, y(h), x, y(o)).stroke({ color: accent, width: 3 }).opacity(close ? 1 : .32);
      layer.line(x - half, y(o), x + half, y(o)).stroke({ color: accent, width: 3 });
      if (close) {
        trace(`M${x} ${y(l)} L218 ${between(l,c,.32)} L231 ${between(l,c,.58)} L249 ${between(l,c,.78)} L271 ${y(c)}`, phase === 'close');
        const height = Math.max(2, Math.abs(y(o) - y(c)));
        const top = Math.min(y(o), y(c));
        const body = layer.rect(2 * half, height).move(x - half, top).radius(3).fill(accent);
        if (phase === 'close') morph(body.height(0).y(y(o)), { y: top, height });
      }
      const chip = layer.group().addClass('phase-chip');
      chip.rect(150, 32).move(75, 313).radius(16).fill(accent);
      label(chip, number + ' · ' + one(step, 'strong').textContent, 150, 334, 'var(--card)');
      animate(chip.node, { scale: [.9, 1], opacity: [0, 1] });
    }
    return paint;
  }

  function figureStage(diagram, steps) {
    // Snapshot the source before the scroll animation can change its styles.
    const figures = new Map();
    for (const { dataset } of steps) {
      for (const figure of [dataset.figure, JSON.parse(dataset.frame)?.flow]) {
        if (figure && !figures.has(figure)) figures.set(figure,
          document.querySelector('figure[data-fig="' + CSS.escape(figure) + '"]').cloneNode(true));
      }
    }
    return step => {
      const figure = figures.get(step.dataset.figure);
      const frame = JSON.parse(step.dataset.frame);
      if (!frame) {
        diagram.dataset.layout = figure.dataset.layout || '';
        diagram.replaceChildren(...all(figure, '.plate-art, .narrow-art').map(view => view.cloneNode(true)));
        return;
      }
      const panel = frame.panel
        ? all(figure, '.plot').find(plot => plot.firstElementChild.textContent === frame.panel)
        : one(figure, '.narrow-art') || figure;
      const svg = one(panel, 'svg').cloneNode(true);
      diagram.replaceChildren(svg);
      const drawing = SVG(svg);
      const animateMark = node => morph(SVG(node).opacity(0), { opacity: 1 }, 350);
      if (frame.flow) {
        const flow = one(figures.get(frame.flow), '.flow-steps').cloneNode(true);
        flow.children[frame.box - 1].classList.add('active');
        diagram.append(flow);
      }
      if (frame.levelKey) {
        const level = all(svg, '[data-level]').find(line => line.dataset.level === frame.levelKey);
        level.classList.add('active');
        animateMark(level);
      }
      if (frame.points) {
        const line = one(svg, 'polyline');
        const points = line.getAttribute('points').trim().split(/\s+/).slice(0, frame.points);
        const [x, y] = points.at(-1).split(',').map(Number);
        line.setAttribute('points', points.join(' '));
        if (frame.level === false) all(svg, ':scope > line').forEach(node => node.remove());
        for (const label of all(svg, ':scope > text')) {
          if (+label.getAttribute('x') > x && !frame.level) label.remove();
        }
        for (const badge of all(svg, 'circle')) {
          if (+badge.getAttribute('cx') > x) badge.parentNode.remove();
        }
        if (!frame.markers.length) {
          const dot = drawing.circle(18).center(x, y).fill(accent);
          animateMark(dot.node);
        }
        if (!reduced.matches) {
          const path = SVG(line).attr({ pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
          morph(path, { 'stroke-dashoffset': 0 }, 510);
        }
      }
      if (frame.candles) {
        const candles = all(svg, 'g > rect').map(rect => rect.parentNode);
        candles.slice(frame.candles).forEach(node => node.remove());
        const last = candles[frame.candles - 1];
        animateMark(last);
        // The pools plate has unnumbered rings at the two wick tips.
        for (const ring of all(svg, ':scope > circle')) {
          if (+ring.getAttribute('cx') > +one(last, 'line').getAttribute('x1')) ring.remove();
        }
      }
      for (const circle of all(svg, 'circle')) {
        const group = circle.parentNode;
        const text = one(group, 'text');
        if (!text) continue;
        if (frame.markers?.includes(text.textContent)) {
          SVG(circle).fill(accent);
          SVG(text).fill('var(--card)');
          animateMark(group);
        } else if (frame.candles) group.remove();
      }
    };
  }

  function setupLesson(root) {
    const steps = all(root, '.steps li');
    const dots = all(root, '.timeline button');
    const hashes = steps.map(step => '#' + step.id);
    const back = one(root, '.back'), next = one(root, '.next');
    const diagram = one(root, '.diagram');
    diagram.setAttribute('role', 'img');
    const paint = root.dataset.type === 'ohlc'
      ? candleStage(diagram, JSON.parse(root.dataset.stage)) : figureStage(diagram, steps);
    let current;
    function show(index, push = false) {
      if (!steps[index] || index === current) return;
      const step = steps[index];
      current = index;
      paint(step, index + 1);
      diagram.setAttribute('aria-label', [one(root, 'h2').textContent, 'Step ' + dots[index].textContent,
        one(step, 'strong').textContent, ...all(step, 'p').map(p => p.textContent)].join(' '));
      const panel = JSON.parse(step.dataset.frame)?.panel;
      one(root, '.step-panel .label').textContent = panel
        ? panel + ' · ' + dots[index].textContent
        : 'Step ' + (index + 1) + ' / ' + steps.length;
      one(root, '.step-panel h3').textContent = one(step, 'strong').textContent;
      one(root, '.explanation').replaceChildren(...all(step, 'p').map(p => p.cloneNode(true)));
      back.setAttribute('aria-disabled', index === 0);
      next.setAttribute('aria-disabled', index === steps.length - 1);
      dots.forEach((dot, i) => {
        dot.tabIndex = i === index ? 0 : -1;
        if (i === index) dot.setAttribute('aria-current', 'step');
        else dot.removeAttribute('aria-current');
        dot.classList.toggle('passed', i < index);
      });
      if (push) history.replaceState(null, '', hashes[index]);
    }
    show(Math.max(0, hashes.indexOf(location.hash)));
    // Move the fragment targets to the top of the enhanced panel.
    for (const step of steps) {
      const anchor = document.createElement('span');
      anchor.id = step.id;
      step.removeAttribute('id');
      root.prepend(anchor);
    }
    one(root, '.steps').hidden = true;
    one(root, '.walkthrough').hidden = false;
    back.addEventListener('click', () => show(current - 1, true));
    next.addEventListener('click', () => show(current + 1, true));
    dots.forEach((dot, i) => dot.addEventListener('click', () => show(i, true)));
    root.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.altKey || event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      show(current + (event.key === 'ArrowLeft' ? -1 : 1), true);
      if (event.target.closest('.timeline')) dots[current].focus();
    });
    window.addEventListener('hashchange', () => { const i = hashes.indexOf(location.hash); if (i >= 0) show(i); });
  }

  function setupDeck(root) {
    const cards = all(root, '.flashcard');
    const [prev, next] = all(root, '.controls button');
    let current = 0;
    const resets = [];
    const announcement = one(root, ':scope > [aria-live]');
    const counter = one(root, '.controls span');
    const name = document.createElement('span');
    name.className = 'visually-hidden';
    function select(index) {
      if (!cards[index]) return;
      const moveFocus = cards[current].contains(document.activeElement);
      announcement.textContent = '';
      resets[current]();
      current = index;
      cards.forEach((card, i) => { card.hidden = index !== i; });
      prev.setAttribute('aria-disabled', index === 0);
      next.setAttribute('aria-disabled', index === cards.length - 1);
      name.textContent = ' · ' + one(cards[index], 'h3').textContent;
      counter.replaceChildren((index + 1) + ' / ' + cards.length, name);
      if (moveFocus) one(cards[index], '.flip').focus();
    }
    cards.forEach(card => {
      const faces = one(card, '.faces');
      const button = one(card, '.flip');
      const number = one(card, '.takeaway strong');
      const value = number?.textContent || '';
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
        if (!instant) announcement.textContent = one(card, flipped ? '.back-face p' : '.front p').textContent;
        if (instant || reduced.matches || !window.Motion) rotate(target);
        else animation = animate(rotation, target, { onUpdate: rotate, onComplete: () => rotate(target) });
        if (flipped && /^\d[\d,]*$/.test(value)) {
          roll(number, 0, Number(value.replaceAll(',', '')), n => price(Math.round(n)), value);
        }
      }
      const reset = () => flip(false, true);
      resets.push(reset);
      reset();
      button.hidden = false;
      // Native button activation bubbles here for Enter and Space as well.
      card.addEventListener('click', event => {
        if (window.getSelection()?.toString() && (event.detail || event.target !== button)) return;
        flip(!flipped);
      });
    });
    root.classList.add('interactive');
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

  function setupRR(controls) {
    const { rewardWidth, fmtPct, breakeven, readout } = window.RRMath;
    const buttons = all(controls, 'button');
    const multiples = buttons.map(button => Number(button.dataset.r));
    const output = document.getElementById('rr-readout');
    const riskFrame = document.getElementById('fig-rr');
    const rateFrame = document.getElementById('fig-be');
    const slider = document.createElement('input');
    Object.assign(slider, { type: 'range', min: 0, max: multiples.length - 1, step: 1 });
    slider.setAttribute('aria-label', controls.getAttribute('aria-label'));
    const bars = chart(400, 158);
    const rates = chart(400, 218);
    label(bars, 'Risk', 12, 54, secondary, 'start', 17);
    label(bars, 'Reward', 12, 108, secondary, 'start', 17);
    bars.rect(70, 34).move(88, 31).radius(6).fill(ink);
    label(bars, '$1', 123, 54, 'var(--card)', 'middle', 17);
    const reward = bars.rect(0, 34).move(88, 85).radius(6).fill(accent);
    const amount = label(bars, '', 110, 108, 'var(--card)', 'middle', 17);
    const ratio = label(bars, '', 388, 54, accent, 'end', 25);
    label(bars, 'Risk + fees must stay below reward', 12, 147, secondary, 'start', 17);
    for (const rate of [0, 25, 50]) {
      const y = 172 - rate * 2.5;
      rates.line(49, y, 395, y).stroke('var(--line)');
      label(rates, rate + '%', 40, y + 6, secondary, 'end', 17);
    }
    const columns = multiples.map((r, i) => {
      const x = 94 + i * 85;
      const height = breakeven(r) * 2.5;
      const top = 172 - height;
      rates.rect(44, height).move(x - 22, top).radius(5).fill(secondary);
      const highlight = rates.rect(44, 0).move(x - 22, 172).radius(5).fill(accent);
      const pct = label(rates, fmtPct(breakeven(r)), x, top - 10, ink, 'middle', 17);
      const multiple = label(rates, '1:' + r, x, 201, ink, 'middle', 17);
      return { highlight, height, pct, multiple };
    });
    let previous;
    function update(index) {
      const r = multiples[index];
      if (previous === r) return;
      slider.value = index;
      slider.setAttribute('aria-valuetext', '1:' + r);
      output.textContent = readout(r);
      riskFrame.setAttribute('aria-label', '1:' + r + ', Risk $1, Reward $' + r);
      ratio.node.textContent = '1:' + r;
      amount.node.textContent = '$' + r;
      const width = rewardWidth(r);
      if (previous) {
        morph(reward, { width });
        morph(amount, { x: 88 + width / 2 });
      } else {
        reward.width(width);
        amount.attr('x', 88 + width / 2);
      }
      columns.forEach(({ highlight, height, pct, multiple }, i) => {
        const selected = i === index;
        buttons[i].setAttribute('aria-pressed', selected);
        pct.fill(selected ? accent : ink);
        multiple.fill(selected ? accent : ink);
        const h = selected ? height : 0;
        const attrs = { height: h, y: 172 - h };
        if (previous) morph(highlight, attrs);
        else highlight.attr(attrs);
        if (selected || multiples[i] === previous) {
          const rate = breakeven(multiples[i]);
          roll(pct.node, rate, rate, fmtPct);
        }
      });
      previous = r;
    }
    update(Math.max(0, buttons.findIndex(b => b.getAttribute('aria-pressed') === 'true')));
    bars.addTo(riskFrame);
    rates.addTo(rateFrame);
    rateFrame.setAttribute('aria-label', rateFrame.getAttribute('aria-label') + ' ' +
      multiples.map(r => '1:' + r + ' ' + fmtPct(breakeven(r))).join(', '));
    for (const frame of [riskFrame, rateFrame]) {
      for (const variant of all(frame, '.variant')) variant.hidden = true;
      frame.classList.add('live');
    }
    output.setAttribute('aria-live', 'polite');
    slider.addEventListener('input', () => update(Number(slider.value)));
    buttons.forEach((button, index) => button.addEventListener('click', () => update(index)));
    controls.setAttribute('role', 'group');
    controls.before(slider);
    controls.closest('fieldset').classList.add('live');
  }


  const deck = document.querySelector('.deck');
  const rr = document.querySelector('.rr-controls');
  if (deck) setupDeck(deck);
  if (window.SVG) all(document, '.lesson').forEach(setupLesson);
  if (rr && window.SVG && window.RRMath) setupRR(rr);
})();
