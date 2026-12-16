// The build embeds the checked chapter JSON. Local previews need no fetch.
(() => {
  'use strict';
  // Price selects the row, OI the column. Keep both when CVD changes.
  function keyboard(text) {
    const hint = document.createElement('span');
    hint.className = 'key-help';
    hint.textContent = ' ' + text;
    return hint;
  }
  function grid(root, { rows, headers, initial = 0 }, current) {
    const directions = ['↑', '↓'];
    const hint = document.createElement('p');
    hint.append('Select CVD. Select a cell.', keyboard('Use the arrow keys to move.'));
    const switches = document.createElement('div');
    switches.className = 'column-switch';
    switches.setAttribute('role', 'group');
    switches.setAttribute('aria-label', headers[1]);
    const cells = document.createElement('div');
    cells.className = 'combo-grid';
    cells.setAttribute('role', 'group');
    cells.setAttribute('aria-label', headers[0] + ' × ' + headers[2]);
    function button(group) {
      const item = document.createElement('button');
      item.type = 'button';
      group.append(item);
      return item;
    }
    const [price, delta, interest] = rows[initial].values;
    let selected = directions.indexOf(price) * 2 + directions.indexOf(interest);
    let visible;
    function select(i) {
      selected = i;
      items.forEach((item, j) => {
        item.tabIndex = i === j ? 0 : -1;
        item.setAttribute('aria-pressed', i === j);
      });
      const { values, read, caption } = visible[i];
      const title = document.createElement('strong');
      title.textContent = read;
      const summary = document.createElement('span');
      summary.textContent = values.map((v, j) => headers[j] + ' ' + v).join(' · ');
      current.replaceChildren(summary, title, caption);
    }
    function setDelta(value) {
      toggles.forEach((toggle, i) => toggle.setAttribute('aria-pressed', directions[i] === value));
      visible = directions.flatMap(p => directions.map(o =>
        rows.find(({ values: [a, b, c] }) => a === p && b === value && c === o)));
      items.forEach((item, i) => {
        const { values, read } = visible[i];
        const axes = document.createElement('span');
        axes.textContent = headers[0] + ' ' + values[0] + ' · ' + headers[2] + ' ' + values[2];
        item.replaceChildren(axes, read);
      });
      select(selected);
    }
    const toggles = directions.map(value => {
      const toggle = button(switches);
      toggle.textContent = headers[1] + ' ' + value;
      toggle.addEventListener('click', () => setDelta(value));
      return toggle;
    });
    const items = Array.from({ length: 4 }, (_, i) => {
      const item = button(cells);
      item.className = 'explorer-row';
      item.addEventListener('click', () => select(i));
      item.addEventListener('keydown', event => {
        if (event.ctrlKey || event.altKey || event.metaKey) return;
        const next = { ArrowLeft: i - i % 2, ArrowRight: i - i % 2 + 1,
          ArrowUp: i % 2, ArrowDown: i % 2 + 2 }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        select(next);
        items[next].focus();
      });
      return item;
    });
    root.append(hint, switches, cells, current);
    setDelta(delta);
  }

  function explore(root, data) {
    const { rows, headers = [], initial = 0, placement } = data;
    const items = Array.from(root.querySelectorAll('.explorer-row'));
    const tray = document.createElement('div');
    tray.className = 'explorer-tray';
    const current = document.createElement('output');
    current.setAttribute('aria-live', 'polite');
    current.setAttribute('aria-atomic', 'true');
    if (data.layout === 'grid') return grid(root, data, current);
    const list = items[0].parentElement;
    const keys = root.querySelectorAll('[data-row]');
    const below = placement === 'below';
    if (below) {
      const hint = document.createElement('div');
      hint.className = 'explorer-hint';
      hint.append('Select a bar.', keyboard('Use the up and down arrow keys to move.'));
      list.before(hint);
      tray.append(current);
      list.after(tray);
    } else {
      tray.append('Select a row.', keyboard('Use the up and down arrow keys to move.'), current);
      if (root.classList.contains('study')) root.querySelector('h2').after(tray);
      else list.prepend(tray);
    }

    function describe({ values, caption }) {
      const labels = values.map((v, i) => headers[i] ? headers[i] + ' ' + v : v);
      return [...labels, caption].filter(Boolean).join(' · ');
    }
    function select(i) {
      items.forEach((item, j) => item.setAttribute('aria-pressed', i === j));
      keys.forEach(key => key.classList.toggle('active', +key.dataset.row === i));
      current.textContent = describe(rows[i]);
    }
    items.forEach((item, i) => {
      item.tabIndex = 0;
      item.setAttribute('role', 'button');
      item.setAttribute('aria-label', describe(rows[i]));
      for (const type of ['focus', 'mouseenter', 'click']) item.addEventListener(type, () => select(i));
      item.addEventListener('keydown', event => {
        if (event.ctrlKey || event.altKey || event.metaKey) return;
        const key = event.key;
        if (key === 'Enter' || key === ' ') select(i);
        else if (key === 'ArrowUp' || key === 'ArrowDown') items[i + (key === 'ArrowUp' ? -1 : 1)]?.focus();
        else return;
        event.preventDefault();
      });
    });
    select(initial);
  }

  function compare(table) {
    const controls = document.createElement('div');
    controls.className = 'column-switch';
    controls.setAttribute('role', 'group');
    const [label, ...columns] = table.tHead.rows[0].cells;
    controls.setAttribute('aria-label', label.textContent);
    const buttons = columns.map((header, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = header.textContent;
      button.addEventListener('click', () => select(i));
      controls.append(button);
      return button;
    });
    function select(i) {
      buttons.forEach((button, j) => button.setAttribute('aria-pressed', i === j));
      for (const row of table.rows) {
        columns.forEach((_, j) => row.cells[j + 1].classList.toggle('chosen', i === j));
      }
    }
    table.before(controls);
    select(0);
  }

  document.querySelectorAll('[data-explorer]').forEach(root => explore(root, JSON.parse(root.dataset.explorer)));
  document.querySelectorAll('table[data-compare-columns]').forEach(compare);
})();
