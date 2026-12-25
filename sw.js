const CACHE_NAME = "heritage-pwa-v96";
const APP_FILES = ["./", "./index.html", "./manifest.json", "./icon.svg", "./heritage-refresh.css?v=2", "./heritage-ui-v3.css?v=28", "./heritage-calendar.css?v=12", "./heritage-fit.css?v=18", "./heritage-exos.css?v=1", "./heritage-exos.js?v=1", "./ex/incline-dumbbell-press-t.jpg", "./ex/butterfly-t.jpg", "./ex/low-cable-crossover-t.jpg", "./ex/seated-dumbbell-press-t.jpg", "./ex/standing-low-pulley-deltoid-raise-t.jpg", "./ex/triceps-pushdown-t.jpg", "./ex/cable-rope-overhead-triceps-extension-t.jpg", "./ex/pullups-t.jpg", "./ex/bent-over-barbell-row-t.jpg", "./ex/one-arm-dumbbell-row-t.jpg", "./ex/face-pull-t.jpg", "./ex/incline-dumbbell-curl-t.jpg", "./ex/cable-hammer-curls-rope-attachment-t.jpg", "./ex/cable-crunch-t.jpg", "./ex/barbell-squat-t.jpg", "./ex/leg-press-t.jpg", "./ex/leg-extensions-t.jpg", "./ex/lying-leg-curls-t.jpg", "./ex/hanging-leg-raise-t.jpg", "./ex/barbell-incline-bench-press-medium-grip-t.jpg", "./ex/v-bar-pulldown-t.jpg", "./ex/lying-t-bar-row-t.jpg", "./ex/seated-side-lateral-raise-t.jpg", "./ex/ez-bar-curl-t.jpg", "./ex/ez-bar-skullcrusher-t.jpg", "./ex/romanian-deadlift-t.jpg", "./ex/barbell-hip-thrust-t.jpg", "./ex/split-squat-with-dumbbells-t.jpg", "./ex/seated-leg-curl-t.jpg", "./ex/cable-hip-adduction-t.jpg", "./ex/plank-t.jpg", "./ex/incline-dumbbell-press-0.jpg", "./ex/incline-dumbbell-press-1.jpg", "./ex/butterfly-0.jpg", "./ex/butterfly-1.jpg", "./ex/low-cable-crossover-0.jpg", "./ex/low-cable-crossover-1.jpg", "./ex/seated-dumbbell-press-0.jpg", "./ex/seated-dumbbell-press-1.jpg", "./ex/standing-low-pulley-deltoid-raise-0.jpg", "./ex/standing-low-pulley-deltoid-raise-1.jpg", "./ex/triceps-pushdown-0.jpg", "./ex/triceps-pushdown-1.jpg", "./ex/cable-rope-overhead-triceps-extension-0.jpg", "./ex/cable-rope-overhead-triceps-extension-1.jpg", "./ex/pullups-0.jpg", "./ex/pullups-1.jpg", "./ex/bent-over-barbell-row-0.jpg", "./ex/bent-over-barbell-row-1.jpg", "./ex/one-arm-dumbbell-row-0.jpg", "./ex/one-arm-dumbbell-row-1.jpg", "./ex/face-pull-0.jpg", "./ex/face-pull-1.jpg", "./ex/incline-dumbbell-curl-0.jpg", "./ex/incline-dumbbell-curl-1.jpg", "./ex/cable-hammer-curls-rope-attachment-0.jpg", "./ex/cable-hammer-curls-rope-attachment-1.jpg", "./ex/cable-crunch-0.jpg", "./ex/cable-crunch-1.jpg", "./ex/barbell-squat-0.jpg", "./ex/barbell-squat-1.jpg", "./ex/leg-press-0.jpg", "./ex/leg-press-1.jpg", "./ex/leg-extensions-0.jpg", "./ex/leg-extensions-1.jpg", "./ex/lying-leg-curls-0.jpg", "./ex/lying-leg-curls-1.jpg", "./ex/hanging-leg-raise-0.jpg", "./ex/hanging-leg-raise-1.jpg", "./ex/barbell-incline-bench-press-medium-grip-0.jpg", "./ex/barbell-incline-bench-press-medium-grip-1.jpg", "./ex/v-bar-pulldown-0.jpg", "./ex/v-bar-pulldown-1.jpg", "./ex/lying-t-bar-row-0.jpg", "./ex/lying-t-bar-row-1.jpg", "./ex/seated-side-lateral-raise-0.jpg", "./ex/seated-side-lateral-raise-1.jpg", "./ex/ez-bar-curl-0.jpg", "./ex/ez-bar-curl-1.jpg", "./ex/ez-bar-skullcrusher-0.jpg", "./ex/ez-bar-skullcrusher-1.jpg", "./ex/romanian-deadlift-0.jpg", "./ex/romanian-deadlift-1.jpg", "./ex/barbell-hip-thrust-0.jpg", "./ex/barbell-hip-thrust-1.jpg", "./ex/split-squat-with-dumbbells-0.jpg", "./ex/split-squat-with-dumbbells-1.jpg", "./ex/seated-leg-curl-0.jpg", "./ex/seated-leg-curl-1.jpg", "./ex/cable-hip-adduction-0.jpg", "./ex/cable-hip-adduction-1.jpg", "./ex/plank-0.jpg", "./ex/plank-1.jpg", "./heritage-body.css?v=5", "./heritage-body.js?v=2",  "./heritage-plan.css?v=2", "./heritage-plan.js?v=3", "./heritage-custom.css?v=2", "./heritage-custom.js?v=2", "./heritage-end.css?v=2", "./heritage-end.js?v=2", "./heritage-guide.css?v=1", "./heritage-guide.js?v=1", "./heritage-screen.js?v=1", "./heritage-session.css?v=3", "./heritage-banner.jpg?v=2", "./heritage-pages.js?v=5", "./heritage-programs.js?v=1"];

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
