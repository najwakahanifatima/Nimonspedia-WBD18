// service Worker for handling push notifications
self.addEventListener('push', (event) => {
  console.log("RAW PUSH DATA:", event.data);

  let txt = event.data ? event.data.text() : null;
  console.log("PUSH TEXT:", txt);
  
  const data = event.data?.json() || {};
  const options = {
    body: data.body || 'Anda memiliki pesan baru',
    icon: '/icon.png',
    badge: '/badge.png',
    tag: 'chat-notification',
    requireInteraction: false,
    actions: [
      {
        action: 'open',
        title: 'Buka',
      },
    ],
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'Pesan Baru', options)
  );
});

// handel notification click
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'open' || !event.action) {
    // open chat page
    event.waitUntil(
      clients.matchAll({ type: 'window' }).then((clientList) => {
        // check if there's already a window/tab open with the chat page
        for (let i = 0; i < clientList.length; i++) {
          const client = clientList[i];
          if (client.url.includes('/chat') && 'focus' in client) {
            return client.focus();
          }
        }
        // if not, open a new window/tab with the chat page
        if (clients.openWindow) {
          return clients.openWindow('/chat');
        }
      })
    );
  }
});

// notification close
self.addEventListener('notificationclose', (event) => {
  console.log('Notification closed:', event.notification.tag);
});
