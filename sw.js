// Chez Simon : cache hors ligne. Changer le numéro de version force la mise à jour du cache.
const CACHE = 'chez-simon-v4';
const COEUR = ['./', './index.html', './icon.png', './manifest.webmanifest'];
const THREE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(COEUR.map(u => new Request(u, { cache: 'reload' }))).then(() => c.add(THREE).catch(() => {}))).then(() => self.skipWaiting())
));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
// Safari refuse de servir une page issue d'une redirection : on ne garde jamais ce genre de réponse.
const garder = (req, rep) => {
  if ((rep.ok && !rep.redirected) || rep.type === 'opaque') { const copie = rep.clone(); caches.open(CACHE).then(c => c.put(req, copie)); }
  return rep;
};
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const local = new URL(req.url).origin === location.origin;
  // l'app s'affiche tout de suite depuis le cache ; sinon depuis le réseau
  e.respondWith(caches.match(req, { ignoreSearch: local }).then(enCache => enCache ||
    fetch(req).then(rep => garder(req, rep)).catch(() => local ? caches.match('./index.html') : Response.error())));
  // fichiers de l'app : la dernière version est récupérée en arrière-plan pour la prochaine ouverture.
  // waitUntil est appelé tout de suite, pendant l'événement : Safari refuse un appel plus tardif.
  if (local) e.waitUntil(fetch(req.url, { cache: 'no-cache' }).then(rep => garder(req, rep)).catch(() => {}));
});
