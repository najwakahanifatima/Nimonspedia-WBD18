import { useEffect, useState } from 'react';
import axios from 'axios';
import { pushNotificationService } from '../services/pushNotificationService';
import { useSocket } from '../contexts/SocketContext';

// Global chat listener hook
export function useGlobalChatListener() {
  const { socket } = useSocket();
  const [user, setUser] = useState<any>(null);

  // Initialize push notifications and get user data
  useEffect(() => {
    const initialize = async () => {
      try {
        // Check authentication
        const authRes = await axios.get('/app/controller/checkAuth.php');
        if (!authRes.data.authenticated) {
          console.log('[Global Chat] User not authenticated');
          return;
        }

        const userData = authRes.data.user;
        setUser(userData);
        console.log('[Global Chat] User authenticated:', userData.user_id);

        // Initialize push notifications
        await pushNotificationService.init();
      } catch (error) {
        console.error('[Global Chat] Initialization error:', error);
      }
    };

    initialize();
  }, []);

  // Listen for chat room updates
  useEffect(() => {
    if (!socket || !user) return;

    const handleChatRoomUpdated = async (data: any) => {
      console.log('[Global Chat] Room updated:', data);

      // Update chat badge
      window.updateChatBadge?.();
      const isOnChatPage = window.location.pathname === '/chat';

      if (!isOnChatPage && data.lastMessage) {
        // Fetch sender name
        let senderName = 'Pesan Baru';
        try {
          const roomsRes = await axios.get('/api/chat/rooms', {
            params: {
              userId: user.user_id,
              role: user.role,
              storeId: user.role === 'SELLER' ? user.store_id : undefined
            }
          });
          const rooms = roomsRes.data.data || [];
          const room = rooms.find((r: any) =>
            r.store_id === data.storeId && r.buyer_id === data.buyerId
          );

          if (room) {
            senderName = user.role === 'BUYER' ? room.store_name : room.buyer_name;
          }
        } catch (err) {
          console.error('Failed to fetch sender name:', err);
        }

        // Store the chat info in localStorage
        localStorage.setItem('pendingChatNotification', JSON.stringify({
          storeId: data.storeId,
          buyerId: data.buyerId,
          timestamp: Date.now()
        }));

        pushNotificationService.showNotification({
          title: senderName || 'Pesan Baru',
          body: data.lastMessage,
          tag: `chat-${data.storeId}-${data.buyerId}`, // Prevent duplicate notifications
          data: {
            storeId: data.storeId,
            buyerId: data.buyerId,
          },
        });
      }
    };

    socket.on('chat_room_updated', handleChatRoomUpdated);

    return () => {
      socket.off('chat_room_updated', handleChatRoomUpdated);
    };
  }, [socket, user]);
}
