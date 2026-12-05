
const CACHE_NAME = "not86-inventory-v2";

const FILES_TO_CACHE = [
    "./",
    "./index.html",
    "./CSS/style.css",
    "./js/firebase.js",
    "./js/auth.js",
    "./js/database.js",
    "./js/inventory.js",
    "./js/sales.js",
    "./js/customers.js",
    "./js/expenses.js",
    "./js/reports.js",
    "./js/dashboard.js",
    "./js/app.js",
    "./manifest.json",
    "./assets/icon-192.png",
    "./assets/icon-512.png"
];

// INSTALL
self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(FILES_TO_CACHE))
    );

    self.skipWaiting();
});

// ACTIVATE
self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys
                    .filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            )
        )
    );

    self.clients.claim();
});

// FETCH
self.addEventListener("fetch", event => {
    if (event.request.method !== "GET") return;

    const url = new URL(event.request.url);

    // Laging kunin ang latest HTML at JavaScript
    if (
        url.origin === self.location.origin &&
        (
            url.pathname.endsWith(".html") ||
            url.pathname.endsWith(".js")
        )
    ) {
        event.respondWith(
            fetch(event.request)
                .then(response => {
                    if (response.ok) {
                        const copy = response.clone();
                        caches.open(CACHE_NAME)
                            .then(cache => cache.put(event.request, copy));
                    }
                    return response;
                })
                .catch(() => caches.match(event.request))
        );
        return;
    }

    // Cache-first para sa ibang assets
    event.respondWith(
        caches.match(event.request).then(cached => {
            return cached || fetch(event.request);
        })
    );
});
