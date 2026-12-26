const CACHE_NAME = "heritage-pwa-v134";
const APP_FILES = ["./", "./index.html", "./manifest.json", "./icon.svg", "./heritage-session-text.js?v=1", "./heritage-refresh.css?v=2", "./heritage-ui-v3.css?v=29", "./heritage-calendar.css?v=12", "./heritage-fit.css?v=18", "./heritage-exos.css?v=2", "./heritage-exos.js?v=2", "./heritage-import.js?v=1", "./heritage-comfort.css?v=4", "./heritage-comfort.js?v=3", "./heritage-body.css?v=7", "./heritage-body.js?v=3",  "./heritage-plan.css?v=2", "./heritage-plan.js?v=3", "./heritage-custom.css?v=7", "./heritage-custom.js?v=7", "./heritage-end.css?v=2", "./heritage-end.js?v=8", "./heritage-guide.css?v=3", "./heritage-harmony.css?v=12", "./heritage-guide.js?v=3", "./heritage-screen.js?v=1", "./heritage-session.css?v=3", "./heritage-banner.jpg?v=2", "./heritage-pages.js?v=10", "./heritage-programs.js?v=1", "./heritage-scrub.js?v=1", "./heritage-notes.js?v=3", "./heritage-import.js?v=1", "./heritage-run.js?v=2", "./heritage-cycles.js?v=5", "./heritage-muscles.js?v=9", "./heritage-stats.js?v=10", "./heritage-stats.css?v=8", "./heritage-gym.js?v=3", "./heritage-gym.css?v=5"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_FILES.map(url => new Request(url, { cache: "reload" })))));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request.url, { cache: "no-cache" }).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put("./index.html", copy));
        }
        return response;
      }).catch(async () => {
        return (await caches.match("./index.html")) || Response.error();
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
