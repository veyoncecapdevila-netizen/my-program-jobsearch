const CACHE_NAME = 'filing-v3';
const urlsToCache = [
  './index.html',
  './style.css',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './js/state.js',
  './js/storage.js',
  './js/navigation.js',
  './js/applications.js',
  './js/deadlines.js',
  './js/daily-log.js',
  './js/bullet-bank.js',
  './js/interview-prep.js',
  './js/contacts.js',
  './js/goals.js',
  './js/ledger.js',
  './js/dashboard.js',
  './js/google-integration.js',
  './js/notifications.js',
  './js/settings.js',
  './js/main.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(urlsToCache))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) => Promise.all(
      names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('api.anthropic.com') || event.request.url.includes('googleapis.com') || event.request.url.includes('google.com')) {
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request).then((response) => {
        return caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, response.clone());
          return response;
        });
      });
    }).catch(() => caches.match('./index.html'))
  );
});
