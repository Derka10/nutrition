// Hors ligne : chaque version est gardée en bloc, pour ne jamais mélanger deux versions.
// À CHAQUE mise en ligne, changer VERSION : c'est ce qui déclenche la mise à jour.
const VERSION = 'nutrition-lot5-1';
const FICHIERS = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/app.js', 'js/stockage.js', 'js/scanner.js', 'js/sport.js', 'js/courses.js', 'js/suivi.js', 'js/graphiques.js',
  'js/data/ciqual.js', 'js/data/aliments.js', 'js/data/recettes.js', 'js/data/exercices.js', 'js/data/formats.js',
  'js/domaine/besoins.js', 'js/domaine/codebarres.js', 'js/domaine/cuisine.js', 'js/domaine/planning.js', 'js/domaine/produits.js',
  'js/domaine/dates.js', 'js/domaine/courses.js', 'js/domaine/suivi.js', 'js/domaine/remplacements.js', 'js/domaine/sport.js', 'js/domaine/progression.js',
  'icones/icone-180.png', 'icones/icone-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((cles) => Promise.all(cles.filter((c) => c.startsWith('nutrition-') && c !== VERSION).map((c) => caches.delete(c))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((copie) => copie || fetch(e.request)));
});
