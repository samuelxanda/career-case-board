// Career Case Board — Service Worker
// Cache name with version for easy updates
const CACHE = "caseboard-v2";
const STATIC_ASSETS = [
  "career-caseboard-interactive.html",
  "manifest.json",
];

// Install: cache the static shell
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(STATIC_ASSETS);
    })()
  );
  self.skipWaiting();
});

// Activate: clean old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
      );
    })()
  );
  self.clients.claim();
});

// Fetch: network-first for API, cache-first for static
self.addEventListener("fetch", (event) => {
  const request = event.request;

  // The Cache API only supports GET. Let every other method (POST/PATCH/
  // DELETE the app uses to persist boards) pass straight through to the
  // network so cache.put() never throws on an unsupported request.
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // InsForge API requests — network-first with cache fallback
  if (url.hostname.includes("insforge.app")) {
    event.respondWith(networkFirst(request));
    return;
  }

  // Static assets (HTML, manifest) — cache-first
  event.respondWith(cacheFirst(request));
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response("Offline", { status: 503 });
  }
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    // Offline with nothing cached: hand back an empty result set. The app
    // reads the board list as a JSON array, so the shape must be an array
    // (not an object) or the fallback would be silently ignored.
    return new Response("[]", {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }
}
