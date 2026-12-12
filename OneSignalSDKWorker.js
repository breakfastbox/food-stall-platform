importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");

// Combined OneSignal + PWA worker. Keep a single worker registered at
// /food-stall-platform/ so offline support cannot replace push notifications.
const CACHE_NAME = "food-stall-shell-v7";
const APP_BASE = "/food-stall-platform/";
const SHELL = [
  APP_BASE + "stall.html",
  APP_BASE + "style.css",
  APP_BASE + "app.js",
  APP_BASE + "manifest.webmanifest",
  APP_BASE + "icons/app-icon.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key.startsWith("food-stall-shell-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  if (new URL(request.url).pathname.endsWith("/OneSignalSDKWorker.js")) return;

  event.respondWith(
    fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() =>
      caches.match(request).then(cached =>
        cached || (request.mode === "navigate" ? caches.match(APP_BASE + "stall.html") : Response.error())
      )
    )
  );
});
