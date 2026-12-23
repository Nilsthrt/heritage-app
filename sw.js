const CACHE_NAME = "heritage-pwa-v7";
const APP_FILES = ["./", "./index.html", "./manifest.json", "./icon.svg", "./heritage-atmosphere.css"];

async function decoratePage(response) {
  if (!response || !response.ok) return response;
  const html = await response.text();
  if (html.includes("heritage-atmosphere.css")) {
    return new Response(html, {status: response.status, statusText: response.statusText, headers: response.headers});
  }
  const decorated = html.replace("</head>", '  <link rel="stylesheet" href="./heritage-atmosphere.css?v=2">\n</head>');
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.set("content-type", "text/html; charset=utf-8");
  return new Response(decorated, {status: response.status, statusText: response.statusText, headers});
}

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

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).then(async response => {
        const page = await decoratePage(response.clone());
        const copy = page.clone();
        caches.open(CACHE_NAME).then(cache => cache.put("./index.html", copy));
        return page;
      }).catch(async () => {
        const cached = await caches.match("./index.html");
        return cached ? decoratePage(cached) : Response.error();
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