// Service Worker des Maklerportals: hält die App-Hülle bereit, damit sie vom Home-Bildschirm schnell und auch
// ohne Netz startet. Daten liegen ohnehin im Browser. Schnittstellen (/api) und Kartenkacheln werden nie gespeichert.
const VERSION = 'nordic-v2';
const HUELLE = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(HUELLE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const eigen = url.origin === self.location.origin;
  // Entwicklerbereich ist eine eigene statische Seite: nicht abfangen, sonst landet sie als App-Hülle im Speicher
  if (eigen && url.pathname.startsWith('/entwicklung')) return;
  // Seitenaufruf: erst Netz (neuer Stand), sonst die gespeicherte Hülle
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { if (r.ok) { const k = r.clone(); caches.open(VERSION).then((c) => c.put('/index.html', k)); } return r; })
      .catch(() => caches.match('/index.html')));
    return;
  }
  // Gebaute Dateien tragen einen Hash im Namen: einmal laden, dann aus dem Speicher
  if (eigen && (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/'))) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok) { const k = r.clone(); caches.open(VERSION).then((c) => c.put(req, k)); } return r; })));
    return;
  }
  // Schrift Poppins von Google Fonts: gespeicherte Fassung sofort, im Hintergrund auffrischen
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(VERSION).then((c) => c.match(req).then((hit) => {
      const neu = fetch(req).then((r) => { c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || neu;
    })));
  }
  // alles andere (/api, Karten, Overpass, Wetter) geht unverändert ins Netz
});
