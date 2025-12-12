self.addEventListener('push', (event) => {
  // Service Worker Push Event for Notif
  console.log("RAW PUSH DATA:", event.data);

  const data = event.data?.json() || {};
  const notificationType = data.type || 'chat';

  // Determine notification tag and actions based on type
  let tag, requireInteraction, actions;

  switch (notificationType) {
    case 'chat':
      tag = 'chat-notification';
      requireInteraction = false;
      actions = [
        { action: 'open', title: 'Buka Chat' },
        { action: 'close', title: 'Tutup' }
      ];
      break;

    case 'auction_outbid':
      tag = 'auction-outbid';
      requireInteraction = true;
      actions = [
        { action: 'open', title: 'Lihat Lelang' },
        { action: 'close', title: 'Tutup' }
      ];
      break;

    case 'auction_win':
      tag = 'auction-win';
      requireInteraction = true;
      actions = [
        { action: 'open', title: 'Lihat Pesanan' },
        { action: 'close', title: 'Tutup' }
      ];
      break;

    case 'auction_ending_soon':
      tag = 'auction-ending';
      requireInteraction = true;
      actions = [
        { action: 'open', title: 'Bid Sekarang' },
        { action: 'close', title: 'Tutup' }
      ];
      break;

    case 'auction_started':
      tag = 'auction-started';
      requireInteraction = true;
      actions = [
        { action: 'open', title: 'Lihat Lelang' },
        { action: 'close', title: 'Tutup' }
      ];
      break;

    case 'order':
      tag = 'order-notification';
      requireInteraction = false;
      actions = [
        { action: 'open', title: 'Lihat Pesanan' },
        { action: 'close', title: 'Tutup' }
      ];
      break;

    default:
      tag = 'general-notification';
      requireInteraction = false;
      actions = [
        { action: 'open', title: 'Buka' },
        { action: 'close', title: 'Tutup' }
      ];
  }

  const options = {
    body: data.body || 'Anda memiliki notifikasi baru',
    icon: data.icon || '/icon.png',
    badge: data.badge || '/badge.png',
    tag,
    requireInteraction,
    actions,
    data: data.data || {}, // Store notification data for click handling
    vibrate: [200, 100, 200], // Vibration pattern
    renotify: true, // Show notification even if one with same tag exists
  };

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(data.title || 'Notifikasi Baru', options),
      // Notify all clients to update badges
      self.clients.matchAll({ includeUncontrolled: true, type: 'window' }).then((clients) => {
        clients.forEach((client) => {
          client.postMessage({
            type: notificationType === 'chat' ? 'UPDATE_CHAT_BADGE' : 'UPDATE_NOTIFICATION_BADGE',
            notificationType,
            data: data.data
          });
        });
      })
    ])
  );
});

// handle notification click
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  // Handle close action
  if (event.action === 'close') {
    return;
  }

  // Get notification data
  const data = event.notification.data || {};
  const url = data.url || '/';

  // Open or focus appropriate page
  if (event.action === 'open' || !event.action) {
    event.waitUntil(
      clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
        // Check if there's already a window with the target URL
        for (let i = 0; i < clientList.length; i++) {
          const client = clientList[i];
          const clientUrl = new URL(client.url);
          const targetUrl = new URL(url, self.location.origin);

          // If same pathname, focus existing window
          if (clientUrl.pathname === targetUrl.pathname && 'focus' in client) {
            return client.focus();
          }
        }

        // If no matching window found, open new one
        if (clients.openWindow) {
          return clients.openWindow(url);
        }
      })
    );
  }
});

// notification close
self.addEventListener('notificationclose', (event) => {
  console.log('Notification closed:', event.notification.tag);
});
