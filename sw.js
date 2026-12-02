const prefix = "print-track:" + self.registration.scope + ":";
const cacheName = prefix + "v1";
const files = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
const appURLs = new Set(files.map(file => new URL(file, self.registration.scope).href));

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(files.map(file => new Request(new URL(file, self.registration.scope), { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys())
      .filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  if (!appURLs.has(url.href)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      const response = await fetch(event.request);
      if (response.ok) {
        try { await cache.put(url.href, response.clone()); } catch {}
        return response;
      }
      return (await cache.match(url.href)) || response;
    } catch (error) {
      const saved = await cache.match(url.href);
      if (!saved) throw error;
      return saved;
    }
  })());
});
