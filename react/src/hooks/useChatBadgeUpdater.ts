import { useEffect } from 'react';

async function updateChatBadgeDirectly() {
  try {
    const authRes = await fetch('/app/controller/checkAuth.php', { credentials: 'include' });
    const authData = await authRes.json();
    
    if (!authData.authenticated || !authData.user) {
      return;
    }

    const userId = authData.user.user_id;
    const role = authData.user.role;
    
    let url = `/api/chat/unread_count?userId=${userId}&role=${role}`;
    if (role === 'SELLER' && authData.user.store_id) {
      url += `&storeId=${authData.user.store_id}`;
    }
    
    const res = await fetch(url, { credentials: 'include' });
    const data = await res.json();
    
    if (data.success) {
      const unread = data.unread || 0;
      
      const badgeDesktop = document.getElementById('chat-badge');
      const badgeMobile = document.getElementById('chat-badge-mobile');
      
      if (badgeDesktop) {
        badgeDesktop.textContent = unread > 99 ? '99+' : unread;
        badgeDesktop.style.display = unread > 0 ? 'inline-flex' : 'none';
      }
      if (badgeMobile) {
        badgeMobile.textContent = unread > 99 ? '99+' : unread;
        badgeMobile.style.display = unread > 0 ? 'inline-flex' : 'none';
      }
      
      window.dispatchEvent(new CustomEvent('chatBadgeUpdated', { detail: { unread } }));
    }
  } catch (err) {
    console.error('[Badge Updater] Error:', err);
  }
}

export function useChatBadgeUpdater() {
  useEffect(() => {
    console.log('[Badge Updater] Initializing');
    
    const handleServiceWorkerMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'UPDATE_CHAT_BADGE') {
        console.log('[Badge Updater] Updating from SW message');
        updateChatBadgeDirectly();
      }
    };

    if (navigator.serviceWorker) {
      navigator.serviceWorker.addEventListener('message', handleServiceWorkerMessage);
    }

    return () => {
      navigator.serviceWorker?.removeEventListener('message', handleServiceWorkerMessage);
    };
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        console.log('[Badge Updater] Page visible, updating badge');
        updateChatBadgeDirectly();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);
}