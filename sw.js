// Only app files listed here are cached. No photo, key, API or user-data requests.
const scope = self.registration.scope;
const prefix = 'teppeki-sprint-shell:' + scope + ':';
const cacheName = prefix + 'v5';
const url = file => new URL(file, scope).href;
const shell = url('index.html');
const paths = ['index.html', 'app-install.js','manifest.webmanifest','icons/sprint-192.png','icons/sprint-512.png','icons/sprint-maskable.png','icons/apple-touch.png','icons/open-on-phone.png'];
paths.push('examples/lookup.js','examples/usage.js',...Array.from({length:8},(_,i)=>'examples/sentences-'+i+'.js'));
const allowed = new Set(paths.map(url));
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(paths.map(p => new Request(url(p), {cache: 'reload', credentials: 'omit'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(k => k.startsWith(prefix) && k !== cacheName).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const r = event.request;
  if (r.method !== 'GET' || r.headers.has('authorization')) return;
  const u = new URL(r.url); u.search = ''; u.hash = '';
  const navigation = r.mode === 'navigate' && (u.href === scope || u.href === shell);
  if (!navigation && !allowed.has(u.href)) return;
  const key = navigation ? shell : u.href;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(key)) || fetch(r);
  })());
});
