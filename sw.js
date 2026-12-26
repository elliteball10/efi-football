const CACHE = "efi-v05-shell";
self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([
    "./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./efi-v05.js"
  ])));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  const isAppPage = event.request.mode === "navigate" && url.origin === self.location.origin;
  event.respondWith((async () => {
    const cached = await caches.match(event.request);
    let response = cached || await fetch(event.request);
    if (isAppPage) {
      const html = await response.clone().text();
      if (!html.includes("efi-v05.js")) {
        const injected = html.replace("</body>", '<script src="./efi-v05.js"></script></body>');
        return new Response(injected, {headers: {"Content-Type":"text/html; charset=utf-8", "Cache-Control":"no-cache"}});
      }
    }
    return response;
  })());
});
