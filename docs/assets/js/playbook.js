// Both the static build and SVG.js use these coordinates from playbook.html.
// Read the label strings in source order, including the spaces in the OI grid.
(() => {
  'use strict';
  const ink = 'var(--ink)', muted = 'var(--ink-2)', paper = 'var(--card)';
  const mark = 'var(--cobalt)', rule = 'var(--line)', fill = 'var(--line-soft)';
  const soft = 'var(--cobalt-soft)';

  function playbook(id, labels, small, emit) {
    let index = 0;
    const label = (x, y, size = 12, color = ink, anchor = 'start', bold = false) => {
      emit('text', { x, y, fill: color, 'font-size': small ? Math.max(size, 13) : size,
        'text-anchor': anchor, 'font-weight': bold ? 650 : 450, 'dominant-baseline': 'middle' }, labels[index++]);
    };
    const line = (x1, y1, x2, y2, stroke = rule, width = 1) =>
      emit('line', { x1, y1, x2, y2, stroke, 'stroke-width': width });
    const rect = (x, y, width, height, color = fill, stroke = rule) =>
      emit('rect', { x, y, width, height, fill: color, stroke });
    const polygon = (points, color, stroke = 'none') =>
      emit('polygon', { points: points.map(p => p.join(',')).join(' '), fill: color, stroke });

    function prop() {
      const cols = small ? 2 : 4;
      label(16, 21, 14, ink, 'start', true);
      label(16, 40, 12, muted);
      for (let i = 0; i < 8; i++) {
        const x = (small ? 64 : 16) + i % cols * 94, y = 64 + Math.floor(i / cols) * 64;
        if (i < 7) {
          rect(x, y, 82, 48);
          label(x + 8, y + 11, 11, muted);
          label(x + 41, y + 26, 14, ink, 'middle', true);
        } else {
          rect(x, y, 41, 48, mark, mark);
          rect(x + 41, y, 41, 48, paper);
          label(x + 20, y + 13, 11, paper, 'middle');
          label(x + 20, y + 32, 13, paper, 'middle', true);
        }
      }
      label(12, small ? 330 : 204, 12, muted);
      return small ? [320, 346] : [400, 220];
    }

    function entries() {
      const axis = 70;
      line(axis, 24, axis, 250);
      label(16, 24, 12, muted);
      rect(axis + 20, 40, 200, 132, soft);
      label(axis + 212, 51, 11, muted, 'end');
      rect(axis + 40, 84, 160, 88);
      label(axis + 192, 95, 11, muted, 'end');
      for (const y of [58, 102, 146]) {
        line(axis, y + 8, axis + 200, y + 8, mark, 2);
        label(axis + 24, y - 1, 12, ink, 'start', true);
      }
      for (const x of [96, 176, 256]) {
        line(x, 188, x, 220, ink);
        rect(x - 30, 220, 60, 22, paper, ink);
        label(x, 231, 12, ink, 'middle', true);
      }
      label(16, 262, 12, muted);
      return [small ? 320 : 400, 280];
    }

    function takeProfit() {
      for (let i = 0; i < 3; i++) {
        const center = small ? [58, 173, 272][i] : 72 + i * 128;
        const axis = small ? center - 16 : center;
        const half = small ? 18 : 28;
        label(center, 16, 11, ink, 'middle', true);
        line(axis, 36, axis, 226);
        for (const y of [44, 84, 124, 164, 214]) {
          const stop = y === 214;
          line(axis - half, y, axis + half, y, stop ? mark : ink, stop ? 2 : 1);
          label(axis + half + 4, y, 10, stop ? mark : muted);
        }
        label(center, 243, 10, muted, 'middle');
      }
      label(16, 266, 11, muted);
      return [small ? 320 : 400, 280];
    }

    function compound() {
      const x = month => 40 + month / 12 * (small ? 180 : 236);
      const y = value => 200 - (Math.log(value) / Math.log(10)) / (Math.log(40) / Math.log(10)) * 180;
      for (const tick of [1, 2, 5, 10, 20, 40]) {
        line(x(0), y(tick), x(12), y(tick));
        label(34, y(tick), 10, muted, 'end');
      }
      for (const month of [0, 3, 6, 9, 12]) label(x(month), 213, 10, muted, 'middle');
      const series = [m => 1.01 ** (365 * m / 12), m => 1.1 ** m, m => 1.05 ** m];
      series.forEach((value, i) => {
        const d = Array.from({ length: 13 }, (_, m) => (m ? 'L' : 'M') + x(m) + ',' + y(value(m))).join(' ');
        const color = [mark, ink, muted][i];
        emit('path', { d, fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
        const ly = y(value(12)) + [0, -10, 10][i];
        label(x(12) + 8, ly, 11, color, 'start', true);
        label(x(12) + 8, ly + 15, 11, color);
      });
      label(16, 244, 11, muted);
      return [small ? 320 : 400, 260];
    }

    function interest() {
      label(16, 17, 11, muted);
      const cols = small ? 1 : 2;
      for (let i = 0; i < 8; i++) {
        const x = 16 + i % cols * 192, y = 34 + Math.floor(i / cols) * 92;
        rect(x, y, small ? 288 : 180, 84, paper);
        label(x + 10, y + 16, 16, ink, 'start', true);
        label(x + 10, y + 38, 13, mark, 'start', true);
        label(x + 10, y + 57, 11, muted);
        if (labels[index] && !/^[↑↓]/.test(labels[index])) label(x + 10, y + 72, 11, muted);
      }
      return small ? [320, 778] : [400, 420];
    }

    function flow() {
      const cx = small ? 172 : 200;
      const y = [10, 62, 114, 174, 258, 310, 362];
      function box(center, top, width = 180) {
        rect(center - width / 2, top, width, 36);
        label(center, top + 18, 13, ink, 'middle', true);
      }
      function arrow(x1, y1, x2, y2) {
        line(x1, y1, x2, y2, ink);
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const tip = a => [x2 - 6 * Math.cos(a), y2 - 6 * Math.sin(a)];
        polygon([[x2, y2], tip(angle - .4), tip(angle + .4)], ink);
      }
      for (const top of y.slice(0, 3)) box(cx, top);
      polygon([[cx, 172], [cx + 68, 200], [cx, 228], [cx - 68, 200]], soft, rule);
      label(cx, 200, 12, ink, 'middle', true);
      box(small ? 46 : 66, 200, small ? 72 : 100);
      for (const top of y.slice(4)) box(cx, top);
      function edge(from, to) {
        arrow(cx, from, cx, to);
        label(cx - 10, (from + to) / 2, 11, muted, 'end');
      }
      edge(46, 62);
      edge(98, 114);
      edge(150, 172);
      arrow(cx - 68, 200, small ? 82 : 116, 218);
      label(small ? 46 : 66, 187, 11, muted, 'middle');
      arrow(cx, 228, cx, 258);
      label(cx + 16, 238, 11, muted);
      edge(294, 310);
      edge(346, 362);
      return [small ? 320 : 400, 420];
    }

    function scores() {
      const left = small ? 12 : 148;
      for (let i = 0; i < 16; i++) {
        const y = 16 + i * (small ? 48 : 30);
        const width = parseInt(labels[index + 1], 10) / 10 * 170;
        label(small ? left : left - 8, small ? y : y + 12, 11, muted, small ? 'start' : 'end');
        rect(left, y + (small ? 12 : 4), width, 16, mark, 'none');
        label(left + width + 8, y + (small ? 20 : 12), 11, ink, 'start', true);
      }
      label(16, small ? 794 : 507, 12, muted);
      return small ? [320, 810] : [400, 520];
    }
    const size = { prop, entries, tp: takeProfit, compound, oi: interest, flow, scores }[id]();
    if (index !== labels.length) throw Error('Unexpected labels for ' + id);
    return size;
  }

  if (typeof module !== 'undefined') module.exports = playbook;
  if (typeof window === 'undefined' || !window.SVG) return;
  for (const frame of document.querySelectorAll('[data-playbook]')) {
    const labels = Array.from(frame.querySelectorAll('.pb-wide text'), t => t.textContent);
    for (const original of frame.querySelectorAll('svg')) {
      const draw = SVG().attr({ 'aria-hidden': 'true', class: original.getAttribute('class') });
      const size = playbook(frame.dataset.playbook, labels, original.classList.contains('pb-small'), (tag, attrs, text) => {
        const shape = tag === 'text' ? draw.plain(text) : tag === 'rect' ? draw.rect(0, 0) : draw[tag]();
        shape.attr(attrs);
      });
      draw.viewbox(0, 0, ...size);
      original.replaceWith(draw.node);
    }
  }
})();
