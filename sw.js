const CACHE_NAME = "heritage-pwa-v181";
const APP_FILES = ["./", "./index.html", "./manifest.json", "./icon.svg", "./heritage-intro.js?v=2", "./heritage-runlog.js?v=1", "./heritage-runlog.css?v=1", "./heritage-machines.js?v=3", "./photos/machine-ecarte.jpg", "./photos/machine-rowing-assis.jpg", "./heritage-session-text.js?v=1", "./heritage-refresh.css?v=2", "./heritage-ui-v3.css?v=29", "./heritage-calendar.css?v=12", "./heritage-fit.css?v=21", "./heritage-exos.css?v=2", "./heritage-exos.js?v=7", "./heritage-import.js?v=1", "./heritage-comfort.css?v=4", "./heritage-comfort.js?v=3", "./heritage-body.css?v=8", "./heritage-body.js?v=3",  "./heritage-plan.css?v=2", "./heritage-plan.js?v=3", "./heritage-custom.css?v=8", "./heritage-custom.js?v=13", "./heritage-end.css?v=2", "./heritage-end.js?v=8", "./heritage-guide.css?v=3", "./heritage-harmony.css?v=12", "./heritage-guide.js?v=7", "./heritage-screen.js?v=1", "./heritage-session.css?v=4", "./heritage-banner.jpg?v=2", "./heritage-pages.js?v=10", "./heritage-programs.js?v=5", "./heritage-scrub.js?v=1", "./heritage-notes.js?v=4", "./heritage-run.js?v=2", "./heritage-cycles.js?v=5", "./heritage-muscles.js?v=11", "./heritage-stats.js?v=17", "./heritage-bath.js?v=4", "./heritage-caffeine.js?v=5", "./heritage-caffeine.css?v=4", "./heritage-bath.css?v=3", "./heritage-update.js?v=1", "./heritage-update.css?v=1", "./heritage-stats.css?v=9", "./heritage-gym.js?v=11", "./heritage-gym.css?v=11"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_FILES.map(url => new Request(url, { cache: "reload" })))));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  // Seulement les anciens caches de HÉRITAGE : les autres applications du même site gardent les leurs.
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("heritage-pwa-") && key !== CACHE_NAME).map(key => caches.delete(key)))));
  self.clients.claim();
});

const FONT_CACHE = "heritage-polices";
const WAIT = 2500; // au-delà, réseau trop faible : on ouvre la copie enregistrée.

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);

  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(caches.open(FONT_CACHE).then(cache => cache.match(event.request).then(cached => cached || fetch(event.request).then(response => {
      if (response.ok || response.type === "opaque") cache.put(event.request, response.clone());
      return response;
    }))));
    return;
  }
  if (url.origin !== self.location.origin) return;

  if (event.request.mode === "navigate") {
    const network = fetch(event.request.url, { cache: "no-cache" }).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put("./index.html", copy));
      }
      return response;
    });
    event.respondWith(caches.open(CACHE_NAME).then(cache => cache.match("./index.html")).then(saved => {
      if (!saved) return network;
      const slow = new Promise(resolve => setTimeout(() => resolve(saved), WAIT));
      return Promise.race([network.catch(() => saved), slow]);
    }));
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
