'use strict';
const CACHE_NAME = 'qsa-shell-v13-phase2-20261226-r5';
const CORE = [
  '/', '/index.html', '/about.html', '/courses.html', '/faculty.html', '/contact.html', '/callback.html',
  '/learning-hub.html', '/course-catalog.html', '/quantum-ai.html', '/study-studio.html', '/practice-test.html', '/performance.html', '/concept-lab.html', '/formula-vault.html',
  '/wb-class-xi.html', '/login.html', '/offline.html', '/manifest.webmanifest', '/download-app.html', '/assets/css/qsa-lite.css', '/assets/js/qsa-config.js', '/assets/js/qsa-lite.js', '/assets/js/qsa-3d.js', '/assets/css/qsa-3d.css',
  '/assets/css/variables.css', '/assets/css/qsa-global-release.css', '/assets/css/qsa-feature-pages.css', '/assets/css/qsa-cinematic-entry.css',
  '/assets/css/qsa-upgrade.css', '/assets/css/qsa-ai-refined.css',
  '/assets/css/practice-engine.css', '/assets/css/course-catalog.css', '/assets/css/qsa-phase2-tools.css', '/assets/css/qsa-phase2-dashboard.css', '/assets/css/qsa-phase2-recall.css',
  '/assets/js/theme-init.js', '/assets/js/qsa-enhancements.js', '/assets/js/qsa-experience.js', '/assets/js/qsa-modern-motion.js', '/assets/js/qsa-cinematic-entry.js', '/assets/js/app.js',
  '/assets/js/doubt-solver.js', '/assets/js/study-studio.js', '/assets/js/practice-bank.js',
  '/assets/js/practice-test.js', '/assets/js/course-catalog.js', '/assets/js/performance.js', '/assets/js/wb-paper.js', '/assets/js/concept-lab.js', '/assets/js/formula-vault.js', '/assets/js/study-stats.js',
  '/assets/images/logo/logo.svg', '/assets/images/logo/favicon.svg',
  '/assets/images/logo/app-icon-192.png', '/assets/images/logo/app-icon-512.png',
  '/assets/images/hero/qsa-earth-blue-marble-2k.jpg'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('qsa-shell-') && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic' && response.headers.get('cache-control') !== 'no-store') {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(request, copy)));
      }
      return response;
    } catch (error) {
      const cached = await caches.match(request, { ignoreSearch: request.mode === 'navigate' });
      if (cached) return cached;
      if (request.mode === 'navigate') return (await caches.match('/offline.html')) || Response.error();
      return Response.error();
    }
  })());
});


