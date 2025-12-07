import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// load env
dotenv.config({
  path: path.resolve(__dirname, "../../.env"),
});

import { Server } from 'socket.io';
import { createServer } from 'http';
import { Client } from 'pg';

interface ChatUser {
  userId: number;
  role: 'BUYER' | 'SELLER';
  storeId?: number;
}

interface TypingIndicator {
  userId: number;
  userName: string;
  storeId: number;
  buyerId: number;
}

// store typing indicators with timeout
const typingIndicators = new Map<string, { userId: number; userName: string; timeout: NodeJS.Timeout }>();

// store user socket mappings
const userSockets = new Map<number, Set<string>>();

const httpServer = createServer();
const io = new Server(httpServer, {
  cors: {
    origin: ['http://localhost:5173', 'http://localhost:8080', 'http://nginx:80'],
    credentials: true,
    methods: ['GET', 'POST'],
  },
  transports: ['websocket', 'polling'],
});

// create PostgreSQL client
let pgClient: Client | null = null;

const getPgClient = (): Client => {
  if (!pgClient) {

    console.log(process.env.DB_HOST);
    console.log(process.env.DB_PORT);
    console.log(process.env.DB_NAME);
    console.log(process.env.DB_USER);
    console.log(process.env.DB_PASSWORD);

    pgClient = new Client({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'nimonspedia_db',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'owen',
    });

    pgClient.connect().catch(err => {
      console.error('PostgreSQL connection error:', err);
      process.exit(1);
    });
  }
  return pgClient;
};

// middleware - verify session
io.use((socket, next) => {
  try {
    const handshakeData = socket.handshake.auth;
    
    if (!handshakeData.userId || !handshakeData.role) {
      return next(new Error('Authentication failed'));
    }

    // attach user info to socket
    (socket as any).user = {
      userId: parseInt(handshakeData.userId),
      role: handshakeData.role,
      storeId: handshakeData.storeId ? parseInt(handshakeData.storeId) : undefined,
    } as ChatUser;

    next();
  } catch (error) {
    next(new Error('Authentication failed'));
  }
});

