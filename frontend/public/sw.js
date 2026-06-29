// Scholr service worker — minimal, makes the app installable (PWA).
// Network-first pass-through; a real offline cache can be added later.

self.addEventListener("install", () => {
  self.skipWaiting()
})

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener("fetch", (event) => {
  // Let the network handle requests; fall back to cache if offline.
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  )
})
