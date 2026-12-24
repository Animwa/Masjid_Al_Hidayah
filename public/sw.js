const CACHE_NAME = "al-hidayah-shell-v2";
const STATIC_ASSETS = [
  "/manifest.json",
  "/offline.html",
  "/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/apple-touch-icon.png"
];

function isDevOrPreviewHost(hostname) {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]" ||
    hostname.startsWith("ais-dev-") ||
    hostname.startsWith("ais-pre-")
  );
}

self.addEventListener("install", (event) => {
  if (isDevOrPreviewHost(self.location.hostname)) {
    self.skipWaiting();
    return;
  }
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  if (isDevOrPreviewHost(self.location.hostname)) {
    event.waitUntil(
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
        .then(() => self.registration.unregister())
        .then(() => self.clients.claim())
        .catch(() => undefined)
    );
    return;
  }
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Bypass service worker cache entirely in local dev and AI Studio preview
  if (isDevOrPreviewHost(self.location.hostname)) return;

  // Never cache API routes, Vite dev internals, cross-origin endpoints, or auth requests
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;
  if (url.pathname.startsWith("/@")) return;
  if (url.pathname.startsWith("/src/")) return;
  if (url.pathname.startsWith("/node_modules/")) return;
  if (request.headers.has("authorization")) return;

  // Navigation requests: network-first, offline fallback only
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const offline = await caches.match("/offline.html");
        return offline || Response.error();
      })
    );
    return;
  }

  // Scripts & stylesheets: network-first so updated UI and colors always show immediately
  const isCodeAsset =
    url.pathname.startsWith("/assets/") || /\.(?:css|js|mjs)$/i.test(url.pathname);
  if (isCodeAsset) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Immutable icons & manifest: cache-first
  const isStaticAsset =
    STATIC_ASSETS.includes(url.pathname) || /\.(?:png|svg|ico|woff2?)$/i.test(url.pathname);
  if (!isStaticAsset) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(() => caches.match("/offline.html"));
    })
  );
});
