// Service worker da ODDSLAB: só recebe e mostra notificações (não guarda nada em cache).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || 'ODDSLAB', { body: d.body || '', icon: '/icon-192.png', badge: '/favicon-32.png', tag: d.tag || 'oddslab', data: { url: d.url || '/?app=1' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/?app=1';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((L) => { for (const c of L) { if ('focus' in c) return c.focus(); } return self.clients.openWindow(url); }));
});
