self.addEventListener('push', event => {
  let d = {};
  try { d = event.data.json().data || {}; } catch (e) {}
  event.waitUntil(self.registration.showNotification(
    d.title || 'School of Communicators', {
      body: d.body || 'Your teacher is calling.',
      tag: 'call',
      renotify: true,
      requireInteraction: true,
      vibrate: [300, 150, 300],
      data: { url: d.url || 'sala.html?answer=1' }
    }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL(event.notification.data.url, self.location.href).href;
  event.waitUntil(clients.openWindow(url));
});
