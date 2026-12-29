// Migration for browsers with the former image proxy registered at scope "/".
// The app no longer registers this worker. An update check loads this file
// (including old ?apiBaseUrl=... URLs) and retires that registration.
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  const registration = self.registration;
  // Firebase messaging also uses "/". Never unregister a replacement worker.
  const workers = [registration.active, registration.waiting, registration.installing];
  if (registration.active?.scriptURL === self.location.href &&
      workers.every(worker => !worker || worker.scriptURL === self.location.href)) {
    event.waitUntil(registration.unregister());
  }
});
