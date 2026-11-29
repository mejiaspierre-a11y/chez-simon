// Chez Simon : cache hors ligne. Changer le numéro de version force la mise à jour du cache.
const CACHE = 'chez-simon-v3';
const COEUR = ['./', './index.html', './icon.png', './manifest.webmanifest'];
const THREE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(COEUR.map(u => new Request(u, { cache: 'reload' }))).then(() => c.add(THREE).catch(() => {}))).then(() => self.skipWaiting())
));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
const garder = (req, rep) => { if (rep.ok || rep.type === 'opaque') { const copie = rep.clone(); caches.open(CACHE).then(c => c.put(req, copie)); } return rep; };
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const local = new URL(req.url).origin === location.origin;
  e.respondWith(caches.match(req, { ignoreSearch: local }).then(enCache => {
    // l'app s'affiche tout de suite depuis le cache ; la nouvelle version est récupérée en arrière-plan
    // pour les fichiers de l'app, on contourne le cache HTTP du navigateur afin de recevoir la dernière version
    const reseau = (local ? fetch(req.url, { cache: 'no-cache' }) : fetch(req)).then(rep => garder(req, rep));
    if (enCache) { if (local) e.waitUntil(reseau.catch(() => {})); return enCache; }
    return reseau.catch(() => local ? caches.match('./index.html') : Response.error());
  }));
});
