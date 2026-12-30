// Hors ligne : réseau d'abord (pour recevoir les mises à jour), copie locale sinon.
const CACHE = 'nutrition-lot1';
const FICHIERS = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/app.js', 'js/stockage.js',
  'js/data/ciqual.js', 'js/data/aliments.js', 'js/data/recettes.js',
  'js/domaine/besoins.js', 'js/domaine/cuisine.js', 'js/domaine/planning.js',
  'icones/icone-180.png', 'icones/icone-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((cles) => Promise.all(cles.filter((c) => c.startsWith('nutrition-') && c !== CACHE).map((c) => caches.delete(c))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const copie = await cache.match(e.request, { ignoreSearch: true });
    const reseau = fetch(e.request, { cache: 'no-cache' }).then((r) => {
      if (r.ok) e.waitUntil(cache.put(e.request, r.clone()));
      return r;
    });
    if (!copie) return reseau;
    // Réseau lent : on n'attend pas plus de 2,5 s quand une copie existe.
    const delai = new Promise((ok) => setTimeout(() => ok(copie), 2500));
    return Promise.race([reseau.then((r) => (r.ok ? r : copie), () => copie), delai]);
  })());
});
