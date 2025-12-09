import { Server, Socket } from 'socket.io';
import dotenv from 'dotenv';
import pool from '../model/database.js';

dotenv.config();

interface BidData {
	auction_id: number;
	bid_amount: number;
}

interface JoinAuctionData {
	auction_id: number;
}

interface User {
	user_id: number;
	name: string;
	role: string;
}

export function setupSocketHandlers(io: Server) {
	console.log('Setting up Socket.IO handlers...');
	// Middleware untuk authentication (optional - bisa implement session check)
	io.use(async (socket, next) => {
		try {
			// TODO: Implement session verification
			// const sessionCookie = socket.handshake.headers.cookie;
			// const user = await verifySession(sessionCookie);
		
			// For now, allow all connections (development mode)
			console.log(`New connection attempt from ${socket.id}`);
			next();
		} catch (error) {
			console.error('Socket authentication failed:', error);
			next(new Error('Authentication failed'));
		}
  });

  io.on('connection', (socket: Socket) => {
	console.log(`Client connected: ${socket.id}`);

	// AUCTION SOCKET
	// Join auction list room (for auction page)
	socket.on('join-auction-list', () => {
		socket.join('auction-list');
		console.log(`${socket.id} joined auction-list room`);
	});

	// Join specific auction room
	socket.on('join-auction', (data: JoinAuctionData) => {
		const roomName = `auction-${data.auction_id}`;
		socket.join(roomName);
		console.log(`${socket.id} joined ${roomName}`);
		
		// Send confirmation
		socket.emit('joined-auction', {
		auction_id: data.auction_id,
		message: 'Successfully joined auction room',
		});
	});

    // Leave auction room
    socket.on('leave-auction', (data: JoinAuctionData) => {
      const roomName = `auction-${data.auction_id}`;
      socket.leave(roomName);
      console.log(`${socket.id} left ${roomName}`);
    });

    // Handle new bid (broadcast to all users in auction room)
    socket.on('new-bid', (data: BidData & { bidder_name: string; bid_count: number; seconds_remaining: number }) => {
		const roomName = `auction-${data.auction_id}`;
		console.log(`New bid on auction ${data.auction_id}: ${data.bid_amount} by ${data.bidder_name}`);
		
		// Broadcast to all clients in auction room (including sender)
		io.to(roomName).emit('bid-update', {
			auction_id: data.auction_id,
			bid_amount: data.bid_amount,
			bidder_name: data.bidder_name,
			bid_count: data.bid_count,
			seconds_remaining: data.seconds_remaining,
			timestamp: new Date().toISOString(),
		});

		// Also broadcast to auction list for real-time price updates
		io.to('auction-list').emit('auction-price-update', {
			auction_id: data.auction_id,
			current_price: data.bid_amount,
			bid_count: data.bid_count,
		});
    });

    // Auction started event
    socket.on('auction-started', (data: { auction_id: number }) => {
		console.log(`Auction ${data.auction_id} started`);
		io.to('auction-list').emit('auction-started', data);
    });

    // Auction ended event
    socket.on('auction-ended', (data: { auction_id: number; winner_id?: number }) => {
		const roomName = `auction-${data.auction_id}`;
		console.log(`Auction ${data.auction_id} ended`);
		
		// Notify auction detail page
		io.to(roomName).emit('auction-ended', data);
		
		// Notify auction list
		io.to('auction-list').emit('auction-ended', data);
    });

    // Countdown update (optional - for smooth countdown sync)
    socket.on('countdown-update', (data: { auction_id: number; seconds_remaining: number }) => {
		const roomName = `auction-${data.auction_id}`;
		socket.to(roomName).emit('countdown-update', data); // Don't send back to sender
    });

	// CHAT SOCKET
    // Check if this is a chat connection
    const handshakeData = socket.handshake.auth;
    if (handshakeData.userId && handshakeData.role) {
    	setupChatHandlers(socket, io);
    }

    // Disconnect handler
    socket.on('disconnect', () => {
    	console.log(`Client disconnected: ${socket.id}`);
    });

    // Error handler
    socket.on('error', (error) => {
    	console.error(`Socket error for ${socket.id}:`, error);
    });
  });

  return io;
}

