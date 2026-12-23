const CACHE_NAME = "alg-note-v290";
const APP_SHELL = [
  "./",
  "./index.html",
  "./alg-slide.html",
  "./icon-192.png",
  "./icon-512.png",
  "./images/flag-ko.svg",
  "./images/flag-ja.svg",
  "./manifest.webmanifest",
  "./css/style.css",
  "./css/oll-pll-slide.css",
  "./js/storage.js",
  "./js/data.js",
  "./js/normalize.js",
  "./js/oll-pll-slide.js",
  "./js/slide-page.js",
  "./js/slide-library-window.js",
  "./js/render.js",
  "./js/move-count.js",
  "./js/image-store.js",
  "./js/custom-json.js",
  "./js/image-defaults.js",
  "./js/case-player.js",
  "./js/app.js",
  "./js/preset-drag.js",
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      caches.keys().then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
      )),
      self.clients.claim(),
    ]),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);

  if (url.origin === self.location.origin && url.pathname.includes("/images/themes/") && url.pathname.endsWith(".png")) {
    event.respondWith(
      caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })),
    );
    return;
  }

  if (url.origin === self.location.origin && url.pathname.endsWith("/js/data.js")) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => caches.match(event.request)),
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request);
    }),
  );
});
