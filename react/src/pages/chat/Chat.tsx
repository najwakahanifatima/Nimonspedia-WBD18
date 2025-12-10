import { useState, useEffect, useCallback } from 'react';
import ChatSidebar from '../../components/Chat/ChatSidebar';
import ChatPanel from '../../components/Chat/ChatPanel';
import axios from 'axios';
import { io, Socket } from 'socket.io-client';
import { pushNotificationService } from '../../services/pushNotificationService';
import { ChatRoom, User } from '../../types/chat';

// Remove Duplicate Rooms
const dedupeRooms = (rooms: ChatRoom[]) => {
  return Array.from(
    new Map(rooms.map((r) => [`${r.store_id}_${r.buyer_id}`, r])).values()
  );
};

declare global {
  interface Window {
    updateChatBadge?: () => void;
  }
}

function Chat() {
  const [user, setUser] = useState<User | null>(null);
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<ChatRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [chatFlagEnabled, setChatFlagEnabled] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile
  useEffect(() => {
    const updateMobile = () => setIsMobile(window.innerWidth < 768);
    updateMobile();
    window.addEventListener('resize', updateMobile);
    return () => window.removeEventListener('resize', updateMobile);
  }, []);

  // Fetch user + rooms
  useEffect(() => {
    const fetchUserAndRooms = async () => {
      // console.log('[DEBUG] Fetching user and chat rooms');
      try {
        const authRes = await axios.get('/app/controller/checkAuth.php');
        if (!authRes.data.authenticated) {
          window.location.href = '/login';
          return;
        }

        const userData = authRes.data.user;
        setUser(userData);

        // console.log('[DEBUG] User data fetched:', userData);

        // Initialize push notifications in the background
        pushNotificationService.init().catch(err => {
          console.warn('Push notification init failed:', err);
        });

        try {
          const flagRes = await axios.get('/api/user/feature/chat_enabled');
          setChatFlagEnabled(flagRes.data.enabled !== false);
          // console.log('[DEBUG] Feature flag response:', flagRes.data);
        } catch {
          setChatFlagEnabled(true);
        }

        // console.log('[DEBUG] Chat feature flag:', chatFlagEnabled);

        const roomsRes = await axios.get('/api/chat/rooms', {
          params: {
            userId: userData.user_id,
            role: userData.role,
            storeId: userData.store_id
          }
        });

        const rooms = dedupeRooms(roomsRes.data.data || []);

        // console.log('[DEBUG] Fetched chat rooms:', rooms);
        setChatRooms(rooms);

        // Check if theres a pending notification to open
        const pendingNotif = localStorage.getItem('pendingChatNotification');
        if (pendingNotif) {
          try {
            const { storeId, buyerId, timestamp } = JSON.parse(pendingNotif);
            // Only process if notification is recent (dlm 1 minute)
            if (Date.now() - timestamp < 60000) {
              const room = rooms.find((r: ChatRoom) =>
                r.store_id === storeId && r.buyer_id === buyerId
              );
              if (room) {
                setSelectedRoom(room);
              }
            }
            localStorage.removeItem('pendingChatNotification');
          } catch (err) {
            console.error('Error processing pending notification:', err);
          }
        }

        // console.log('[DEBUG] User and rooms fetched successfully');

        // Check if there's a pending item preview
        const pendingItemPreview = sessionStorage.getItem('pendingItemPreview');
        if (pendingItemPreview) {
          console.log('Pending item preview detected,auto-select room after socket connects');
        }
        // console.log("[DEBUG] done fetching user and rooms");
      } catch (err) {
        console.error('Error fetching user/rooms:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchUserAndRooms();
  }, []);

  const refreshChatRooms = useCallback(async () => {
    if (!user) return;
      try {
      const res = await axios.get('/api/chat/rooms', {
        params: {
          userId: user.user_id,
          role: user.role,
          storeId: user.store_id,
        },
      });
      setChatRooms(dedupeRooms(res.data.data || []));

      // Update badge after refreshing rooms (unread counts may have changed)
      window.updateChatBadge?.();
    } catch (err) {
      console.error('Refresh rooms error:', err);
    }
  }, [user]);

  // Service worker update badge
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.data && event.data.type === 'UPDATE_CHAT_BADGE') {
        window.updateChatBadge?.();
        refreshChatRooms();
      }
    };

    navigator.serviceWorker?.addEventListener('message', handler);
    return () => navigator.serviceWorker?.removeEventListener('message', handler);
  }, [refreshChatRooms]);

  // Update badge on visibility
  useEffect(() => {
    const handler = () => {
      if (document.visibilityState === 'visible') {
        window.updateChatBadge?.();
        refreshChatRooms();
      }
    };

    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, [refreshChatRooms]);

  // WebSocket setup
  useEffect(() => {
    if (!user) return;

    const newSocket = io(window.location.origin, {
      path: '/socket.io/',
      withCredentials: true,
      auth: {
        userId: user.user_id,
        role: user.role,
        storeId: user.role === 'SELLER' ? user.store_id : undefined,
      },
    });

    newSocket.on('connect', () => {
      console.log('Chat WebSocket connected');

      // Send pending item preview if exists
      const pendingItemPreview = sessionStorage.getItem('pendingItemPreview');
      if (pendingItemPreview) {
        try {
          const { storeId, buyerId, productData } = JSON.parse(pendingItemPreview);

          // Send item preview message
          const previewContent = JSON.stringify(productData);

          newSocket.emit('send_message', {
            storeId,
            buyerId,
            messageType: 'item_preview',
            content: previewContent,
            productId: productData.product_id,
          });

          console.log('Sent pending item preview:', productData.product_name);
        } catch (err) {
          console.error('Error sending pending item preview:', err);
          sessionStorage.removeItem('pendingItemPreview');
        }
      }
    });

    newSocket.on('disconnect', () => console.log('Chat WebSocket disconnected'));

    newSocket.on('new_message', (message: any) => {
      refreshChatRooms();
      window.updateChatBadge?.();

      // Show notification if message is from someone else
      if (message.sender_id !== user.user_id) {
        // TO DO
      }
    });

    newSocket.on('chat_room_updated', () => refreshChatRooms());

    newSocket.on('error', (err) => console.error('WS error:', err));

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user, refreshChatRooms]);

  // Auto-select room after socket connects and rooms are loaded
  useEffect(() => {
    if (!socket || !user || chatRooms.length === 0 || selectedRoom) return;

    const pendingItemPreview = sessionStorage.getItem('pendingItemPreview');
    if (!pendingItemPreview) return;

    try {
      const { storeId, buyerId } = JSON.parse(pendingItemPreview);
      console.log('Looking for room with storeId:', storeId, 'buyerId:', buyerId);
      console.log('Available rooms:', chatRooms);

      const room = chatRooms.find((r: ChatRoom) =>
        r.store_id === storeId && r.buyer_id === buyerId
      );

      if (room) {
        console.log('Room found, auto-selecting:', room);
        setSelectedRoom(room);
        // Clear sessionStorage
        sessionStorage.removeItem('pendingItemPreview');
      } else {
        console.warn('Room not found in current rooms list');
      }
    } catch (err) {
      console.error('Error parsing pending item preview:', err);
      sessionStorage.removeItem('pendingItemPreview');
    }
  }, [socket, chatRooms, user, selectedRoom]);

  // Start a chat
  const handleStartChat = async (storeId: number) => {
    if (!user) return;

    try {
      const res = await axios.post(`/api/chat/rooms/${storeId}/${user.user_id}`);
      const rawRoom = res.data.data;
      if (!rawRoom) return;

      const roomsRes = await axios.get('/api/chat/rooms', {
        params: {
          userId: user.user_id,
          role: user.role,
          storeId: user.store_id
        },
      });

      const fullRooms = dedupeRooms(roomsRes.data.data || []);
      setChatRooms(fullRooms);

      const fullRoom = fullRooms.find(
        r => r.store_id === rawRoom.store_id && r.buyer_id === rawRoom.buyer_id
      );

      setSelectedRoom(fullRoom ?? rawRoom);
    } catch (err) {
      console.error('Error starting chat:', err);
    }
  };

  const handleSelectRoom = (room: ChatRoom) => {
    setSelectedRoom(room);
    // Badge will be updated by ChatPanel after it marks messages as read
  };

  const handleBack = () => setSelectedRoom(null);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600"/>
      </div>
    );
  }

  if (!user) return <div>Please login</div>;

  return (
    <div className="h-screen w-full flex overflow-hidden bg-gray-100">
      {isMobile ? (
        <>
          {!selectedRoom ? (
            <ChatSidebar
              rooms={chatRooms}
              selectedRoom={selectedRoom}
              onSelectRoom={handleSelectRoom}
              onDeleteRoom={() => {}}
              onStartChat={handleStartChat}
              user={user}
              onRoomsRefresh={refreshChatRooms}
            />
          ) : (
            <div className="w-full h-full flex flex-col bg-white">
              <div className="flex items-center gap-3 px-3 py-3 border-b border-gray-200 bg-white">
                <button
                  onClick={handleBack}
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100"
                >
                  ←
                </button>
                <span className="font-semibold text-gray-700">
                  {user.role === 'BUYER'
                    ? selectedRoom.store_name
                    : selectedRoom.buyer_name}
                </span>
              </div>

              {socket && (
                <ChatPanel
                  room={selectedRoom}
                  user={user}
                  socket={socket}
                  chatFlagEnabled={chatFlagEnabled}
                />
              )}
            </div>
          )}
        </>
      ) : (
        <div className="flex h-full w-full overflow-hidden">
          <ChatSidebar
            rooms={chatRooms}
            selectedRoom={selectedRoom}
            onSelectRoom={handleSelectRoom}
            onStartChat={handleStartChat}
            onDeleteRoom={() => {}}
            user={user}
            onRoomsRefresh={refreshChatRooms}
          />

          <div className="flex-1 h-full flex flex-col overflow-hidden min-h-0">
            {selectedRoom && socket ? (
              <ChatPanel
                room={selectedRoom}
                user={user}
                socket={socket}
                chatFlagEnabled={chatFlagEnabled}
              />
            ) : (
              <div className="flex items-center justify-center flex-1 text-gray-500">
                Pilih chat untuk memulai
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Chat;
