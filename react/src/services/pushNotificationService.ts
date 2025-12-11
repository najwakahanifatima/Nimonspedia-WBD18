class PushNotificationService {
  private swRegistration: ServiceWorkerRegistration | null = null;
  private isInitialized = false;

// Initialize the push notification service
// Requests permission and registers service worker if needed
  async init(): Promise<boolean> {
    if (this.isInitialized) {
      return true;
    }

    try {
      // Check if service workers are supported
      if (!('serviceWorker' in navigator)) {
        console.warn('Service Workers are not supported in this browser');
        return false;
      }

      // Check if push notifications are supported
      if (!('PushManager' in window)) {
        console.warn('Push notifications are not supported in this browser');
        return false;
      }

      // Get service worker registration with timeout
      this.swRegistration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<ServiceWorkerRegistration>((_, reject) =>
          setTimeout(() => reject(new Error('Service worker ready timeout')), 5000)
        )
      ]);

      // Request notification permission if not already granted
      if (Notification.permission === 'default') {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
          console.warn('Notification permission denied');
          return false;
        }
      }

      this.isInitialized = true;
      console.log('Push notification service initialized');
      return true;
    } catch (error) {
      console.error('Failed to initialize push notification service:', error);
      return false;
    }
  }

  // Check if notifications are enabled
  isEnabled(): boolean {
    return Notification.permission === 'granted';
  }

  // Request notification permission
  async requestPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      console.warn('Notifications not supported');
      return 'denied';
    }

    return await Notification.requestPermission();
  }

  // Show a local notification
  async showNotification(
    titleOrOptions: string | NotificationOptions & { title: string },
    options?: NotificationOptions
  ): Promise<void> {
    if (!this.isInitialized) {
      await this.init();
    }

    if (!this.isEnabled()) {
      console.warn('Notifications are not enabled');
      return;
    }

    try {
      let title: string;
      let notificationOptions: NotificationOptions;

      if (typeof titleOrOptions === 'string') {
        title = titleOrOptions;
        notificationOptions = options || {};
      } else {
        title = titleOrOptions.title;
        const { title: _, ...rest } = titleOrOptions;
        notificationOptions = rest;
      }

      if (this.swRegistration) {
        await this.swRegistration.showNotification(title, {
          icon: '/favicon.svg',
          badge: '/favicon.svg',
          ...notificationOptions,
        });
      } else {
        // Fallback to regular notification if service worker not available
        new Notification(title, notificationOptions);
      }
    } catch (error) {
      console.error('Failed to show notification:', error);
    }
  }

  // TO DO: Subscribe to push notifications
  // Requires VAPID keys configuration on the server
  // async subscribeToPush(vapidPublicKey?: string): Promise<PushSubscription | null> {
  //   if (!this.isInitialized) {
  //     await this.init();
  //   }

  //   if (!this.swRegistration) {
  //     console.error('Service worker not registered');
  //     return null;
  //   }

  //   try {
  //     const subscription = await this.swRegistration.pushManager.subscribe({
  //       userVisibleOnly: true,
  //       applicationServerKey: vapidPublicKey ? this.urlBase64ToUint8Array(vapidPublicKey) : undefined,
  //     });

  //     console.log('Push subscription successful:', subscription);
  //     return subscription;
  //   } catch (error) {
  //     console.error('Failed to subscribe to push notifications:', error);
  //     return null;
  //   }
  // }

  // Unsubscribe from push notifications
  async unsubscribeFromPush(): Promise<boolean> {
    if (!this.swRegistration) {
      return false;
    }

    try {
      const subscription = await this.swRegistration.pushManager.getSubscription();
      if (subscription) {
        await subscription.unsubscribe();
        console.log('Unsubscribed from push notifications');
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to unsubscribe from push notifications:', error);
      return false;
    }
  }

  // Get current push subscription
  async getSubscription(): Promise<PushSubscription | null> {
    if (!this.swRegistration) {
      return null;
    }

    try {
      return await this.swRegistration.pushManager.getSubscription();
    } catch (error) {
      console.error('Failed to get push subscription:', error);
      return null;
    }
  }

  // Helper to convert VAPID key
  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }
}

export const pushNotificationService = new PushNotificationService();
