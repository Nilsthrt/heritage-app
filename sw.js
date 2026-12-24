const CACHE_NAME = "heritage-pwa-v60";
const APP_FILES = ["./", "./index.html", "./manifest.json", "./icon.svg", "./heritage-refresh.css?v=3", "./heritage-ui-v3.css?v=36", "./heritage-calendar.css?v=1", "./heritage-layout.css?v=2", "./heritage-banner.css?v=1"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;

  const requestUrl = new URL(event.request.url);
  const isStylesheet = requestUrl.pathname.endsWith(".css");

  if (event.request.mode === "navigate" || isStylesheet) {
    event.respondWith(
      fetch(new Request(event.request, { cache: "no-store" })).then(response => {
        if (response.ok && event.request.mode === "navigate") {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put("./index.html", copy));
        }
        return response;
      }).catch(async () => {
        if (event.request.mode === "navigate") {
          return (await caches.match("./index.html")) || Response.error();
        }
        return (await caches.match(event.request)) || Response.error();
      })
    );
    return;
  }

  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
    }
    return response;
  })));
});
