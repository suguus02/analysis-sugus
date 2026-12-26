// SCRIMS · recibe los avisos aunque la app esté cerrada
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch { /* */ }
  e.waitUntil(self.registration.showNotification(d.title || 'Scrims', { body: d.body || '', tag: d.tag, icon: d.icon || 'icon-192.png', badge: 'badge.png', data: d }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const d = e.notification.data || {};
  const url = new URL(d.admin ? 'panel.html' : './?team=' + encodeURIComponent(d.code || '') + '#' + (d.view || '') + '@' + (d.team || ''), self.registration.scope).href;
  e.waitUntil((async () => {
    const page = d.admin ? /(panel|coach)\.html/ : /\/(index\.html)?(\?|#|$)/;
    for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) {
      if (c.url.startsWith(self.registration.scope) && page.test(c.url)) { await c.focus(); c.postMessage({ view: (d.view || '') + '@' + (d.team || '') }); return; }
    }
    await self.clients.openWindow(url);
  })());
});
