import { useState, useEffect, useCallback } from 'react';
import ChatSidebar from '../components/Chat/ChatSidebar';
import ChatPanel from '../components/Chat/ChatPanel';
import axios from 'axios';
import { io, Socket } from 'socket.io-client';
import { pushNotificationService } from '../utils/PushNotificationService';

interface ChatRoom {
  store_id: number;
  buyer_id: number;
  store_name?: string;
  buyer_name?: string;
  store_logo_path?: string;
  last_message_preview?: string;
  last_message_at?: string;
  unread_count: number;
}

interface User {
  user_id: number;
  role: 'BUYER' | 'SELLER';
  name: string;
  store_id?: number;
}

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
    const updateMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    updateMobile();
    window.addEventListener('resize', updateMobile);

    return () => window.removeEventListener('resize', updateMobile);
  }, []);

  // Fetch user dan rooms
  useEffect(() => {
    const fetchUserAndRooms = async () => {
      try {
        const authRes = await axios.get('/app/controller/checkAuth.php');
        if (!authRes.data.authenticated) {
          window.location.href = '/login';
          return;
        }

        const userData = authRes.data.user;
        setUser(userData);

        await pushNotificationService.init();

        try {
          const flagRes = await axios.get('/api/user/feature/chat_enabled');
          setChatFlagEnabled(flagRes.data.enabled !== false);
        } catch {
          setChatFlagEnabled(true);
        }

        const roomsRes = await axios.get('/api/chat/rooms');
        setChatRooms(dedupeRooms(roomsRes.data.data || []));
      } catch (error) {
        console.error('Error fetching user/rooms:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserAndRooms();
  }, []);

  const refreshChatRooms = useCallback(async () => {
    try {
      const res = await axios.get('/api/chat/rooms');
      setChatRooms(dedupeRooms(res.data.data || []));
    } catch (err) {
      console.error('Refresh rooms error:', err);
    }
  }, []);

  // listen for service worker messages to update badge
  useEffect(() => {
    const handleServiceWorkerMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'UPDATE_CHAT_BADGE') {
        if (window.updateChatBadge) {
          window.updateChatBadge();
        }
        // refresh chat rooms to update unread counts
        refreshChatRooms();
      }
    };

    navigator.serviceWorker?.addEventListener('message', handleServiceWorkerMessage);

    return () => {
      navigator.serviceWorker?.removeEventListener('message', handleServiceWorkerMessage);
    };
  }, [refreshChatRooms]);

  // update badge when page becomes visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (window.updateChatBadge) {
          window.updateChatBadge();
        }
        refreshChatRooms();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [refreshChatRooms]);

  // WebSocket setup
  useEffect(() => {
    if (!user) return;

    const newSocket = io(window.location.origin.replace('8080', '3001'), {
      auth: {
        userId: user.user_id,
        role: user.role,
        storeId: user.role === 'SELLER' ? user.store_id : undefined,
      },
      transports: ['websocket'],
    });

    newSocket.on('new_message', () => {refreshChatRooms(); 
      if (window.updateChatBadge) window.updateChatBadge();});
    newSocket.on('chat_room_updated', () => refreshChatRooms());
    newSocket.on('error', (err) => console.error('WS error:', err));

    setSocket(newSocket);

    return () => newSocket.disconnect();
  }, [user]);

  const handleStartChat = async (storeId: number) => {
    if (!user) return;

    try {
      // Create or get chat room
      const res = await axios.post(`/api/chat/rooms/${storeId}/${user.user_id}`);
      const rawRoom = res.data.data;

      if (!rawRoom) return;

      // Refresh full room list
      const roomsRes = await axios.get('/api/chat/rooms');
      const fullRooms = dedupeRooms(roomsRes.data.data || []);
      setChatRooms(fullRooms);

      const fullRoom = fullRooms.find(
        (r) => r.store_id === rawRoom.store_id && r.buyer_id === rawRoom.buyer_id
      );

      if (fullRoom) {
        setSelectedRoom(fullRoom);
      } else {
        setSelectedRoom(rawRoom);
      }

    } catch (error) {
      console.error('Error starting chat:', error);
    }
  };


  const handleSelectRoom = (room: ChatRoom) => {
    setSelectedRoom(room);
  };

  const handleBack = () => {
    setSelectedRoom(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  if (!user) {
    return <div>Please login</div>;
  }

  return (
    <div className="h-screen w-full flex overflow-hidden bg-gray-100">
      {/* MOBILE MODE */}
      {isMobile ? (
        <>
          {!selectedRoom ? (
            <div className="w-full h-full">
              <ChatSidebar
                rooms={chatRooms}
                selectedRoom={selectedRoom}
                onSelectRoom={handleSelectRoom}
                onDeleteRoom={() => {}}
                onStartChat={handleStartChat}
                user={user}
                onRoomsRefresh={refreshChatRooms}
              />
            </div>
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
        /* DESKTOP MODE */
        <div className="flex h-full w-full overflow-hidden">
          <ChatSidebar
            rooms={chatRooms}
            selectedRoom={selectedRoom}
            onSelectRoom={handleSelectRoom}
            onDeleteRoom={() => {}}
            onStartChat={handleStartChat}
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
