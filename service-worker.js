'use strict';
/* Offline copy of the pages and study tools. Change the date below whenever files change.
   Pictures and videos are left out on purpose: a picture is stored when somebody has seen it. The one picture in the list belongs to the page that says "You are offline". */
const CACHE_NAME = 'qsa-shell-v15-20261230-19';
/* Pictures have a store of their own. It stays when the date above changes, so a new version does not load them all again. */
const PICTURES = 'qsa-pictures-1';
const CORE = [
  '/', '/index.html', '/app.html', '/subject.html', '/about.html', '/callback.html', '/concept-lab.html', '/contact.html', '/course-catalog.html', '/courses.html',
  '/download-app.html', '/faculty.html', '/formula-vault.html', '/learning-hub.html', '/login.html', '/offline.html', '/performance.html', '/privacy.html',
  '/practice-test.html', '/quantum-ai.html', '/study-studio.html', '/wb-class-xi.html', '/manifest.webmanifest',
  '/assets/css/qsa.css', '/assets/css/qsa-home.css', '/assets/css/qsa-pages.css', '/assets/css/qsa-app.css', '/assets/css/qsa-intro.css', '/assets/js/qsa-app-intro.js', '/assets/css/qsa-practice.css', '/assets/css/qsa-icons.css',
  '/assets/fonts/anek-bangla-400-700.woff2', '/assets/fonts/anek-latin-400-700.woff2', '/assets/fonts/anek-latin-wide-600.woff2',
  '/assets/js/theme-init.js', '/assets/js/qsa-config.js', '/assets/js/qsa-enhancements.js', '/assets/js/qsa-lite.js', '/assets/js/qsa-command-palette.js',
  '/assets/js/qsa-home.js', '/assets/js/qsa-walk.js', '/assets/js/qsa-app.js', '/assets/js/qsa-figures.js', '/assets/js/concept-lab.js', '/assets/js/formula-vault.js', '/assets/js/practice-bank.js', '/assets/js/practice-test.js',
  '/assets/js/qsa-study-plus.js', '/assets/js/performance.js', '/assets/js/study-studio.js', '/assets/js/course-catalog.js', '/assets/js/wb-paper.js',
  '/assets/js/doubt-solver.js', '/assets/js/callback.js', '/assets/js/learning-hub.js',
  '/assets/images/logo/qsa-favicon.svg', '/assets/images/logo/qsa-icon-192.png',
  '/assets/images/objects/lantern.webp', '/assets/images/objects/lantern-wide.webp', '/assets/images/objects/light-lantern.webp', '/assets/images/objects/light-lantern-wide.webp'
];
/* The installed app stores all pictures of the study pages, so it is also complete on a day without internet. It names its look (dark or light) and the width of its screen; see the end of assets/js/qsa-lite.js. */
const OBJECTS = ['compass', 'stopwatch', 'bars', 'hourglass', 'cradle', 'chest', 'clip', 'abacus', 'gyro', 'flask', 'solid', 'dna', 'book', 'akshar'];
const TILES = ['gyro', 'flask', 'solid', 'dna', 'book', 'akshar'], GOALS = ['set-wb', 'set-jee', 'set-neet'];
const appPictures = ({ light, width }) => {
  const day = light ? 'light-' : '', from = (px, name) => name + (width > px ? '-wide' : '');
  return [...GOALS.map(n => 'images/study/' + from(760, day + n)), ...TILES.map(n => 'images/study/' + day + n), ...OBJECTS.map(n => 'images/objects/' + from(900, day + n)), 'videos/prism' + (width > 700 ? '' : '-phone')].map(n => '/assets/' + n + '.webp');
};
/* Never stored: 3D code and models, videos, and the big stills of the opening. */
const SKIP = /^\/assets\/(videos\/.*\.(mp4|webm)|js\/vendor|js\/scene|js\/qsa-opening|models|images\/scene\/(opening|app))/;

/* Some hosts answer /about.html with a redirect to /about. A redirected answer cannot open a page later, so it is stored as a plain one. */
const plain = async response => response.redirected ? new Response(await response.blob(), { status: response.status, headers: response.headers }) : response;
const store = async (cache, url) => {
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) throw new Error(url + ' ' + response.status);
  await cache.put(url, await plain(response));
};

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => Promise.all(CORE.map(url => store(cache, url)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('qsa-') && key !== CACHE_NAME && key !== PICTURES).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('message', event => {
  const ask = event.data || {}; if (ask.qsa !== 'pictures') return;
  event.waitUntil((async () => { const cache = await caches.open(PICTURES); for (const url of appPictures(ask)) if (!await cache.match(url)) { const response = await fetch(url); if (response.ok) await cache.put(url, await plain(response)); } })().catch(() => {})); // one after the other; the next start goes on where this one stopped
});

/* Online, everybody gets the newest file. If the internet has not answered after PATIENCE and there is a copy, the copy is shown.
   For the next half a minute the copies come at once, without asking the weak line again. After that the internet gets a new chance. */
const PATIENCE = 2500; let weakUntil = 0;
const later = ms => new Promise(done => setTimeout(() => done('late'), ms));
const find = async (request, url, page) => page ? await caches.match(url.pathname) || await caches.match(url.pathname.replace(/\/$/, '') + '.html') : caches.match(request);
const broken = response => response.status >= 400 && response.status !== 404 && response.status !== 410;

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url), page = request.mode === 'navigate';
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/') || SKIP.test(url.pathname)) return;
  const weak = Date.now() < weakUntil; let kept;
  const load = () => { const answer = fetch(request).then(response => {
    if (response.status === 200 && response.type === 'basic' && response.headers.get('cache-control') !== 'no-store') {
      const copy = response.clone(); // a page is the same whatever stands behind its "?", so it is stored once
      kept = caches.open(url.pathname.startsWith('/assets/images/') ? PICTURES : CACHE_NAME).then(cache => cache.put(page ? url.pathname : request, copy)).catch(() => {});
    }
    return response;
  }); event.waitUntil(answer.then(() => kept, () => {})); return answer; };
  const early = weak ? null : load(); // asks the internet and looks for a copy at the same time
  event.respondWith((async () => {
    const copy = await find(request, url, page);
    if (copy && weak) return copy;
    const fresh = early || load();
    if (!copy) return fresh.catch(async () => (page && await caches.match('/offline.html')) || Response.error());
    const first = await Promise.race([fresh.catch(() => null), later(PATIENCE)]);
    if (first === 'late') { weakUntil = Date.now() + 30000; return copy; }
    return first && !broken(first) ? first : copy;
  })());
});
