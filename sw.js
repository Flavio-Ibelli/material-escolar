// Abre sem internet: responde do cache e atualiza em segundo plano.
const CACHE = 'material-escolar-1';
const ARQUIVOS = ['./', 'app.css', 'app.js', 'manifest.webmanifest', 'fonts/lexend.woff2', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('material-escolar-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const pedido = e.request.mode === 'navigate' ? './' : e.request;
    const guardado = await c.match(pedido);
    const rede = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) c.put(pedido, r.clone()); return r; });
    if (guardado) { e.waitUntil(rede.catch(() => {})); return guardado; }
    return rede;
  })());
});
