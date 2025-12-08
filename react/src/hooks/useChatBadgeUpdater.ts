import { useEffect } from 'react';

function updateBadgeSafely() {
  if (window.updateChatBadge) {
    window.updateChatBadge();
    console.log('Badge updated successfully');
    return true;
  } else {
    setTimeout(() => {
      if (window.updateChatBadge) {
        window.updateChatBadge();
        console.log('Badge updated successfully (after retry)');
      } else {
        console.error('window.updateChatBadge still not available after retry');
      }
    }, 500);
    return false;
  }
}

// hook to automatically update the chat badge in the navbar
export function useChatBadgeUpdater() {
  useEffect(() => {
    console.log('Initialized. window.updateChatBadge available:', !!window.updateChatBadge);
    const handleServiceWorkerMessage = (event: MessageEvent) => {
      console.log('[Badge Updater] Received SW message:', event.data);
      if (event.data && event.data.type === 'UPDATE_CHAT_BADGE') {
        console.log('[Badge Updater] Updating badge from SW message');
        updateBadgeSafely();
      }
    };

    if (navigator.serviceWorker) {
      navigator.serviceWorker.addEventListener('message', handleServiceWorkerMessage);
      console.log('[Badge Updater] Service worker message listener registered');
    } else {
      console.warn('[Badge Updater] Service worker not available');
    }

    return () => {
      navigator.serviceWorker?.removeEventListener('message', handleServiceWorkerMessage);
    };
  }, []);

  useEffect(() => {
    // update badge when page becomes visible
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        console.log('[Badge Updater] Page became visible, updating badge');
        updateBadgeSafely();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);
}
