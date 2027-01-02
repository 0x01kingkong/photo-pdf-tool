/* Formwala.in Service Worker — offline support + app-like caching */
var CACHE_NAME = "formwala-v122";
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
  "/terms.html",
  "/merge-pdf.html",
  "/compress-pdf.html",
  "/compress-pdf-100kb.html",
  "/compress-pdf-200kb.html",
  "/photo-resize-100kb.html",
  "/signature-resize-20kb.html",
  "/signature-resize-10kb.html",
  "/photo-resize-50kb.html",
  "/photo-resize-20kb.html",
  "/ssc-signature-resize.html",
  "/up-police-photo-size.html",
  "/bpsc-photo-size.html",
  "/scan-enhance.html",
  "/id-card-collage.html",
  "/batch-scan.html",
  "/unlock-pdf.html",
  "/fill-pdf-form.html",
  "/aadhaar-mask.html",
  "/extract-images.html",
  "/bihar-police-photo-size.html",
  "/upsssc-photo-size.html",
  "/delhi-police-photo-size.html",
  "/bihar-ssc-photo-size.html",
  "/mp-police-photo-size.html",
  "/rajasthan-police-photo-size.html",
  "/uptet-photo-size.html",
  "/bihar-stet-photo-size.html",
  "/haryana-police-photo-size.html",
  "/punjab-police-photo-size.html",
  "/uttarakhand-police-photo-size.html",
  "/jharkhand-police-photo-size.html",
  "/cuet-photo-size.html",
  "/cmat-photo-size.html",
  "/ssc-gd-photo-size.html",
  "/nda-cds-photo-size.html",
  "/gate-photo-size.html",
  "/west-bengal-police-photo-size.html",
  "/assam-police-photo-size.html",
  "/odisha-police-photo-size.html",
  "/tamil-nadu-police-photo-size.html",
  "/kerala-police-photo-size.html",
  "/karnataka-police-photo-size.html",
  "/andhra-pradesh-police-photo-size.html",
  "/telangana-police-photo-size.html",
  "/maharashtra-police-photo-size.html",
  "/gujarat-police-photo-size.html",
  "/chhattisgarh-police-photo-size.html",
  "/goa-ssc-photo-size.html",
  "/osssc-mlt-photo-size.html",
  "/hppsc-allied-photo-size.html",
  "/hprca-forest-guard-photo-size.html",
  "/hprca-fireman-photo-size.html",
  "/uiic-assistant-photo-size.html",
  "/mppsc-photo-size.html",
  "/rcfl-operator-trainee-photo-size.html",
  "/npcil-stipendiary-trainee-photo-size.html",
  "/oicl-ao-photo-size.html",
  "/nabard-grade-a-photo-size.html",
  "/pan-card-photo-size.html",
  "/pspcl-clerk-photo-size.html",
  "/nlc-je-trainee-photo-size.html",
  "/barc-oces-photo-size.html",
  "/up-police-si-photo-size.html",
  "/manifest.json",
  "/favicon.svg",
  /* CDN libraries bhi precache — pehli baar offline khule toh bhi PDF tools chalein */
  "/pdf.min.js",
  "/pdf.worker.min.js",
  "/og-banner.png",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/split-pdf.html",
  "/rotate-pdf.html",
  "/pdf-to-jpg.html",
  "/jpg-to-pdf.html",
  "/organize-pdf.html",
  "/sign-pdf.html",
  "/crop-pdf.html",
  "/page-numbers.html",
  "/self-attested.html",
  "/police-photo-size.html",
  "/banking-exam-photo-size.html",
  "/crpf-paramedical-photo-size.html",
  "/ossc-je-photo-size.html",
  "/llms.txt",
  "/jspdf.umd.min.js",
  "/pdf-lib.min.js",
  "/jszip.min.js",
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      /* Ek-ek karke cache karo — ek URL fail ho toh baaki na rukein */
      return Promise.all(PRECACHE_URLS.map(function (u) {
        /* cache:'reload' — HTTP cache ka purana page precache me na ghuse,
           warna naya version aane par bhi purana page milta rehta hai */
        return cache.add(new Request(u, { cache: "reload" })).catch(function () { return Promise.resolve(); });
      }));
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

  /* Apni site ke HTML pages — network first, taaki nayi site turant mile;
     offline ho toh cache se chale. Baaki files (icon, manifest) cache first. */
  if (url.origin === location.origin) {
    var isPage = req.mode === "navigate" || /\.html$/.test(url.pathname) || url.pathname === "/";
    if (isPage) {
      event.respondWith(
        /* cache:'no-cache' — server se revalidate karo, HTTP cache ka
           purana HTML bina check kiye mat do (naya deploy turant mile) */
        fetch(req, { cache: "no-cache" }).then(function (res) {
          if (res && res.status === 200) {
            var copy = res.clone();
            caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
          }
          return res;
        }).catch(function () {
          return caches.match(req).then(function (cached) {
            return cached || caches.match("/");
          });
        })
      );
      return;
    }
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
          return caches.match("/");
        });
      })
    );
  }
});
