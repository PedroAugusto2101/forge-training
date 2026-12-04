"use strict";
// Bump CACHE_VERSION whenever any shipped file changes. Waiting updates need user consent.
const CACHE_VERSION = "v2.0.0";
const CACHE_PREFIX = "forge-" + self.registration.scope + "-";
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;
const CORE = [
  "./",
  "./index.html",
  "./program-v2.js",
  "./intervals.js",
  "./validation-v2.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE)));
  // No skipWaiting: never replace an active app during a workout.
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter(
              (name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME,
            )
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    url.origin !== self.location.origin ||
    !url.href.startsWith(self.registration.scope)
  )
    return;
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Cache-first keeps HTML and assets on the same version until an explicit update.
      const cached = await cache.match(event.request, { ignoreSearch: true });
      if (cached) return cached;
      if (event.request.mode === "navigate")
        return (await cache.match("./index.html")) || fetch(event.request);
      return fetch(event.request);
    }),
  );
});