io.on('connection', (socket) => {
  const user = (socket as any).user as ChatUser;
  const userId = user.userId;

  console.log(`User ${userId} connected with socket ${socket.id}`);

  // track user sockets
  if (!userSockets.has(userId)) {
    userSockets.set(userId, new Set());
  }
  userSockets.get(userId)!.add(socket.id);

  // join room based on role
  if (user.role === 'BUYER') {
    socket.join(`buyer_${userId}`);
  } else if (user.role === 'SELLER') {
    socket.join(`seller_${user.storeId}`);
  }

  // handle joining a chat room
  socket.on('join_room', ({ storeId, buyerId }: { storeId: number; buyerId: number }) => {
    const roomId = `chat_${storeId}_${buyerId}`;
    socket.join(roomId);
    console.log(`Socket ${socket.id} joined room ${roomId}`);

    // notify others that user is online
    io.to(roomId).emit('user_online', {
      userId,
      timestamp: new Date(),
    });
  });

  // handle leaving a chat room
  socket.on('leave_room', ({ storeId, buyerId }: { storeId: number; buyerId: number }) => {
    const roomId = `chat_${storeId}_${buyerId}`;
    socket.leave(roomId);
    console.log(`Socket ${socket.id} left room ${roomId}`);
  });

  // handle sending a message
  socket.on('send_message', async (data: any) => {
    try {
      const { storeId, buyerId, messageType, content, productId } = data;
      const roomId = `chat_${storeId}_${buyerId}`;

      // verify authorization
      if (user.role === 'BUYER' && userId !== buyerId) {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      if (user.role === 'SELLER' && user.storeId !== storeId) {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      // check feature flag
      const flagResult = await getPgClient().query(
        `SELECT is_enabled FROM user_feature_access 
         WHERE user_id = $1 AND feature_name = 'chat_enabled'`,
        [userId]
      );

      if (flagResult.rows.length > 0 && !flagResult.rows[0].is_enabled) {
        socket.emit('error', { message: 'Chat feature is disabled' });
        return;
      }

      // save message to database
      const result = await getPgClient().query(
        `INSERT INTO chat_messages 
         (store_id, buyer_id, sender_id, message_type, content, product_id, is_read, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, false, NOW())
         RETURNING message_id, store_id, buyer_id, sender_id, message_type, content, product_id, is_read, created_at`,
        [storeId, buyerId, userId, messageType, content, productId || null]
      );

      // update chat room last_message_at
      await getPgClient().query(
        `UPDATE chat_room SET last_message_at = NOW(), updated_at = NOW()
         WHERE store_id = $1 AND buyer_id = $2`,
        [storeId, buyerId]
      );

      const message = result.rows[0];

      // broadcast message to room
      io.to(roomId).emit('new_message', {
        ...message,
        senderName: user.role === 'BUYER' ? 'You' : 'Seller',
      });

      // notify user other personal room
      if (user.role === 'BUYER') {
        io.to(`buyer_${userId}`).emit('chat_room_updated', {
          storeId,
          buyerId,
          lastMessage: content,
          lastMessageAt: message.created_at,
        });
      } else {
        io.to(`seller_${storeId}`).emit('chat_room_updated', {
          storeId,
          buyerId,
          lastMessage: content,
          lastMessageAt: message.created_at,
        });
      }
    } catch (error) {
      console.error('Error sending message:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // handle typing indicator
  socket.on('typing', ({ storeId, buyerId, isTyping, userName }: any) => {
    const roomId = `chat_${storeId}_${buyerId}`;
    const typingKey = `${userId}_${roomId}`;

    if (isTyping) {
      // clear previous timeout (klo ada)
      const existing = typingIndicators.get(typingKey);
      if (existing) {
        clearTimeout(existing.timeout);
      }

      const timeout = setTimeout(() => {
        typingIndicators.delete(typingKey);
        io.to(roomId).emit('typing_indicator', {
          userId: null,
          userName: null,
          isTyping: false,
        });
      }, 3000);

      typingIndicators.set(typingKey, {
        userId,
        userName,
        timeout,
      });

      // broadcast typing indicator to room
      io.to(roomId).emit('typing_indicator', {
        userId,
        userName,
        isTyping: true,
      });
    } else {
      // user stop typing
      const existing = typingIndicators.get(typingKey);
      if (existing) {
        clearTimeout(existing.timeout);
        typingIndicators.delete(typingKey);
      }

      io.to(roomId).emit('typing_indicator', {
        userId: null,
        userName: null,
        isTyping: false,
      });
    }
  });

  // handle mark as read
  socket.on('mark_as_read', async (data: any) => {
    try {
      const { storeId, buyerId } = data;
      const roomId = `chat_${storeId}_${buyerId}`;

      await getPgClient().query(
        `UPDATE chat_messages 
         SET is_read = true
         WHERE store_id = $1 AND buyer_id = $2 AND sender_id != $3`,
        [storeId, buyerId, userId]
      );

      // broadcast read receipts
      io.to(roomId).emit('messages_read', {
        storeId,
        buyerId,
        readBy: userId,
      });
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  });

  // handle disconnect
  socket.on('disconnect', () => {
    console.log(`User ${userId} disconnected (socket ${socket.id})`);

    // remove socket from user tracking
    const userSocketSet = userSockets.get(userId);
    if (userSocketSet) {
      userSocketSet.delete(socket.id);
      if (userSocketSet.size === 0) {
        userSockets.delete(userId);
        console.log(`User ${userId} fully disconnected`);
      }
    }

    // clean up typing indicators
    for (const [key, indicator] of typingIndicators.entries()) {
      if (indicator.userId === userId) {
        clearTimeout(indicator.timeout);
        typingIndicators.delete(key);
      }
    }
  });

  // handle heartbeat/ping
  socket.on('ping', () => {
    socket.emit('pong');
  });
});

// shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down...');
  io.close();
  if (pgClient) {
    await pgClient.end();
  }
  process.exit(0);
});

export { io, httpServer };

// start server (if this is the main module)
if (import.meta.url === `file://${process.argv[1]}`) {
  const port = parseInt(process.env.WEBSOCKET_PORT || '3001');
  httpServer.listen(port, () => {
    console.log(`WebSocket server running on port ${port}`);
  });
}
