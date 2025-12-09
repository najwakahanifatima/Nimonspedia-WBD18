import { useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import axios from 'axios';
import { pushNotificationService } from '../services/pushNotificationService';

 // Global chat listener hook (establishes WebSocket connection and shows notifications across all pages)
export function useGlobalChatListener() {
  useEffect(() => {
    let socket: Socket | null = null;
    let user: any = null;

    const initializeGlobalChat = async () => {
      try {
        // Check authentication
        const authRes = await axios.get('/app/controller/checkAuth.php');
        if (!authRes.data.authenticated) {
          console.log('[Global Chat] User not authenticated, skipping socket connection');
          return;
        }

        user = authRes.data.user;
        console.log('[Global Chat] User authenticated:', user.user_id);

        // Initialize push notifications
        await pushNotificationService.init();

        // Create socket connection
        socket = io(window.location.origin, {
          path: '/socket.io/',
          withCredentials: true,
          auth: {
            userId: user.user_id,
            role: user.role,
            storeId: user.role === 'SELLER' ? user.store_id : undefined,
          },
        });

        socket.on('connect', () => {
          console.log('[Global Chat] WebSocket connected');
        });

        socket.on('disconnect', () => {
          console.log('[Global Chat] WebSocket disconnected');
        });

        // Listen for room updates (new messages, etc) globally
        socket.on('chat_room_updated', async (data: any) => {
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
        });

        socket.on('error', (err: any) => {
          console.error('[Global Chat] WebSocket error:', err);
        });

      } catch (error) {
        console.error('[Global Chat] Initialization error:', error);
      }
    };

    // Initialize
    initializeGlobalChat();

    // Cleanup
    return () => {
      if (socket) {
        console.log('[Global Chat] Disconnecting socket');
        socket.disconnect();
      }
    };
  }, []);
}
