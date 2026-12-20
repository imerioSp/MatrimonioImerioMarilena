/**
 * Matrimonio Imerio & Marilena · service worker minimo
 *
 * - precache degli asset principali del sito;
 * - cache-first per CSS, JS, font e immagini;
 * - network-first per la pagina (index.html), con fallback alla copia in cache;
 * - le chiamate a /api/ (RSVP) non vengono mai intercettate: restano sempre online.
 *
 * Vive nella radice del sito (non in js/) perché un service worker controlla
 * solo la propria cartella e quelle sotto: da /js/ non potrebbe servire index.html,
 * e GitHub Pages non permette di allargare lo scope con Service-Worker-Allowed.
 */

const CACHE_NAME = "im-wedding-v1";

const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/fonts.css",
  "./css/style.css",
  "./css/a11y.css",
  "./js/main.js",
  "./js/rsvp.js",
  "./js/calendar.js",
  "./js/ics.js",
  "./js/events-config.js",
  "./assets/img/favicon.png",
  "./assets/img/logo-im.png",
  "./assets/img/icon-192.png",
  "./assets/img/icon-512.png",
  "./assets/fonts/cormorant-garamond-var-normal-latin.woff2",
  "./assets/fonts/cormorant-garamond-var-italic-latin.woff2",
  "./assets/fonts/cormorant-garamond-var-normal-latin-ext.woff2",
  "./assets/fonts/cormorant-garamond-var-italic-latin-ext.woff2",
  "./assets/fonts/playfair-display-var-normal-latin.woff2",
  "./assets/fonts/playfair-display-var-normal-latin-ext.woff2"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      // allSettled: un singolo asset mancante non blocca l'installazione
      .then((cache) => Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // RSVP e funzioni serverless: sempre rete, mai cache.
  if (url.pathname.includes("/api/")) return;

  // Pagina: network-first, così gli aggiornamenti arrivano subito;
  // offline si riapre l'ultima copia salvata.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches
            .match(request)
            .then((cached) => cached || caches.match("./index.html"))
            .then((cached) => cached || caches.match("./"))
        )
    );
    return;
  }

  // CSS, JS, font, immagini: cache-first, poi rete (e la copia buona finisce in cache).
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response && response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
    )
  );
});
