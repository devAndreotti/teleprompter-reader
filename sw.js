// Guarda o leitor para abrir sem internet depois da primeira visita.
// O próprio leitor vem sempre da rede primeiro, sem o cache do navegador: a versão nova chega na hora.
// pdf.js e Mermaid vêm do CDN com a versão no endereço, então a cópia guardada vale para sempre.
const CACHE = 'leitor-v2';
const PROPRIOS = ['./', './index.html', './manifest.webmanifest', './icone.svg', './icone-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PROPRIOS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // Toda navegação (com ?doc= ou não) é o mesmo index.html.
    const chave = req.mode === 'navigate' ? new URL('index.html', self.registration.scope).href : url.href;
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const r = await fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' });
        if (r.ok) cache.put(chave, r.clone());
        return r;
      } catch {
        return (await cache.match(chave)) || Response.error();
      }
    })());
  } else if (url.hostname === 'cdn.jsdelivr.net') {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const guardado = await cache.match(req);
      if (guardado) return guardado;
      const r = await fetch(req);
      if (r.ok) cache.put(req, r.clone());
      return r;
    })());
  }
});