// HELPER FUNCTIONS FOR CHAT SOCKETS
// Get seller user_id from store_id
async function getSellerUserIdFromStore(storeId: number): Promise<number> {
	try {
		const result = await pool.query('SELECT user_id FROM store WHERE store_id = $1', [storeId]);
		if (result.rows.length > 0) {
			return result.rows[0].user_id;
		}
		throw new Error('Store not found');
	} catch (error) {
		console.error('Error getting seller user ID:', error);
		throw error;
	}
}

// Get sender name
async function getSenderName(userId: number): Promise<string> {
	try {
		const result = await pool.query('SELECT name FROM "user" WHERE user_id = $1', [userId]);
		if (result.rows.length > 0) {
			return result.rows[0].name;
		}
		return 'Unknown User';
	} catch (error) {
		console.error('Error getting sender name:', error);
		return 'Unknown User';
	}
}

// Send push notification via PHP backend
async function sendPushNotificationForChat(recipientUserId: number, senderId: number, content: string, storeId: number, buyerId: number) {
	try {
		const senderName = await getSenderName(senderId);

		console.log(`[PUSH API] Calling PHP endpoint for recipient=${recipientUserId}, sender=${senderName} (id=${senderId})`);
		const phpBackend = process.env.PHP_BACKEND_URL || 'http://php:80';

		const response = await fetch(`${phpBackend}/api/push/send-chat`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
			recipientUserId,
			senderName,
			message: content,
			storeId,
			buyerId,
			}),
		});

		const result = await response.json();
		console.log(`[PUSH API] Response: ${response.status} - ${JSON.stringify(result)}`);
	} catch (error) {
		console.error('[PUSH API ERROR]', error);
	}
}

