const CACHE_VER = "ky-farms-v1";
const STATIC_CACHE = `${CACHE_VER}-static`;
const PAGES_CACHE = `${CACHE_VER}-pages`;

// ── Install ──────────────────────────────────────────────────────────────────
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((c) => c.addAll(["/logo.png"]))
      .then(() => self.skipWaiting())
  );
});

// ── Activate: remove stale caches ────────────────────────────────────────────
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("ky-farms-") && !k.startsWith(CACHE_VER))
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

// ── Fetch ─────────────────────────────────────────────────────────────────────
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never intercept Supabase or external API calls
  if (
    url.hostname.includes("supabase.co") ||
    url.hostname.includes("open-meteo.com") ||
    url.hostname.includes("open.er-api.com")
  ) {
    return;
  }

  // /_next/static/ — content-hashed, safe to cache forever (CacheFirst)
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            const clone = res.clone();
            caches.open(STATIC_CACHE).then((c) => c.put(request, clone));
            return res;
          })
      )
    );
    return;
  }

  // Everything else same-origin (pages, RSC payloads, icons) — NetworkFirst
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          // Only cache successful responses
          if (res.ok) {
            const clone = res.clone();
            caches.open(PAGES_CACHE).then((c) => c.put(request, clone));
          }
          return res;
        })
        .catch(() => caches.match(request))
    );
  }
});
