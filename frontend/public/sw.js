/* global self, caches */
const CACHE_PREFIX = "ketabkadeh-offline-";
const CACHE_NAME = `${CACHE_PREFIX}v1`;
const OFFLINE_URL = "/offline.html";

// Only the explicitly public storefront routes get an offline fallback.
function isPublicNavigation(request) {
  if (request.method !== "GET" || request.mode !== "navigate") return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  return (
    url.pathname === "/" ||
    /^\/search\/?$/.test(url.pathname) ||
    /^\/(book|author|publisher)\/[^/]+\/?$/.test(url.pathname) ||
    /^\/category\/[^/]+(?:\/[^/]+)*\/?$/.test(url.pathname)
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Never precache an authenticated response, catalog HTML or API data.
    await cache.add(new Request(new URL(OFFLINE_URL, self.location.origin), { credentials: "omit", cache: "reload" }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  if (!isPublicNavigation(event.request)) return;

  event.respondWith((async () => {
    try {
      // Do not store fetched responses; preserve all HTTP statuses and redirects.
      return await fetch(event.request);
    } catch {
      const cache = await caches.open(CACHE_NAME);
      const page = await cache.match(OFFLINE_URL);
      return new Response(page ? page.body : "Offline", {
        status: 503,
        headers: {
          "Content-Type": page ? "text/html; charset=utf-8" : "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex",
        },
      });
    }
  })());
});
