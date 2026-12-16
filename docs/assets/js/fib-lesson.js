(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const INK = 'var(--ink)', INK2 = 'var(--ink-2)', COB = 'var(--cobalt)', LINE = 'var(--line)';
  function el(tag, attrs = {}, text) {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text != null) n.textContent = text;
    return n;
  }
  function draw(node, attrs, ms = 600) {
    if (reduced.matches || !node.getTotalLength) { Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v)); return; }
    const len = node.getTotalLength();
    node.setAttribute('stroke-dasharray', len);
    node.setAttribute('stroke-dashoffset', len);
    node.getBoundingClientRect();
    node.style.transition = 'stroke-dashoffset ' + ms + 'ms ease-out';
    node.setAttribute('stroke-dashoffset', 0);
    setTimeout(() => { node.style.transition = ''; node.removeAttribute('stroke-dasharray'); node.removeAttribute('stroke-dashoffset'); }, ms + 50);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  }
  function fade(node) {
    if (reduced.matches || !window.Motion) return;
    window.BookMotion?.animate(node, { opacity: [0, 1], scale: [.96, 1] });
  }

  // ---------- Try it: draw the afternoon fib ----------
  const lab = document.querySelector('[data-fib-lab]');
  if (lab) {
    // Keep the list usable until the lab approaches the viewport.
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      observer?.disconnect();
      setupLab(lab);
      window.removeEventListener('hashchange', jump);
    };
    const jump = () => { if (/^#fib-(?:step-[1-5]|lab)$/.test(location.hash)) start(); };
    const observer = window.IntersectionObserver && new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) start();
    }, { rootMargin: '600px' });
    if (observer) {
      observer.observe(lab);
      window.addEventListener('hashchange', jump);
      jump();
    } else start();
  }

  function setupLab(root) {
    const data = JSON.parse(document.getElementById('fib-data').textContent);
    const steps = Array.from(root.querySelectorAll('.fib-steps li'));
    const ui = root.querySelector('.fib-ui');
    const box = root.querySelector('.fib-chart-box');
    const dots = Array.from(root.querySelectorAll('.timeline button'));
    const back = root.querySelector('.back'), next = root.querySelector('.next');
    const replay = root.querySelector('.fib-replay');
    const slider = replay.querySelector('input');
    const narrow = () => box.clientWidth < 560;
    const idx = t => data.candles.findIndex(c => c[0] === t);
    const iH = idx(data.high.t), iL = idx(data.low.t), iR = idx(data.rej.t);
    const after = data.candles.length - 1 - iL;
    slider.max = after;

    let svg, g, geo, fs = 12, current = -1, revealCount = after, timer = null;
    const hint = root.querySelector('.fib-panel .hint');

    function build() {
      const small = narrow();
      const bw = Math.max(280, box.clientWidth - 12);
      const W = small ? 420 : 960, H = small ? 600 : 580;
      const k = W / bw;           // keep text >= 12 px after scaling
      fs = Math.ceil(12.5 * Math.max(1, k));
      const L = small ? 66 : Math.round(84 * Math.max(1, k * 0.8)), R = small ? 404 : W - Math.round(220 * Math.max(1, k * 0.8)), T = 40;
      const B = small ? 420 : H - 44;
      const HH = small ? B + 5 * fs + 66 : H;
      const pmin = 43900, pmax = 46050;
      const y = p => B - (p - pmin) / (pmax - pmin) * (B - T);
      const n = data.candles.length, step = (R - L) / n;
      const x = i => L + (i + 0.5) * step;
      geo = { W, H, L, R, y, x, step, small };
      svg = el('svg', { viewBox: '0 0 ' + W + ' ' + HH, class: 'fib-chart', role: 'group' });
      svg.setAttribute('aria-label', 'Interactive afternoon fib chart. ' + steps[Math.max(0, current)].querySelector('strong').textContent);
      for (const p of [44000, 44500, 45000, 45500, 46000]) {
        svg.append(el('line', { x1: L, x2: R, y1: y(p), y2: y(p), stroke: LINE, 'stroke-width': 1 }));
        svg.append(el('text', { x: L - 6, y: y(p) + 4, fill: INK2, 'font-size': fs, 'text-anchor': 'end' }, fmt(p)));
      }
      data.candles.forEach((c, i) => {
        const hh = c[0].slice(11, 16);
        if (hh.endsWith(':00') && Number(c[0].slice(11, 13)) % 3 === 0) {
          svg.append(el('text', { x: x(i), y: B + fs + 10, fill: INK2, 'font-size': fs, 'text-anchor': 'middle' }, hh));
        }
      });
      g = { band: el('g', { class: 'gp' }), levels: el('g', { class: 'levels' }), candles: el('g', { class: 'candles' }), marks: el('g', { class: 'marks' }), fib: el('g', { class: 'fib' }), rej: el('g', { class: 'rej' }) };
      Object.values(g).forEach(v => svg.append(v));
      // golden pocket band
      g.band.append(el('rect', { x: L, y: y(data.gp[1]), width: R - L, height: y(data.gp[0]) - y(data.gp[1]), fill: 'var(--cobalt-soft)' }));
      data.levels.forEach(lv => {
        const gp = lv.price === data.gp[0] || lv.price === data.gp[1];
        const grp = el('g', { class: 'lvl', 'data-price': lv.price });
        grp.append(el('line', { x1: L, x2: R, y1: y(lv.price), y2: y(lv.price), stroke: gp ? COB : INK2, 'stroke-width': gp ? 1.4 : 1, 'stroke-dasharray': gp ? '' : '4 4' }));
        const dy = lv.price === data.gp[1] ? -4 : lv.price === data.gp[0] ? fs + 1 : 5;
        if (!small) grp.append(el('text', { x: R + 8, y: y(lv.price) + dy, fill: gp ? COB : INK, 'font-size': fs, 'font-weight': gp ? 700 : 500 }, lv.label));
        g.levels.append(grp);
      });
      if (!small) g.levels.append(el('text', { x: R - 8, y: y(data.gp[0]) + fs + 10, fill: COB, 'font-size': fs, 'font-weight': 700, 'text-anchor': 'end' }, 'golden pocket'));
      if (small) {
        const yy = B + 3 * fs + 32;
        svg.append(el('text', { x: 36, y: yy - fs - 8, fill: COB, 'font-size': fs, 'font-weight': 700 }, 'golden pocket'));
        const order = [5, 4, 3, 2, 1, 0].map(i => data.levels[i]);
        order.forEach((lv, kk) => {
          const col = Math.floor(kk / 3), rown = kk % 3; const gp = data.gp.includes(lv.price);
          const t = el('text', { x: 36 + col * 190, y: yy + rown * (fs + 9), fill: gp ? COB : INK, 'font-size': fs, 'font-weight': gp ? 700 : 500, class: 'lvl-key', 'data-price': lv.price }, lv.label);
          svg.append(t);
        });
      }
      for (const p of [data.high.p, data.low.p]) g.levels.append(el('line', { x1: L, x2: R, y1: y(p), y2: y(p), stroke: INK, 'stroke-width': 1, class: 'anchor-line' }));
      // candles
      const w = Math.max(2, step * 0.62);
      data.candles.forEach((c, i) => {
        const up = c[4] >= c[1];
        const col = up ? COB : INK;
        const grp = el('g', { class: 'candle', 'data-i': i });
        grp.append(el('line', { x1: x(i), x2: x(i), y1: y(c[2]), y2: y(c[3]), stroke: col, 'stroke-width': 1 }));
        const top = y(Math.max(c[1], c[4])), bot = y(Math.min(c[1], c[4]));
        grp.append(el('rect', { x: x(i) - w / 2, y: top, width: w, height: Math.max(1, bot - top), fill: col }));
        const t = el('title', {}, c[0].slice(5) + ' ET · O ' + fmt(c[1]) + ' H ' + fmt(c[2]) + ' L ' + fmt(c[3]) + ' C ' + fmt(c[4]));
        grp.append(t);
        g.candles.append(grp);
      });
      // anchors
      for (const [i, p, label, dy] of [[iH, data.high.p, '45,850', -10], [iL, data.low.p, '44,100', 20]]) {
        const a = el('g', { class: 'anchor', 'data-anchor': p });
        a.append(el('circle', { cx: x(i), cy: y(p), r: 16, fill: 'transparent' }));
        a.append(el('circle', { cx: x(i), cy: y(p), r: 7, fill: 'var(--card)', stroke: COB, 'stroke-width': 2.2, class: 'ring' }));
        a.append(el('text', { x: x(i) + 12, y: y(p) + dy, fill: INK, 'font-size': fs, 'font-weight': 700 }, label));
        g.marks.append(a);
      }
      box.replaceChildren(svg);
      bindDrag();
      paint(true);
    }

    function setCandles(count) {
      // count = number of candles shown after the low (steps 1-4 show all)
      Array.from(g.candles.children).forEach(c => {
        const i = Number(c.dataset.i);
        c.style.opacity = current >= 4 && i > iL + count ? 0.08 : 1;
      });
    }

    function paint(rebuild) {
      const s = current;
      g.marks.querySelectorAll('.anchor').forEach(a => {
        const active = s <= 1 && Number(a.dataset.anchor) === data.high.p;
        a.classList.toggle('armed', active && s === 1);
        if (active) {
          a.setAttribute('role', 'button');
          a.setAttribute('tabindex', '0');
          a.setAttribute('aria-label', 'Draw the fib from ' + fmt(data.high.p) + ' to ' + fmt(data.low.p));
        } else {
          if (document.activeElement === a) next.focus({ preventScroll: true });
          a.removeAttribute('role');
          a.removeAttribute('tabindex');
          a.removeAttribute('aria-label');
        }
      });
      g.fib.replaceChildren();
      if (s >= 2) {
        const line = el('line', { x1: geo.x(iH), y1: geo.y(data.high.p), x2: geo.x(iL), y2: geo.y(data.low.p), stroke: COB, 'stroke-width': 1.8, 'stroke-dasharray': '6 5' });
        g.fib.append(line);
        if (!rebuild && s === 2) draw(line, {}, 700);
      }
      const showLevels = s >= 2;
      Array.from(g.levels.children).concat(Array.from(svg.querySelectorAll('.lvl-key')), Array.from(svg.querySelectorAll('text')).filter(t => t.textContent === 'golden pocket')).forEach((n, k) => {
        n.style.opacity = showLevels ? 1 : 0;
        if (showLevels && !rebuild && s === 2 && window.Motion && !reduced.matches) window.BookMotion?.animate(n, { opacity: [0, 1] }, { delay: k * 0.08 });
      });
      g.band.style.opacity = s >= 3 ? 1 : 0;
      if (s >= 3 && !rebuild) fade(g.band);
      g.rej.replaceChildren();
      if (s >= 4 && revealCount > iR - iL) {
        g.rej.append(el('circle', { cx: geo.x(iR), cy: geo.y(data.rej.p), r: 8, fill: 'none', stroke: COB, 'stroke-width': 2 }));
        g.rej.append(el('text', { x: geo.x(iR) - 12, y: geo.y(data.rej.p) - 14, fill: COB, 'font-size': fs, 'font-weight': 700, 'text-anchor': 'end' }, '45,222'));
        if (!rebuild) fade(g.rej);
      }
      setCandles(s >= 4 ? revealCount : after);
      replay.hidden = s !== 4;
      slider.value = revealCount;
    }

    function alignChart() {
      const top = document.querySelector('.running-head').getBoundingClientRect().height;
      root.style.setProperty('--fib-offset', (top + 12) + 'px');
      box.scrollIntoView({ block: 'start' });
    }

    function show(i, push) {
      i = Math.max(0, Math.min(steps.length - 1, i));
      if (i === current) return;
      const prev = current;
      current = i;
      drag = null;
      if (i === 4 && prev !== 4) revealCount = after;
      stopReplay();
      const li = steps[i];
      root.querySelector('.fib-panel .label').textContent = 'Step ' + (i + 1) + ' of ' + steps.length;
      root.querySelector('.fib-panel h4').textContent = li.querySelector('strong').textContent;
      root.querySelector('.fib-panel .line').textContent = li.querySelectorAll('p')[0].textContent;
      root.querySelector('.fib-panel .note').textContent = li.querySelectorAll('p')[1].textContent;
      hint.classList.remove('retry');
      hint.textContent = li.querySelector('.hint').textContent;
      back.setAttribute('aria-disabled', i === 0); next.setAttribute('aria-disabled', i === steps.length - 1);
      dots.forEach((d, k) => { if (k === i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); d.tabIndex = k === i ? 0 : -1; d.classList.toggle('passed', k < i); });
      if (svg) { svg.setAttribute('aria-label', 'Interactive afternoon fib chart. ' + li.querySelector('strong').textContent); paint(false); }
      if (push) {
        history.replaceState(null, '', '#fib-step-' + (i + 1));
        if (narrow() && !drag) alignChart();
      }
    }

    function stopReplay() { if (timer) { clearInterval(timer); timer = null; } }
    function play() {
      stopReplay();
      if (reduced.matches) { revealCount = after; paint(true); return; }
      revealCount = 0; paint(true);
      timer = setInterval(() => { revealCount++; paint(true); if (revealCount >= after) stopReplay(); }, 260);
    }

    // A downtrend starts at the high. Keep the low available as the drop target.
    let drag = null;
    function startAtHigh(anchor) {
      if (current < 1) { show(1, false); history.replaceState(null, '', '#fib-step-2'); }
      const high = Number(anchor.dataset.anchor) === data.high.p;
      hint.classList.toggle('retry', !high);
      if (!high) hint.textContent = steps[1].querySelector('.hint').textContent;
      return high;
    }
    function svgPoint(ev) {
      const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
      return pt.matrixTransform(svg.getScreenCTM().inverse());
    }
    function bindDrag() {
      g.marks.querySelectorAll('.anchor').forEach(a => {
        a.addEventListener('pointerdown', ev => {
          if (current > 1 || drag || !startAtHigh(a)) return;
          ev.preventDefault();
          a.setPointerCapture?.(ev.pointerId);
          const p = svgPoint(ev);
          drag = { pointerId: ev.pointerId, line: el('line', { x1: p.x, y1: p.y, x2: p.x, y2: p.y, stroke: COB, 'stroke-width': 1.8, 'stroke-dasharray': '6 5' }) };
          g.fib.replaceChildren(drag.line);
        });
        a.addEventListener('keydown', ev => {
          if (a.hasAttribute('tabindex') && (ev.key === 'Enter' || ev.key === ' ')) {
            ev.preventDefault();
            show(2, true);
          }
        });
      });
      svg.addEventListener('pointermove', ev => { if (drag?.pointerId !== ev.pointerId) return; const p = svgPoint(ev); drag.line.setAttribute('x2', p.x); drag.line.setAttribute('y2', p.y); });
      const end = ev => {
        if (drag?.pointerId !== ev.pointerId) return;
        const p = svgPoint(ev);
        const hit = Math.hypot(p.x - geo.x(iL), p.y - geo.y(data.low.p)) < 34;
        drag = null;
        if (hit) show(2, true);
        else g.fib.replaceChildren();
      };
      svg.addEventListener('pointerup', end);
      svg.addEventListener('pointercancel', ev => {
        if (drag?.pointerId !== ev.pointerId) return;
        drag = null;
        g.fib.replaceChildren();
      });
    }

    back.addEventListener('click', () => show(current - 1, true));
    next.addEventListener('click', () => show(current + 1, true));
    dots.forEach((d, k) => d.addEventListener('click', () => show(k, true)));
    replay.querySelector('.replay').addEventListener('click', play);
    slider.addEventListener('input', () => { stopReplay(); revealCount = Number(slider.value); paint(true); });
    root.addEventListener('keydown', ev => {
      if (!['ArrowLeft', 'ArrowRight'].includes(ev.key) || ev.target.matches('input') || ev.altKey || ev.metaKey || ev.ctrlKey) return;
      ev.preventDefault();
      const k = current + (ev.key === 'ArrowLeft' ? -1 : 1);
      show(k, true); dots[current]?.focus({ preventScroll: true });
    });
    window.addEventListener('hashchange', () => { const m = /^#fib-step-(\d)$/.exec(location.hash); if (m) { show(Number(m[1]) - 1, false); alignChart(); } });

    // Keep native fragment navigation working when the step list is hidden.
    for (const step of steps) {
      const target = document.createElement('span');
      target.id = step.id;
      step.removeAttribute('id');
      ui.prepend(target);
    }
    root.querySelector('.fib-steps').hidden = true;
    ui.hidden = false;
    root.classList.add('live');
    const m = /^#fib-step-(\d)$/.exec(location.hash);
    current = -1;
    show(m ? Number(m[1]) - 1 : 0, false);
    build();
    if (m) {
      alignChart();
      document.fonts.ready.then(() => { if (location.hash === m[0]) alignChart(); });
    }
    let lastW = box.clientWidth;
    new ResizeObserver(() => { if (Math.abs(box.clientWidth - lastW) > 8) { lastW = box.clientWidth; build(); } }).observe(box);
  }

  // ---------- Bounce-size comparison toggle ----------
  const fig = document.querySelector('[data-fib-bounce]');
  if (fig && lab) setupBounce(fig);
  function setupBounce(fig) {
    const data = JSON.parse(document.getElementById('fib-data').textContent);
    const toggle = fig.querySelector('.fib-toggle'), readout = fig.querySelector('.fib-readout');
    const initial = fig.querySelector('.plate-art').cloneNode(true);
    initial.classList.add('print-only');
    window.addEventListener('beforeprint', () => fig.prepend(initial));
    window.addEventListener('afterprint', () => initial.remove());
    toggle.hidden = false;
    toggle.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      const view = b.dataset.view;
      toggle.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      fig.querySelectorAll('svg.fib-chart').forEach(svg => paintBounce(svg, view, data));
    });
    fig.querySelectorAll('svg.fib-chart').forEach(svg => {
      svg.setAttribute('role', 'group');
      svg.querySelectorAll('rect[rx="6"]').forEach((r, k) => {
        r.setAttribute('tabindex', '0'); r.setAttribute('role', 'img');
        const d = data.bounce[k % 3];
        const label = d.name + ' · ' + d.retLabel + ' · ' + d.mean;
        r.setAttribute('aria-label', label);
        const say = () => { readout.hidden = false; readout.textContent = label; };
        r.addEventListener('pointerenter', say); r.addEventListener('focus', say); r.addEventListener('click', say);
      });
    });
  }
  function paintBounce(svg, view, data) {
    const rects = Array.from(svg.querySelectorAll('rect[rx="6"]'));
    if (!rects.length) return;
    // baseline is the x-axis line y
    const axis = svg.querySelector('line');
    const baseY = Number(axis.getAttribute('y1'));
    const maxh = baseY - (svg.viewBox.baseVal.width === 420 ? 100 : 70);
    const lo = 45000, hi = 46300;
    rects.forEach((r, k) => {
      const d = data.bounce[k];
      const frac = view === 'ret' ? d.ret / 100 : (d.peak - lo) / (hi - lo);
      const h = Math.max(4, maxh * frac);
      r.setAttribute('y', baseY - h); r.setAttribute('height', h);
    });
    // value labels are the bold texts above bars
    const labels = Array.from(svg.querySelectorAll('text')).filter(t => t.getAttribute('font-weight') === '800');
    labels.forEach((t, k) => {
      const d = data.bounce[k];
      const frac = view === 'ret' ? d.ret / 100 : (d.peak - lo) / (hi - lo);
      t.textContent = view === 'ret' ? d.retLabel : fmt(d.peak);
      t.setAttribute('y', baseY - Math.max(4, maxh * frac) - 14);
    });
    const poly = svg.querySelector('polyline');
    if (poly) {
      const pts = rects.map((r, k) => {
        const d = data.bounce[k];
        const frac = view === 'ret' ? d.ret / 100 : (d.peak - lo) / (hi - lo);
        return (Number(r.getAttribute('x')) + Number(r.getAttribute('width')) + 6).toFixed(1) + ',' + (baseY - Math.max(4, maxh * frac)).toFixed(1);
      });
      poly.setAttribute('points', pts.join(' '));
    }
    const heads = Array.from(svg.querySelectorAll('text')).filter(t => /^(Retracement of each bounce|Bounce peak price|Lower highs)/.test(t.textContent));
    if (heads.length === 1) heads[0].textContent = view === 'ret' ? 'Retracement of each bounce · lower highs: 46,150, then 45,850, then 45,222' : 'Bounce peak price · lower highs: 46,150, then 45,850, then 45,222';
    else if (heads.length === 2) heads[0].textContent = view === 'ret' ? 'Retracement of each bounce' : 'Bounce peak price';
  }
})();
