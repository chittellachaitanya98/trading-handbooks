(() => {
  const footer = document.querySelector('.print-url');
  footer.textContent = location.href;
  const answers = document.querySelectorAll('.questions details, .clip details');
  let closed;
  window.addEventListener('beforeprint', () => {
    footer.textContent = location.href;
    closed = [...answers].filter(answer => !answer.open);
    for (const answer of closed) answer.open = true;
  });
  window.addEventListener('afterprint', () => {
    for (const answer of closed ?? []) answer.open = false;
  });
  if (!/^https?:$/.test(location.protocol) || !('serviceWorker' in navigator)) return;
  const root = new URL('../../', document.currentScript.src);
  const firstChapter = document.body.dataset.chapter && !navigator.serviceWorker.controller;
  navigator.serviceWorker.register(new URL('sw.js', root), { scope: new URL('./', root).href })
    .then(async () => {
      if (!firstChapter) return;
      const registration = await navigator.serviceWorker.ready;
      registration.active?.postMessage('save-chapter');
    })
    .catch(() => { /* The online reader is independent of the worker. */ });
})();
