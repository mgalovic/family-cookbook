// Keeps the whole app on the device, so it opens without a connection.
// The build fills in FILES and VERSION (see vite.config.ts).
const FILES = __FILES__;
const CACHE = 'cookbook-__VERSION__';

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('cookbook-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const saved = async (key) => (await caches.open(CACHE)).match(key, { ignoreSearch: true, ignoreVary: true });
  // Files with a hash in their name never change. The page and the recipes come fresh when there is a connection.
  if (url.pathname.includes('/assets/') || url.pathname.includes('/icons/')) { e.respondWith(saved(e.request).then((r) => r ?? fetch(e.request))); return; }
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith((async () => {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 3000);
    try { const r = await fetch(e.request, { signal: stop.signal }); if (r.ok) return r; return (await saved(key)) ?? r; }
    catch { return (await saved(key)) ?? fetch(e.request); }
    finally { clearTimeout(timer); }
  })());
});
