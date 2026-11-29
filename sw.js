// Chez Simon : cache hors ligne. Changer le numéro de version force la mise à jour du cache.
const CACHE = 'chez-simon-v5';
const COEUR = ['./', './index.html', './icon.png', './manifest.webmanifest'];
const THREE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(COEUR.map(u => new Request(u, { cache: 'reload' }))).then(() => c.add(THREE).catch(() => {}))).then(() => self.skipWaiting())
));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
// Safari refuse de servir une page issue d'une redirection : on ne garde jamais ce genre de réponse.
const garder = (cle, rep) => {
  if ((rep.ok && !rep.redirected) || rep.type === 'opaque') { const copie = rep.clone(); caches.open(CACHE).then(c => c.put(cle, copie)); }
  return rep;
};
const pageEnCache = () => caches.match('./index.html').then(r => r || caches.match('./'));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  // Ouverture de l'app : le réseau d'abord, la copie en cache seulement si le réseau ne répond pas
  // en 3 secondes ou s'il est coupé. Un cache abîmé ne peut donc jamais bloquer l'affichage.
  if (req.mode === 'navigate') {
    e.respondWith(new Promise(resolve => {
      let fini = false;
      const repondre = r => { if (!fini && r) { fini = true; resolve(r); } };
      const minuteur = setTimeout(() => pageEnCache().then(repondre), 3000);
      fetch(req)
        .then(rep => { clearTimeout(minuteur); if (rep.ok && !rep.redirected) garder('./index.html', rep); repondre(rep); })
        .catch(() => pageEnCache().then(r => repondre(r || Response.error())));
    }));
    return;
  }

  // Autres fichiers : le cache d'abord, puis le réseau
  e.respondWith(caches.match(req).then(enCache => enCache ||
    fetch(req).then(rep => garder(req, rep)).catch(() => Response.error())));
});
