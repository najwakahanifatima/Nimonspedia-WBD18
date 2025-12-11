import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { pushNotificationService } from '../../services/pushNotificationService';
import { Message, ChatPanelProps } from '../../types/chat';
import ProductModal from './ProductModal';

const PAGE_SIZE = 50;

function ChatPanel({ room, user, socket, chatFlagEnabled }: ChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [typingUser, setTypingUser] = useState<{ userId: number; userName: string } | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [isOtherUserOnline, setIsOtherUserOnline] = useState(false);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);

  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const isAtBottomRef = useRef(true);

  const otherName = user.role === 'BUYER' ? room.store_name : room.buyer_name;

  // Avatar header
  const getHeaderAvatar = () => {
    if (user.role === 'BUYER' && room.store_logo_path) {
      const src = room.store_logo_path.startsWith('/public')
        ? room.store_logo_path
        : `/public/uploads/store_logo/${room.store_logo_path}`;
      return (
        <img
          src={src}
          alt="Store"
          className="w-9 h-9 rounded-full object-cover border border-gray-200"
        />
      );
    }
    const letter = (otherName?.[0] || 'U').toUpperCase();
    return (
      <div className="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center text-sm font-semibold text-gray-700">
        {letter}
      </div>
    );
  };

  // Fetch message on room
  useEffect(() => {
    const fetchMessages = async () => {
      setLoading(true);
      setIsLoadingMore(false);
      setHasMore(true);

      try {
        socket.emit('join_room', { storeId: room.store_id, buyerId: room.buyer_id });

        // Fetch messages (with current read status from DB)
        const res = await axios.get(
          `/api/chat/rooms/${room.store_id}/${room.buyer_id}/messages?limit=${PAGE_SIZE}&offset=0`
        );
        const data: Message[] = res.data.data || [];
        setMessages(data);
        console.log("Messages: ", res.data.data);
        setHasMore(data.length === PAGE_SIZE);
        
        const unreadExists = data.some(
          msg => msg.sender_id !== user.user_id && !msg.is_read
        );

        if (unreadExists) {
          socket.emit('mark_as_read', {
            storeId: room.store_id,
            buyerId: room.buyer_id
          });
        }

        // Update badge immediately after marking as read
        window.updateChatBadge?.();
      } catch (error) {
        console.error('Error fetching messages:', error);
      } finally {
        setLoading(false);
        requestAnimationFrame(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
        });
      }
    };

    fetchMessages();

    return () => {
      socket.emit('leave_room', { storeId: room.store_id, buyerId: room.buyer_id });
    };
  }, [room, socket, user.user_id]);

  // (infinite scroll ke atas)
  const loadOlderMessages = useCallback(async () => {
    if (isLoadingMore || !hasMore || loading || messages.length === 0) return;

    setIsLoadingMore(true);

    const container = messagesContainerRef.current;
    const prevScrollHeight = container?.scrollHeight ?? 0;

    try {
      const oldestId = messages[0].message_id;

      const res = await axios.get(
        `/api/chat/rooms/${room.store_id}/${room.buyer_id}/messages?limit=${PAGE_SIZE}&beforeMessageId=${oldestId}`
      );

      const older = res.data.data || [];

      if (older.length === 0) {
        setHasMore(false);
        return;
      }

      // prepend
      setMessages(prev => [...older, ...prev]);

      if (older.length < PAGE_SIZE) setHasMore(false);

      requestAnimationFrame(() => {
        if (!container) return;
        const newScrollHeight = container.scrollHeight;
        container.scrollTop = newScrollHeight - prevScrollHeight;
      });
    } finally {
      setIsLoadingMore(false);
    }
  }, [room.store_id, room.buyer_id, messages, isLoadingMore, hasMore, loading]);


  // Listen new messages dan typing
  useEffect(() => {
    const handleNewMessage = (message: Message) => {
      if (message.store_id === room.store_id && message.buyer_id === room.buyer_id) {
        setMessages((prev) => [...prev, message]);

        if (message.sender_id !== user.user_id) {
          socket.emit('mark_as_read', { storeId: room.store_id, buyerId: room.buyer_id });

          // Update badge
          window.updateChatBadge?.();

          // Local push notification
          pushNotificationService.showNotification({
            title: otherName || 'Chat',
            body: message.message_type === 'image' ? '📷 Mengirim foto' : message.content,
            data: { storeId: room.store_id, buyerId: room.buyer_id },
          });
        }
      }
    };

    const handleTypingIndicator = (data: any) => {
      if (data.isTyping && data.userId !== user.user_id) {
        setTypingUser({ userId: data.userId, userName: data.userName });
      } else {
        setTypingUser(null);
      }
    };

    const handleMessagesRead = (data: any) => {
      if (data.storeId === room.store_id && data.buyerId === room.buyer_id) {
        setMessages(prev =>
          prev.map(msg =>
            msg.sender_id === user.user_id
              ? { ...msg, is_read: true }
              : msg
          )
        );

        if (data.readBy !== user.user_id) {
          window.updateChatBadge?.();
        }
      }
    };



    const handleUserOnline = (data: any) => {
      // If the online user is not the current user, mark them as online
      if (data.userId !== user.user_id) {
        setIsOtherUserOnline(true);
      }
    };

    const handleUserOffline = (data: any) => {
      // If the offline user is not the current user, mark them as offline
      if (data.userId !== user.user_id) {
        setIsOtherUserOnline(false);
      }
    };

    socket.on('new_message', handleNewMessage);
    socket.on('typing_indicator', handleTypingIndicator);
    socket.on('messages_read', handleMessagesRead);
    socket.on('user_online', handleUserOnline);
    socket.on('user_offline', handleUserOffline);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('typing_indicator', handleTypingIndicator);
      socket.off('messages_read', handleMessagesRead);
      socket.off('user_online', handleUserOnline);
      socket.off('user_offline', handleUserOffline);
    };
  }, [room, user, socket, otherName]);

  useEffect(() => {
    if (!messagesEndRef.current || !messagesContainerRef.current) return;
    if (!isAtBottomRef.current) return;

    messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUser]);

  const handleTyping = useCallback(
    (value: string) => {
      if (!value.trim()) return;

      socket.emit('typing', {
        storeId: room.store_id,
        buyerId: room.buyer_id,
        isTyping: true,
        userName: user.name,
      });

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('typing', {
          storeId: room.store_id,
          buyerId: room.buyer_id,
          isTyping: false,
          userName: user.name,
        });
      }, 2500);
    },
    [socket, room, user.name]
  );

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newMessage.trim()) return;
    if (!chatFlagEnabled) {
      alert('Fitur chat tidak tersedia');
      return;
    }

    setSending(true);

    try {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

      socket.emit('typing', {
        storeId: room.store_id,
        buyerId: room.buyer_id,
        isTyping: false,
        userName: user.name,
      });

      socket.emit('send_message', {
        storeId: room.store_id,
        buyerId: room.buyer_id,
        messageType: 'text',
        content: newMessage.trim(),
      });

      setNewMessage('');
      isAtBottomRef.current = true;
    } finally {
      setSending(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !chatFlagEnabled) return;

    setSending(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const uploadRes = await axios.post(
        `/api/chat/rooms/${room.store_id}/${room.buyer_id}/upload`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );

      const imageUrl = uploadRes.data.url;

      socket.emit('send_message', {
        storeId: room.store_id,
        buyerId: room.buyer_id,
        messageType: 'image',
        content: imageUrl,
      });

      isAtBottomRef.current = true;
    } catch (err) {
      console.error('Error uploading image:', err);
      alert('Gagal mengunggah gambar');
    } finally {
      setSending(false);
      if (imageInputRef.current) imageInputRef.current.value = '';
    }
  };

  const handleSelectProduct = async (product: any) => {
    if (!chatFlagEnabled) return;

    setSending(true);

    try {
      // Create item preview content with product details
      const previewContent = JSON.stringify({
        product_id: product.product_id,
        product_name: product.product_name,
        price: product.price,
        image: product.main_image_path,
        stock: product.stock,
      });

      socket.emit('send_message', {
        storeId: room.store_id,
        buyerId: room.buyer_id,
        messageType: 'item_preview',
        content: previewContent,
        productId: product.product_id,
      });

      isAtBottomRef.current = true;
    } catch (err) {
      console.error('Error sending product preview:', err);
      alert('Gagal mengirim produk');
    } finally {
      setSending(false);
    }
  };

  const formatMessageTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatMessageDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString('id-ID', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const topThreshold = 40;
    const bottomThreshold = 40;

    const isAtTop = target.scrollTop <= topThreshold;
    const isAtBottom =
      target.scrollHeight - target.scrollTop - target.clientHeight <= bottomThreshold;

    isAtBottomRef.current = isAtBottom;

    if (isAtTop) {
      void loadOlderMessages();
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600" />
      </div>
    );
  }

  const getImagePath = (path: string | null) => {
    if (!path) return '/placeholder.jpg';
    return path.startsWith('/public')
      ? path
      : `/public/uploads/products/${path}`;
  };


  return (
    <div className="flex-1 flex flex-col bg-[#f6f7f8] min-h-0">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3">
        {getHeaderAvatar()}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1">
            <h3 className="font-semibold text-gray-900 truncate text-sm md:text-base">
              {otherName || 'Pengguna'}
            </h3>
          </div>
          {isOtherUserOnline ? (
            <p className="text-xs text-emerald-600 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
              Online
            </p>
          ) : (
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-gray-400 inline-block" />
              Offline
            </p>
          )}
        </div>
      </div>

      {/* Messages */}
      <div
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto px-3 md:px-6 py-4 space-y-3"
        onScroll={handleScroll}
      >
        {isLoadingMore && hasMore && (
          <div className="flex justify-center pb-2">
            <div className="w-5 h-5 rounded-full border-b-2 border-emerald-500 animate-spin" />
          </div>
        )}

        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-400 text-sm">
            Mulai percakapan
          </div>
        ) : (
          <>
            {messages.map((msg, index) => {
              const showDate =
                index === 0 ||
                formatMessageDate(messages[index - 1].created_at) !==
                  formatMessageDate(msg.created_at);

              const isSender = msg.sender_id === user.user_id;

              return (
                <div key={msg.message_id}>
                  {showDate && (
                    <div className="flex justify-center mb-2">
                      <span className="text-[11px] text-gray-500 bg-gray-200 px-3 py-0.5 rounded-full">
                        {formatMessageDate(msg.created_at)}
                      </span>
                    </div>
                  )}

                  <div className={`flex mb-1 ${isSender ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm shadow-sm ${
                        isSender
                          ? 'bg-emerald-500 text-white rounded-br-sm'
                          : 'bg-white text-gray-900 rounded-bl-sm'
                      }`}
                    >
                      {msg.message_type === 'image' ? (
                        <img
                          src={msg.content}
                          alt="Attachment"
                          className="rounded-lg max-w-xs max-h-64 cursor-pointer hover:opacity-90 transition"
                          onClick={() => setPreviewImage(msg.content)}
                        />
                      ) : msg.message_type === 'item_preview' ? (
                        (() => {
                          try {
                            const productData = JSON.parse(msg.content);
                            return (
                              <a
                                href={`/product?id=${productData.product_id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block bg-white border border-gray-200 rounded-lg p-3 hover:border-emerald-500 hover:shadow-md transition max-w-xs"
                              >
                                <div className="flex gap-3">
                                  {productData.image && (
                                    <div className="shrink-0 w-16 h-16 bg-gray-100 rounded overflow-hidden">
                                      <img
                                        src={getImagePath(productData.image)}
                                        alt={productData.product_name}
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                  )}
                                  <div className="flex-1 min-w-0">
                                    <h4 className="font-medium text-gray-900 text-xs truncate">
                                      {productData.product_name}
                                    </h4>
                                    <p className="text-sm font-semibold text-emerald-600 mt-1">
                                      {new Intl.NumberFormat('id-ID', {
                                        style: 'currency',
                                        currency: 'IDR',
                                        minimumFractionDigits: 0,
                                      }).format(productData.price)}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                      Stok: {productData.stock}
                                    </p>
                                  </div>
                                </div>
                                <div className="mt-2 text-xs text-emerald-600 flex items-center gap-1">
                                  <span>Lihat Produk</span>
                                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                  </svg>
                                </div>
                              </a>
                            );
                          } catch (e) {
                            return (
                              <div className="bg-gray-50 border border-gray-200 rounded-lg p-2 text-xs text-gray-800">
                                Preview produk
                              </div>
                            );
                          }
                        })()
                      ) : (
                        <p className="wrap-break-words whitespace-pre-wrap">{msg.content}</p>
                      )}

                      <div
                        className={`text-[10px] mt-1 flex items-center gap-1 ${
                          isSender ? 'text-emerald-50' : 'text-gray-400'
                        }`}
                      >
                        <span>{formatMessageTime(msg.created_at)}</span>
                        {isSender && (
                          <span>{msg.is_read ? '✓✓ Terbaca' : '✓ Terkirim'}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {typingUser && (
              <div className="flex justify-start mt-1">
                <div className="bg-white rounded-2xl rounded-bl-sm px-3 py-2 shadow-sm">
                  <div className="flex gap-1 items-center">
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
                    <span
                      className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: '0.15s' }}
                    />
                    <span
                      className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: '0.3s' }}
                    />
                  </div>
                  <p className="text-[10px] text-gray-500 mt-1">
                    {typingUser.userName} sedang mengetik…
                  </p>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Image Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-[95vw] max-h-[95vh]">
            <button
              className="absolute -top-8 right-0 text-white text-2xl"
              onClick={(e) => {
                e.stopPropagation();
                setPreviewImage(null);
              }}
            >
              ✕
            </button>
            <img
              src={previewImage}
              className="max-w-[95vw] max-h-[90vh] rounded-lg shadow-xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="border-t border-gray-200 bg-white px-3 md:px-4 py-3 sticky bottom-0 left-0 w-full">
        {!chatFlagEnabled && (
          <div className="mb-2 text-xs text-red-600 bg-red-50 border border-red-100 rounded-md px-2 py-1.5">
            Fitur chat sedang dinonaktifkan
          </div>
        )}

        <form
          onSubmit={handleSendMessage}
          className="flex items-center gap-3 w-full"
        >
          {/* Upload button */}
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            disabled={sending || !chatFlagEnabled}
            className="shrink-0 w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 disabled:opacity-50"
            title="Kirim gambar"
          >
            <svg
              className="w-5 h-5 text-gray-600"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
            >
              <path
                d="M4 16l3.5-4.5 2.5 3 3-4 3 4.5M4 4h12v12H4z"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />

          {/* Add Item button */}
          <button
            type="button"
            onClick={() => setIsProductModalOpen(true)}
            disabled={sending || !chatFlagEnabled}
            className="shrink-0 w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 disabled:opacity-50"
            title="Kirim produk"
          >
            <svg
              className="w-5 h-5 text-gray-600"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.6"
                d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
              />
            </svg>
          </button>

          {/* INPUT */}
          <div className="flex-1">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => {
                setNewMessage(e.target.value);
                handleTyping(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e as any);
                }
              }}
              placeholder={chatFlagEnabled ? 'Tulis pesan…' : 'Chat dinonaktifkan'}
              disabled={sending || !chatFlagEnabled}
              className="
                w-full
                px-4 py-2
                rounded-full
                bg-gray-100
                text-gray-800
                text-sm
                border border-gray-300
                focus:outline-none
                focus:ring-2
                focus:ring-emerald-500
                transition
              "
            />
          </div>

          {/* Send button */}
          <button
            type="submit"
            disabled={!newMessage.trim() || sending || !chatFlagEnabled}
            className="
              shrink-0 w-10 h-10 rounded-full
              bg-emerald-500 text-white
              flex items-center justify-center
              hover:bg-emerald-600
              disabled:bg-gray-300 disabled:cursor-not-allowed
              transition
            "
          >
            {sending ? (
              <span className="animate-spin text-xs"> Sending ...</span>
            ) : (
              <svg
                className="w-4 h-4"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
              >
                <path
                  d="M4 10l12-6-3.5 6L16 16 4 10z"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>
        </form>
      </div>

      {/* Product Modal */}
      <ProductModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        storeId={room.store_id}
        onSelectProduct={handleSelectProduct}
      />
    </div>
  );
}

export default ChatPanel;