// CHAT SOCKET HANDLERS
function setupChatHandlers(socket: Socket, io: Server) {
  const handshakeData = socket.handshake.auth;

  const user = {
    userId: parseInt(handshakeData.userId),
    role: handshakeData.role,
    storeId: handshakeData.storeId ? parseInt(handshakeData.storeId) : undefined,
  };

  const userId = user.userId;

  console.log(` [DEBUG Chat]: User ${userId} with role ${user.role} connected with socket ${socket.id}`);

  // Join room based on role
  if (user.role === 'BUYER') {
    socket.join(`buyer_${userId}`);
  } else if (user.role === 'SELLER') {
    socket.join(`seller_${user.storeId}`);
  }

  // Handle joining a chat room
  socket.on('join_room', ({ storeId, buyerId }: { storeId: number; buyerId: number }) => {
    const roomId = `chat_${storeId}_${buyerId}`;
    socket.join(roomId);
    console.log(`Socket ${socket.id} joined room ${roomId}`);

    // Store the current room in socket data
    socket.data.currentChatRoom = { storeId, buyerId };

    io.to(roomId).emit('user_online', {
      userId,
      timestamp: new Date(),
    });
  });

  // Handle leaving a chat room
  socket.on('leave_room', ({ storeId, buyerId }: { storeId: number; buyerId: number }) => {
    const roomId = `chat_${storeId}_${buyerId}`;
    socket.leave(roomId);
    console.log(`Socket ${socket.id} left room ${roomId}`);

    // Clear current room
    if (socket.data.currentChatRoom?.storeId === storeId &&
        socket.data.currentChatRoom?.buyerId === buyerId) {
      socket.data.currentChatRoom = null;
    }

    io.to(roomId).emit('user_offline', {
      userId,
      timestamp: new Date(),
    });
  });

  // Handle sending a message
  socket.on('send_message', async (data: any) => {
    try {
      const { storeId, buyerId, messageType, content, productId } = data;
      const roomId = `chat_${storeId}_${buyerId}`;

      // Verify authorization
      if (user.role === 'BUYER' && userId !== buyerId) {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      if (user.role === 'SELLER' && user.storeId !== storeId) {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      // Import chatController to use its DB functions
      const { handleSendMessage } = await import('./chatController.js');
      const result = await handleSendMessage(storeId, buyerId, userId, messageType, content, productId);

      if (!result.success) {
        socket.emit('error', { message: result.message });
        return;
      }

      const message = result.data;

      // Broadcast message to the chat room (for users actively in the chat)
      io.to(roomId).emit('new_message', {
        ...message,
        senderName: user.role === 'BUYER' ? 'You' : 'Seller',
      });

      const roomUpdateData = {
        storeId,
        buyerId,
        lastMessage: content,
        lastMessageAt: message.created_at,
      };

      // Determine recipient user ID
      let recipientUserId: number;
      if (user.role === 'BUYER') {
        // Notify buyer's personal room (sender)
        io.to(`buyer_${userId}`).emit('chat_room_updated', roomUpdateData);
        // Notify seller's personal room (recipient)
        io.to(`seller_${storeId}`).emit('chat_room_updated', roomUpdateData);

        // Recipient is the seller, need to get seller user_id
        recipientUserId = await getSellerUserIdFromStore(storeId);
        console.log(`[CHAT] BUYER (${userId}) → SELLER (${recipientUserId}) | Store: ${storeId}`);
      } else {
        // Notify seller's personal room (sender)
        io.to(`seller_${user.storeId}`).emit('chat_room_updated', roomUpdateData);
        // Notify buyer's personal room (recipient)
        io.to(`buyer_${buyerId}`).emit('chat_room_updated', roomUpdateData);

        // Recipient is the buyer
        recipientUserId = buyerId;
        console.log(`[CHAT] SELLER (${userId}) → BUYER (${recipientUserId}) | Store: ${storeId}`);
      }

      // Send push notification to recipient (only if they're not actively in the chat)
      const roomSockets = await io.in(roomId).fetchSockets();
      const recipientInRoom = roomSockets.some(s => {
        const auth = s.handshake.auth;
        return auth.userId && parseInt(auth.userId) === recipientUserId;
      });

      if (!recipientInRoom) {
        // Recipient is not in the chat room, send push notification
        console.log(`[PUSH NOTIF] Sending to userId=${recipientUserId} (recipient is NOT in chat room)`);
        await sendPushNotificationForChat(recipientUserId, userId, content, storeId, buyerId);
      } else {
        console.log(`[PUSH NOTIF] Skipped for userId=${recipientUserId} (recipient is ACTIVE in chat room)`);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Handle typing indicator
  socket.on('typing', ({ storeId, buyerId, isTyping, userName }: any) => {
    const roomId = `chat_${storeId}_${buyerId}`;

    io.to(roomId).emit('typing_indicator', {
      userId: isTyping ? userId : null,
      userName: isTyping ? userName : null,
      isTyping,
    });
  });

  // Handle mark as read
  socket.on('mark_as_read', async (data: any) => {
    try {
      const { storeId, buyerId } = data;
      const roomId = `chat_${storeId}_${buyerId}`;

      const { handleMarkAsRead } = await import('./chatController.js');
      await handleMarkAsRead(storeId, buyerId, userId);

      // Broadcast read receipts
      io.to(roomId).emit('messages_read', {
        storeId,
        buyerId,
        readBy: userId,
      });
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  });

  // Handle heartbeat/ping
  socket.on('ping', () => {
    socket.emit('pong');
  });

  // Handle disconnect for chat users
  socket.on('disconnect', () => {
    if (socket.data.currentChatRoom) {
      const { storeId, buyerId } = socket.data.currentChatRoom;
      const roomId = `chat_${storeId}_${buyerId}`;

      io.to(roomId).emit('user_offline', {
        userId,
        timestamp: new Date(),
      });

      console.log(`Chat: User ${userId} disconnected from room ${roomId}`);
    }
  });
}