/* ===== Service worker: keeps the site's files on the visitor's device =====

   - Pages, styles and pictures that have been opened once load instantly next time,
     and still open on a weak or dropped connection.
   - It updates itself quietly in the background.
   - It only runs on the live https site (see the end of scripts.js).

   WHEN YOU CHANGE THE SITE: change VERSION below and the ?v=24 numbers on CSS and JS
   links in the HTML, so visitors get the new files. */

const VERSION = 'auragreen-v22';

const PRECACHE = [
    'index.html',
    'design-build.html',
    'agriculture.html',
    'contact.html',
    '404.html',
    'manifest.webmanifest',
    'style.css?v=24',
    'theme.js?v=24',
    'tracking.js?v=24',
    'scripts.js?v=24',
    'images/homepage-agriculture-feed.jpeg',
    'images/how-it-works-planning.jpg',
    'images/WhatsApp Image 2026-11-28 at 19.10.04.jpeg',
    'images/WhatsApp Image 2026-11-28 at 19.11.14.jpeg',
    'images/logo-horizontal.webp',
    'images/logo-horizontal.png',
    'images/logo.webp',
    'images/favicon.png',
    'images/icon-192.png',
    'images/icon-512.png'
];

self.addEventListener('install', function (event) {
    event.waitUntil(
        caches.open(VERSION)
            .then(function (cache) {
                /* One missing file must not stop the whole worker from installing */
                return Promise.all(PRECACHE.map(function (file) {
                    return cache.add(file).catch(function () { /* skip a file that is not there */ });
                }));
            })
            .then(function () { return self.skipWaiting(); })
    );
});

self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches.keys()
            .then(function (keys) {
                return Promise.all(keys.filter(function (k) { return k !== VERSION; })
                    .map(function (k) { return caches.delete(k); }));
            })
            .then(function () { return self.clients.claim(); })
    );
});

/* A page address like contact.html?service=Crop%20production is stored as plain contact.html */
function cacheKey(request) {
    if (request.mode !== 'navigate') {
        return request;
    }
    const url = new URL(request.url);
    let path = url.pathname;
    if (path.endsWith('/')) {
        path += 'index.html';
    }
    return new Request(url.origin + path);
}

self.addEventListener('fetch', function (event) {
    const request = event.request;
    if (request.method !== 'GET') {
        return;
    }
    const address = new URL(request.url);
    if (address.origin !== self.location.origin) {
        return;   /* fonts, Meta Pixel and Google Analytics are handled by the browser */
    }
    if (address.pathname.indexOf('/api/') !== -1 || address.pathname.indexOf('/admin') !== -1) {
        return;   /* when the backend is added: private data is never stored on the device */
    }

    const key = cacheKey(request);

    event.respondWith(
        caches.open(VERSION).then(function (cache) {
            return cache.match(key).then(function (cached) {
                /* show what we have straight away, and refresh it in the background */
                const fresh = fetch(request).then(function (response) {
                    if (response && response.status === 200 && response.type === 'basic') {
                        cache.put(key, response.clone());
                    }
                    return response;
                }).catch(function () {
                    return cached;
                });
                return cached || fresh;
            });
        })
    );
});