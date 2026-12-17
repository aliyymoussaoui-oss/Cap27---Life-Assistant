/* Cap 27 — service worker.
   La coque (page, manifeste, icônes) est servie depuis le cache puis rafraîchie en arrière-plan.
   Les données sont prises sur le réseau quand il est là, et servies depuis le cache sinon. */
const CACHE = 'cap27-v15';
const COQUE = ['./', './index.html', './manifest.webmanifest', './icone-180.png', './icone-192.png', './icone-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(COQUE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(cles => Promise.all(cles.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.endsWith('/cap27.json')) {
    // Le réseau d'abord. Une seule entrée en cache, sans les paramètres d'URL,
    // pour que la dernière version connue se retrouve hors ligne.
    const cle = url.origin + url.pathname;
    e.respondWith(
      fetch(req).then(rep => {
        if (rep.ok) { const copie = rep.clone(); caches.open(CACHE).then(c => c.put(cle, copie)); }
        return rep;
      }).catch(() => caches.match(cle).then(r => r || Response.error()))
    );
    return;
  }

  // La coque : le cache répond tout de suite, le réseau met à jour pour la prochaine ouverture.
  e.respondWith(caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true }).then(enCache => {
    const reseau = fetch(req).then(rep => {
      if (rep.ok && rep.type === 'basic') c.put(req, rep.clone());
      return rep;
    });
    if (enCache) { reseau.catch(() => {}); return enCache; }
    return reseau;
  })));
});
