/* Formwala.in Service Worker — offline support + app-like caching */
var CACHE_NAME = "formwala-v10";
var PRECACHE_URLS = [
  "/",
  "/index.html",
  "/about.html",
  "/photo-resize-guide.html",
  "/ssc-photo-size.html",
  "/railway-photo-size.html",
  "/banking-photo-size.html",
  "/upsc-photo-size.html",
  "/passport-photo-size.html",
  "/neet-photo-size.html",
  "/jee-main-photo-size.html",
  "/ctet-photo-size.html",
  "/agniveer-photo-size.html",
  "/privacy.html",
  "/manifest.json",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(PRECACHE_URLS).catch(function () {
        /* Agar koi URL 404 ho toh install fail na ho */
        return Promise.resolve();
      });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  /* Sirf GET requests cache karein */
  if (req.method !== "GET") return;
  var url = new URL(req.url);

  /* CDN libraries — network first, phir cache (offline ke liye) */
  if (url.hostname === "cdnjs.cloudflare.com") {
    event.respondWith(
      caches.match(req).then(function (cached) {
        var fetchP = fetch(req).then(function (res) {
          if (res && res.status === 200) {
            var copy = res.clone();
            caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
          }
          return res;
        }).catch(function () { return cached; });
        return cached || fetchP;
      })
    );
    return;
  }

  /* Apni site — cache first, phir network */
  if (url.origin === location.origin) {
    event.respondWith(
      caches.match(req).then(function (cached) {
        if (cached) return cached;
        return fetch(req).then(function (res) {
          if (res && res.status === 200) {
            var copy = res.clone();
            caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
          }
          return res;
        }).catch(function () {
          /* Offline + not cached — homepage fallback */
          return caches.match("/");
        });
      })
    );
  }
});
