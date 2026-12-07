self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  // Deja pasar todas las peticiones directo al servidor PHP/MySQL
  event.respondWith(fetch(event.request));
});