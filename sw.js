// Service worker della webapp Olympia Volley.
// - pagine: prima la rete, se offline la copia in cache (l'app si apre anche senza connessione)
// - file statici con hash (_expo/static, assets): prima la cache
// - dati Supabase (altro dominio): mai in cache, sempre dalla rete
const VERSIONE = '1.0.1-1797243188404';
const BASE = '/olympiavolley'; // es. "/olympiapp" oppure "" per la radice
const CACHE = 'olympia-' + VERSIONE;
const SHELL = [BASE + '/', BASE + '/index.html', BASE + '/manifest.webmanifest', BASE + '/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((k) => Promise.all(k.filter((n) => n.startsWith('olympia-') && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase & co.: niente cache

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((r) => {
          if (r.ok) {
            const copia = r.clone(); // va clonata subito, prima che il browser legga la risposta
            caches.open(CACHE).then((c) => c.put(BASE + '/index.html', copia));
          }
          return r;
        })
        .catch(() => caches.match(BASE + '/index.html')),
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((r) => {
          if (r.ok) {
            const copia = r.clone();
            caches.open(CACHE).then((c) => c.put(req, copia));
          }
          return r;
        }),
    ),
  );
});
