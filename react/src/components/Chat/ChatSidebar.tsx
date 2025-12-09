import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ChatRoom, User } from '../../types/chat';

interface ChatSidebarProps {
  rooms: ChatRoom[];
  selectedRoom: ChatRoom | null;
  onSelectRoom: (room: ChatRoom) => void;
  onDeleteRoom: (room: ChatRoom) => void;
  onStartChat: (storeId: number) => void;
  user: User;
  onRoomsRefresh: () => void;
}

function ChatSidebar({
  rooms,
  selectedRoom,
  onSelectRoom,
  // onDeleteRoom,
  onStartChat,
  user,
  onRoomsRefresh,
}: ChatSidebarProps) {
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showStoreModal, setShowStoreModal] = useState(false);
  const [stores, setStores] = useState<any[]>([]);
  const [storesLoading, setStoresLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'unread'>('all');

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(searchInput.trim());
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch stores (cm buyers)
  useEffect(() => {
    if (showStoreModal && user.role === 'BUYER' && stores.length === 0) {
      fetchStores();
    }
  }, [showStoreModal, user.role, stores.length]);

  const fetchStores = async () => {
    setStoresLoading(true);

    try {
      const res = await axios.get('/api/buyer/stores', { withCredentials: true });
      const list = res.data?.data ?? [];

      setStores(list);
    } catch (error) {
      console.error('Error fetching stores:', error);
      if (axios.isAxiosError(error)) {
        console.error('Status:', error.response?.status);
        console.error('Data:', error.response?.data);
      }
    } finally {
      setStoresLoading(false);
    }
  };

  const handleStartNewChat = (storeId: number) => {
    onStartChat(storeId);
    setShowStoreModal(false);
    onRoomsRefresh();
  };

  const formatTime = (timestamp?: string) => {
    if (!timestamp) return '';

    const now = new Date();
    const date = new Date(timestamp);
    const diff = now.getTime() - date.getTime();

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Baru saja';
    if (minutes < 60) return `${minutes} menit lalu`;
    if (hours < 24) return `${hours} jam lalu`;
    if (days === 1) return 'Kemarin';
    if (days < 7) return `${days} hari lalu`;

    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  };

  const truncateMessage = (message?: string, maxLength = 50) => {
    if (!message) return 'Tidak ada pesan';

    if (message.toLowerCase().includes('foto') || message.toLowerCase().includes('gambar')) {
      message = '📷 ' + message;
    }

    return message.length > maxLength ? message.slice(0, maxLength) + '…' : message;
  };

  // Sort by last_message_at
  const sortedRooms = [...rooms].sort((a, b) => {
    const aTime = a.last_message_at ? new Date(a.last_message_at).getTime() : 0;
    const bTime = b.last_message_at ? new Date(b.last_message_at).getTime() : 0;
    return bTime - aTime;
  });

  // Filter unread dan search
  const filteredRooms = sortedRooms
    .filter((room) => {
      if (filterStatus === 'unread') {
        return room.unread_count > 0;
      }
      return true;
    })
    .filter((room) => {
      const searchName = (room.store_name || room.buyer_name || '').toLowerCase();
      return searchName.includes(searchTerm.toLowerCase());
    });

  const getAvatarLetter = (room: ChatRoom) => {
    if (user.role === 'SELLER') {
      return (room.buyer_name?.[0] || 'U').toUpperCase();
    }
    return (room.store_name?.[0] || 'U').toUpperCase();
  };

  const getLogoSrc = (room: ChatRoom) => {
    if (!room.store_logo_path) return null;
    if (room.store_logo_path.startsWith('/public')) return room.store_logo_path;
    return `/public/uploads/store_logo/${room.store_logo_path}`;
  };

  return (
    <div className="w-full md:w-[320px] bg-white border-r border-gray-200 flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-gray-800">Pesan</h2>
          <span className="text-xs px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-100">
            Chat
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-full hover:bg-gray-100"
            onClick={onRoomsRefresh}
            title="Refresh"
          >
            <svg
              className="w-4 h-4 text-gray-500"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
            >
              <path
                d="M4 4v4h4M16 16v-4h-4M5 11a5 5 0 019-3M15 9a5 5 0 01-9 3"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-full hover:bg-gray-100"
            onClick={() => navigate(-1)}
            title="Kembali"
          >
            <svg
              className="w-4 h-4 text-gray-500"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
            >
              <path
                d="M10 4l-6 6 6 6M4 10h12"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Search dan Filter */}
      <div className="px-4 pt-3 pb-2 border-b gap-2 border-gray-100 space-y-2">
        <div className="relative mb-2">
          <input
            type="text"
            placeholder="Cari percakapan…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full pl-10 pr-3 py-2 rounded-full border border-gray-300 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
          />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            <svg
              className="w-4 h-4"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
            >
              <path
                d="M15.5 15.5L12 12M9 13a4 4 0 100-8 4 4 0 000 8z"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-600">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as 'all' | 'unread')}
            className="text-xs border border-gray-300 rounded-full px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
          >
            <option value="all">Semua</option>
            <option value="unread">Belum dibaca</option>
          </select>

          {user.role === 'BUYER' && (
            <button
              onClick={() => setShowStoreModal(true)}
              className="ml-auto text-xs font-medium text-emerald-600 hover:text-emerald-700 cursor-pointer"
            >
              + Chat baru
            </button>
          )}
        </div>
      </div>

      {/* Chat Rooms */}
      <div className="flex-1 overflow-y-auto bg-gray-50">
        {filteredRooms.length === 0 ? (
          <div className="p-4 text-center text-gray-500 text-sm">
            <p className="mb-2">
              {rooms.length === 0
                ? 'Belum ada percakapan'
                : 'Tidak ada percakapan yang cocok'}
            </p>
            {user.role === 'BUYER' && (
              <button
                onClick={() => setShowStoreModal(true)}
                className="text-emerald-600 hover:text-emerald-700 font-medium text-xs"
              >
                Mulai Chat
              </button>
            )}
          </div>
        ) : (
          filteredRooms.map((room) => {
            const isActive =
              selectedRoom?.store_id === room.store_id &&
              selectedRoom?.buyer_id === room.buyer_id;

            const logoSrc = getLogoSrc(room);

            return (
              <div
                key={`${room.store_id}_${room.buyer_id}`}
                className={`px-4 py-3 cursor-pointer border-b border-gray-100 flex items-start gap-3 text-sm transition
                  ${
                    isActive
                      ? 'bg-emerald-50'
                      : 'bg-white hover:bg-gray-50'
                  }`}
                onClick={() => {
                  onSelectRoom(room);
                  room.unread_count = 0;
                }}
              >
                {/* Avatar */}
                <div className="shrink-0">
                  {user.role === 'BUYER' && logoSrc ? (
                    <img
                      src={logoSrc}
                      alt="Logo toko"
                      className="w-10 h-10 rounded-full object-cover border border-gray-200"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-sm font-semibold text-gray-700">
                      {getAvatarLetter(room)}
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-gray-900 truncate">
                      {user.role === 'SELLER'
                        ? room.buyer_name
                        : room.store_name}
                    </h3>
                    <span className="text-[11px] text-gray-400 shrink-0">
                      {formatTime(room.last_message_at)}
                    </span>
                  </div>

                  <div className="mt-0.5 flex items-center gap-1">
                    {room.unread_count > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-500 text-white font-semibold">
                        {room.unread_count > 99 ? '99+' : room.unread_count}
                      </span>
                    )}
                    <p className="text-xs text-gray-600 truncate">
                      {truncateMessage(room.last_message_preview)}
                    </p>
                  </div>

                  {/* Tombol delete */}
                  {/* {user.role === 'BUYER' && (
                    <div className="mt-1">
                      <button
                        className="text-[10px] text-red-500 hover:text-red-600"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteRoom(room);
                        }}
                      >
                        Hapus percakapan
                      </button>
                    </div>
                  )} */}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Store Modal (BUYER) */}
      {showStoreModal && user.role === 'BUYER' && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-md max-h-[80vh] flex flex-col">
            <div className="p-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-sm font-semibold text-gray-800">
                Pilih Toko
              </h3>
              <button
                onClick={() => setShowStoreModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            {storesLoading ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
              </div>
            ) : stores.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">
                Tidak ada toko tersedia
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto">
                {stores.map((store) => {
                  const logo =
                    store.store_logo_path &&
                    (store.store_logo_path.startsWith('/public')
                      ? store.store_logo_path
                      : `/public/uploads/store_logo/${store.store_logo_path}`);

                  return (
                    <div
                      key={store.store_id}
                      className="px-4 py-3 border-b border-gray-100 hover:bg-gray-50 cursor-pointer flex items-center gap-3"
                      onClick={() => handleStartNewChat(store.store_id)}
                    >
                      {logo ? (
                        <img
                          src={logo}
                          alt={store.store_name}
                          className="w-9 h-9 rounded-full object-cover border border-gray-200"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center text-xs font-semibold text-gray-700">
                          {store.store_name?.[0]?.toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0">
                        <h4 className="text-sm font-medium text-gray-800 truncate">
                          {store.store_name}
                        </h4>
                        {store.store_description && (
                          <p className="text-[11px] text-gray-500 truncate">
                            {store.store_description}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ChatSidebar;
