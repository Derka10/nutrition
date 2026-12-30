// Hors ligne : chaque version est gardée en bloc, pour ne jamais mélanger deux versions.
// À CHAQUE mise en ligne, changer VERSION : c'est ce qui déclenche la mise à jour.
const VERSION = 'nutrition-lot6-3';
const FICHIERS = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/app.js', 'js/stockage.js', 'js/scanner.js', 'js/sport.js', 'js/courses.js', 'js/suivi.js', 'js/graphiques.js',
  'js/agenda.js', 'js/assistant.js', 'js/rappels.js', 'js/serveur.js',
  'js/domaine/agenda.js', 'js/domaine/assistant.js', 'js/domaine/rappels.js', 'js/domaine/tendance.js',
  'js/data/ciqual.js', 'js/data/aliments.js', 'js/data/recettes.js', 'js/data/exercices.js', 'js/data/formats.js',
  'js/domaine/besoins.js', 'js/domaine/codebarres.js', 'js/domaine/cuisine.js', 'js/domaine/planning.js', 'js/domaine/produits.js',
  'js/domaine/dates.js', 'js/domaine/courses.js', 'js/domaine/suivi.js', 'js/domaine/remplacements.js', 'js/domaine/restes.js', 'js/domaine/saisons.js', 'js/domaine/sport.js', 'js/domaine/progression.js',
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
// Un rappel reçu s'affiche toujours : iOS coupe l'abonnement d'une app qui en reçoit sans rien montrer.
self.addEventListener('push', (e) => {
  let m = {};
  try { m = e.data.json(); } catch { /* message illisible : texte par défaut */ }
  e.waitUntil(self.registration.showNotification(m.t || 'Nutrition', { body: m.c || 'Tu as un rappel.', icon: 'icones/icone-180.png', lang: 'fr' }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((l) => (l[0] ? l[0].focus() : self.clients.openWindow('./'))));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((copie) => copie || fetch(e.request)));
});
