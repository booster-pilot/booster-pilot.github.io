const ROOT = self.registration.scope;
const PREFIX = 'booster-pilot:' + ROOT + ':v';
const CACHE = PREFIX + '1';
const INDEX = new URL('index.html', ROOT).href;
const MANIFEST = new URL('manifest.webmanifest', ROOT).href;
const FILES = new Set([ROOT, MANIFEST, ...[
  'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'
].map(name => new URL('icons/' + name, ROOT).href)]);

function download(key, signal) {
  return fetch(key, { cache: 'no-cache', credentials: 'omit', redirect: 'error',
    referrerPolicy: 'no-referrer', signal });
}

function cacheable(key, response) {
  if (response.status !== 200 || response.redirected) return false;
  if (/\b(private|no-store)\b/i.test(response.headers.get('Cache-Control') || '')) return false;
  const type = (response.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
  if (key === ROOT) return type === 'text/html';
  if (key === MANIFEST) return type !== 'text/html';
  return type === 'image/png';
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const files = await Promise.all([...FILES].map(async key => {
      const response = await download(key);
      if (!cacheable(key, response)) throw new Error('Cannot cache ' + key);
      return [key, response];
    }));
    const cache = await caches.open(CACHE);
    await Promise.all(files.map(([key, response]) => cache.put(key, response)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(name =>
      name.startsWith(PREFIX) && /^\d+$/.test(name.slice(PREFIX.length)) && name !== CACHE);
    await Promise.all(old.map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function serve(key) {
  const cache = await caches.open(CACHE).catch(() => null);
  const saved = cache && await cache.match(key).catch(() => null);
  if (saved && key !== ROOT && key !== MANIFEST) return saved;

  const controller = new AbortController();
  const timer = saved && setTimeout(() => controller.abort(), 3500);
  try {
    const response = await download(key, controller.signal);
    if (!cacheable(key, response)) return saved || response;
    if (cache) {
      try {
        await cache.put(key, response.clone());
      } catch {
        if (saved && controller.signal.aborted) return saved;
      }
    }
    return response;
  } catch (error) {
    if (saved) return saved;
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('Authorization') || request.headers.has('Range')) return;
  const url = new URL(request.url);
  url.search = url.hash = '';
  const key = url.href === INDEX ? ROOT : url.href;
  if (FILES.has(key)) event.respondWith(serve(key));
});
