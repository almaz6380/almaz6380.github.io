// Abschalt-Service-Worker: Die Web-Fassung ist nach https://wellapps.app/spiel/5 umgezogen.
// Löscht alle Caches, meldet sich ab und lädt offene Seiten neu, damit keine alte
// Fassung ohne Weiterleitung mehr aus dem Cache ausgeliefert wird.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
      await self.registration.unregister();
      const clients = await self.clients.matchAll({ type: 'window' });
      clients.forEach((c) => c.navigate(c.url).catch(() => {}));
    })(),
  );
});
