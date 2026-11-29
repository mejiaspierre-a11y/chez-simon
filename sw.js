// Chez Simon : cache hors ligne. Changer le numéro de version force la mise à jour du cache.
const CACHE = 'chez-simon-v1';
const COEUR = ['./', './index.html', './icon.png', './manifest.webmanifest'];
const THREE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(COEUR).then(() => c.add(THREE).catch(() => {}))).then(() => self.skipWaiting())
));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
const garder = (req, rep) => { if (rep.ok || rep.type === 'opaque') { const copie = rep.clone(); caches.open(CACHE).then(c => c.put(req, copie)); } return rep; };
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const local = new URL(req.url).origin === location.origin;
  e.respondWith(local
    // fichiers de l'app : réseau d'abord pour recevoir les mises à jour, cache en secours hors ligne
    ? fetch(req).then(rep => garder(req, rep)).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
    // bibliothèque 3D et polices : cache d'abord
    : caches.match(req).then(r => r || fetch(req).then(rep => garder(req, rep))));
});
