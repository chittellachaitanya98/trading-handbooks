const scope = self.registration.scope;
const prefix = 'handbooks-' + scope + '-';
const version = prefix + 'b284bac55657c55a';
const shell = ["./404.html","./assets/css/book.css","./assets/css/fib.css","./assets/css/fonts.css","./assets/css/learning.css","./assets/css/plates.css","./assets/css/print.css","./assets/css/reader.css","./assets/css/study.css","./assets/fonts/BricolageGrotesque-normal-400_800.woff2","./assets/fonts/DeskSymbols.woff2","./assets/fonts/IBMPlexMono-normal-400.woff2","./assets/fonts/IBMPlexMono-normal-500.woff2","./assets/fonts/InstrumentSerif-italic-400.woff2","./assets/fonts/InstrumentSerif-normal-400.woff2","./assets/fonts/Newsreader-italic-300_700.woff2","./assets/fonts/Newsreader-normal-300_700.woff2","./assets/icons/icon-192.png","./assets/icons/icon-512.png","./assets/icons/maskable-512.png","./assets/js/book.js","./assets/js/cards.js","./assets/js/clips.js","./assets/js/cover.js","./assets/js/explorer.js","./assets/js/fib-lesson.js","./assets/js/install.js","./assets/js/motion.js","./assets/js/plates.js","./assets/js/progress.js","./assets/js/quiz.js","./assets/js/rr-math.js","./assets/js/study.js","./contents/index.html","./glossary/index.html","./index.html","./manifest.webmanifest","./offline.html","./practice/index.html","./review/index.html","./search-index.json","./vendor/motion.min.js","./vendor/svg.min.js"];

function cacheKey(href) {
  if (!href?.startsWith(scope)) return;
  const url = new URL(href);
  let path;
  try { path = decodeURIComponent(url.pathname); }
  catch { return; } // Let the network handle malformed escapes.
  if (/\.mp4(?:$|[/?#;])/i.test(path)) return;
  if (path.endsWith('/')) url.pathname += 'index.html';
  if (path.endsWith('/') || /\.html$/i.test(path)) url.search = '';
  url.hash = '';
  return url.href;
}

function storable(response) {
  return response.status === 200 && response.type === 'basic' && cacheKey(response.url) &&
    !response.headers.has('content-range') && !/^video\//i.test(response.headers.get('content-type') || '');
}

// Check redirected URLs and media types even for the static shell.
async function installShell() {
  const cache = await caches.open(version);
  await Promise.all(shell.map(async file => {
    const key = cacheKey(new URL(file, scope).href);
    if (!key) throw Error('Invalid shell path: ' + file);
    const response = await fetch(key, { cache: 'reload' });
    if (!storable(response)) throw Error('Cannot cache ' + file);
    await cache.put(key, response);
  }));
}
self.addEventListener('install', event => event.waitUntil(installShell()));
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== version) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

async function lookup(key) {
  try { return await (await caches.open(version)).match(key); }
  catch { return null; }
}

async function refresh(request, key) {
  const response = await fetch(request);
  if (storable(response)) {
    try { await (await caches.open(version)).put(key, response.clone()); }
    catch { /* Storage denial or a full cache must not block the response. */ }
  }
  return response;
}

self.addEventListener('message', event => {
  // The first navigation can precede installation. Only save the sending page.
  if (event.data !== 'save-chapter' || !event.source?.url) return;
  const key = cacheKey(event.source.url);
  if (!key?.startsWith(scope + 'read/') || !key.endsWith('/index.html')) return;
  event.waitUntil(refresh(key, key).catch(() => {}));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const key = cacheKey(request.url);
  if (!key) return;
  const navigation = request.mode === 'navigate';
  const html = navigation || /\.html$/i.test(key);
  const hit = lookup(key);
  // A cached article is immediately usable while its next copy downloads.
  const network = hit.then(saved => saved && !html ? null : refresh(request, key)).catch(() => null);
  event.waitUntil(network.then(() => {}));
  event.respondWith((async () => {
    const response = await hit || await network;
    if (response) return response;
    return (navigation && await lookup('./offline.html')) || Response.error();
  })());
});
