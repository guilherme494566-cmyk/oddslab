// Service worker da ODDSLAB: notificações + abrir offline a última página vista (só páginas, nunca a API).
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

// Offline: só navegações. Com rede usa sempre a versão nova; sem rede mostra a última que viste.
const SHELL = 'oddslab-shell-1';
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || r.mode !== 'navigate') return;
  e.respondWith(fetch(r).then((res) => {
    if (res && res.ok) { const c = res.clone(); caches.open(SHELL).then((k) => k.put('/offline-shell', c)).catch(() => {}); }
    return res;
  }).catch(() => caches.open(SHELL).then((k) => k.match('/offline-shell')).then((m) => m || new Response('Sem ligação. Abre a ODDSLAB quando tiveres rede.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))));
});
