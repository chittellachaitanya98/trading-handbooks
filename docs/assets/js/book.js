(() => {
  'use strict';
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const drawer = one('#drawer');
  const search = one('#search');
  const input = one('input', search);
  const results = one('#search-results');
  const prefix = search.dataset.prefix;
  const current = document.body.dataset.chapter;

  function setupDrawer() {
    const rail = one('#rail');
    const button = one('.contents-button');
    const close = one('.close-drawer');
    const narrow = matchMedia('(width < 768px)');
    function showCurrent() {
      const toc = one('.toc', rail);
      const row = one('[aria-current="page"]', toc);
      const bottom = row.getBoundingClientRect().bottom - toc.getBoundingClientRect().bottom;
      if (bottom > 0) toc.scrollTop += bottom + toc.clientHeight / 3;
    }
    function layout() {
      drawer.close();
      button.hidden = close.hidden = !narrow.matches;
      if (narrow.matches) drawer.append(rail);
      else {
        drawer.after(rail);
        showCurrent();
      }
    }
    button.addEventListener('click', () => {
      button.setAttribute('aria-expanded', 'true');
      drawer.showModal();
      close.focus();
      showCurrent();
    });
    drawer.addEventListener('close', () => button.setAttribute('aria-expanded', 'false'));
    close.addEventListener('click', () => drawer.close());
    rail.addEventListener('click', event => {
      if (drawer.open && event.target.closest('a')) drawer.close();
    });
    // showModal makes the page inert. Keep Tab within the drawer at both ends.
    drawer.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const links = all('a, button, summary', rail).filter(item => item.getClientRects().length);
      const first = links[0], last = links.at(-1);
      if (document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    });
    narrow.addEventListener('change', layout);
    layout();
  }

  let index;
  let selected;
  function select(link) {
    selected?.removeAttribute('aria-current');
    selected = link;
    selected?.setAttribute('aria-current', 'true');
  }
  function filterSearch() {
    if (!index) return;
    const query = input.value.trim().toLowerCase();
    const matches = text => text.toLowerCase().includes(query);
    results.replaceChildren();
    for (const item of index) {
      const snippet = item.snippets.find(matches);
      if (!snippet && ![item.book, item.chapter, item.subtopic].some(matches)) continue;
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.href = prefix + item.href;
      const meta = document.createElement('span');
      meta.className = 'book-name';
      meta.textContent = item.book + (item.subtopic ? ' · ' + item.chapter : '');
      link.append(meta, item.subtopic || item.chapter);
      const excerpt = snippet || item.snippets[0];
      if (excerpt && !item.subtopic.endsWith(excerpt)) {
        const small = document.createElement('small');
        small.textContent = excerpt;
        link.append(small);
      }
      row.append(link);
      results.append(row);
    }
    select(one('a', results));
    results.scrollTop = 0;
    const count = results.childElementCount;
    one('[role="status"]', search).textContent = count ? count + (count === 1 ? ' result' : ' results') : 'No results. Try another term.';
  }

  async function loadIndex() {
    if (location.protocol === 'file:') {
      return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = prefix + 'assets/js/search-local.js';
        script.onload = () => { resolve(script.entries); script.remove(); };
        script.onerror = () => { reject(Error('Local index unavailable')); script.remove(); };
        document.head.append(script);
      });
    }
    const response = await fetch(prefix + 'search-index.json');
    if (!response.ok) throw Error(response.status);
    return response.json();
  }

  async function openDialog(id) {
    const dialog = document.getElementById(id);
    if (drawer?.open) drawer.close();
    if (one('dialog[open]')) return;
    dialog.showModal();
    if (dialog !== search) return;
    input.focus();
    input.select();
    const status = one('[role="status"]', search);
    if (!index) {
      status.textContent = 'Loading…';
      try {
        index = await loadIndex();
      } catch {
        status.textContent = 'Search is not available. Open the full contents.';
        return;
      }
    }
    filterSearch();
  }
  input.addEventListener('input', filterSearch);
  search.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      search.close();
    }
    if (!selected || event.target.closest('form')) return;
    if (event.key === 'Enter' && event.target === input) {
      event.preventDefault();
      selected.click();
    }
    if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const links = all('a', results);
    const offset = event.key === 'ArrowDown' ? 1 : -1;
    select(links[(links.indexOf(selected) + offset + links.length) % links.length]);
    selected.scrollIntoView({ block: 'nearest' });
    if (event.target !== input) selected.focus();
  });
  results.addEventListener('focusin', event => select(event.target.closest('a')));
  results.addEventListener('click', event => {
    if (event.target.closest('a')) search.close();
  });
  for (const button of all('[data-dialog]')) {
    button.hidden = false;
    button.addEventListener('click', () => openDialog(button.dataset.dialog));
  }
  for (const dialog of all('dialog')) {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
  }
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.isComposing || event.repeat) return;
    const key = event.key.toLowerCase();
    const modified = event.ctrlKey || event.metaKey;
    const typing = event.target.isContentEditable || event.target.closest?.('input,textarea,select');
    if (modified ? key === 'k' : !typing && key === '/') {
      event.preventDefault();
      openDialog('search');
    } else if (current && !modified && !typing && key === 'r' && !one('dialog[open]')) {
      event.preventDefault();
      one('.reading-toggle').click();
    } else if (!modified && !typing && key === 'g') {
      event.preventDefault();
      openDialog('golden-rules');
    }
  });

  function showRule() {
    const rule = document.getElementById(location.hash.slice(1));
    if (!rule?.matches('#golden-rules li')) return;
    openDialog('golden-rules');
    rule.focus();
    rule.scrollIntoView({ block: 'nearest' });
  }
  window.addEventListener('hashchange', showRule);
  showRule();
  one('#golden-rules').addEventListener('close', () => {
    if (location.hash.startsWith('#rule-')) history.replaceState(null, '', location.pathname + location.search);
  });

  function setupGlossary(filter) {
    filter.parentElement.hidden = false;
    const terms = all('.glossary dl > div');
    window.addEventListener('hashchange', () => {
      if (!terms.some(term => term.id === location.hash.slice(1) && term.hidden)) return;
      filter.value = '';
      filter.dispatchEvent(new Event('input'));
      document.getElementById(location.hash.slice(1)).scrollIntoView();
    });
    filter.addEventListener('input', () => {
      const query = filter.value.toLowerCase().trim();
      for (const term of terms) {
        term.hidden = !term.textContent.toLowerCase().includes(query);
      }
      one('.glossary [role="status"]').textContent = terms.every(t => t.hidden) ? 'No results. Try another term.' : '';
    });
  }

  function setupOutline() {
    const links = all('a[data-anchor]');
    if (!links.length) return;
    const topics = all('[data-topic]');
    const targets = all('.prose h3[id], .prose figure, .study, #self-check');
    const compact = one('.compact-outline');
    let previous;
    compact.addEventListener('click', event => {
      if (event.target.closest('a')) compact.open = false;
    });
    function spy() {
      const line = Math.max(86, innerHeight * .24);
      const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
      let active, topic;
      for (const target of targets) {
        if (!end && target.getBoundingClientRect().top > line) break;
        active = target.id;
        if (target.matches('h3')) topic = target.id;
      }
      if (active === previous) return;
      previous = active;
      for (const link of [...links, ...topics]) {
        const match = link.dataset.anchor ? link.dataset.anchor === active : link.dataset.topic === topic;
        if (match) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }
    if (window.IntersectionObserver) {
      const observer = new IntersectionObserver(spy, { threshold: [0, .25, .75, 1] });
      targets.forEach(target => observer.observe(target));
    }
    // Also cover jumps across the entire observer band and the end of short pages.
    window.addEventListener('scroll', spy, { passive: true });
    window.addEventListener('resize', spy);
    window.addEventListener('hashchange', spy);
    spy();
  }

  if (drawer) setupDrawer();
  const filter = one('.glossary input');
  if (filter) setupGlossary(filter);
  if (current) {
    setupOutline();
  }
  window.BookMotion?.observe();
})();
