import { Hono } from 'hono';
import type { Server as SocketIOServer } from 'socket.io';
import pool from '../model/database.js';

const chatController = new Hono();
let io: SocketIOServer | null = null;
export function setSocketIOForChat(socketIO: SocketIOServer) {
  io = socketIO;
}

// GET /api/chat/rooms - Get chat rooms for a user
chatController.get('/rooms', async (c) => {
  try {
    // TODO: Get user from session
    const userId = c.req.query('userId');
    const role = c.req.query('role');

    if (!userId || !role) {
      return c.json({ success: false, message: 'Missing userId or role' }, 400);
    }

    let query = '';
    let params: any[] = [];

    if (role === 'BUYER') {
      query = `
        SELECT
          cr.store_id,
          cr.buyer_id,
          s.store_name,
          s.store_logo_path,

          -- Last message preview
          (
            SELECT
              CASE
                WHEN message_type = 'text' THEN content
                WHEN message_type = 'image' THEN 'Anda mengirim Foto'
                WHEN message_type = 'item_preview' THEN 'Anda mengirim Item'
                ELSE 'Pesan'
              END
            FROM chat_messages
            WHERE store_id = cr.store_id AND buyer_id = cr.buyer_id
            ORDER BY created_at DESC
            LIMIT 1
          ) AS last_message_preview,

          -- Last message timestamp
          (
            SELECT created_at
            FROM chat_messages
            WHERE store_id = cr.store_id AND buyer_id = cr.buyer_id
            ORDER BY created_at DESC
            LIMIT 1
          ) AS last_message_at,

          -- Unread count
          (
            SELECT COUNT(*)
            FROM chat_messages
            WHERE store_id = cr.store_id
            AND buyer_id = cr.buyer_id
            AND sender_id != $1
            AND is_read = false
          ) AS unread_count

        FROM chat_room cr
        JOIN store s ON cr.store_id = s.store_id
        WHERE cr.buyer_id = $1
        ORDER BY last_message_at DESC NULLS LAST
      `;
      params = [userId];
    } else if (role === 'SELLER') {
      const storeId = c.req.query('storeId');
      if (!storeId) {
        return c.json({ success: false, message: 'Missing storeId for seller' }, 400);
      }
      query = `
        SELECT
          cr.store_id,
          cr.buyer_id,
          u.name AS buyer_name,
          s.store_name,
          s.store_logo_path,

          (
            SELECT
              CASE
                WHEN cm.message_type = 'text' THEN cm.content

                WHEN cm.message_type = 'image' THEN
                  CASE WHEN cm.sender_id = $1
                    THEN 'Anda mengirim Foto'
                    ELSE 'Mengirim Foto'
                  END

                WHEN cm.message_type = 'item_preview' THEN
                  CASE WHEN cm.sender_id = $1
                    THEN 'Anda mengirim Item'
                    ELSE 'Mengirim Item'
                  END

                ELSE 'Pesan'
              END
            FROM chat_messages cm
            WHERE cm.store_id = cr.store_id
            AND cm.buyer_id = cr.buyer_id
            ORDER BY cm.created_at DESC
            LIMIT 1
          ) AS last_message_preview,

          (
            SELECT created_at
            FROM chat_messages cm
            WHERE cm.store_id = cr.store_id
            AND cm.buyer_id = cr.buyer_id
            ORDER BY cm.created_at DESC
            LIMIT 1
          ) AS last_message_at,

          (
            SELECT COUNT(*)
            FROM chat_messages cm
            WHERE cm.store_id = cr.store_id
            AND cm.buyer_id = cr.buyer_id
            AND cm.sender_id != $1
            AND cm.is_read = false
          ) AS unread_count

        FROM chat_room cr
        JOIN store s ON s.store_id = cr.store_id
        JOIN "user" u ON u.user_id = cr.buyer_id
        WHERE s.user_id = $1
        ORDER BY last_message_at DESC NULLS LAST
      `;
      params = [userId];
    }

    const result = await pool.query(query, params);

    return c.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Error fetching chat rooms:', error);
    return c.json({
      success: false,
      message: error instanceof Error ? error.message : 'Server error',
    }, 500);
  }
});

// POST /api/chat/room - Create or get chat room
chatController.post('/room', async (c) => {
  try {
    const body = await c.req.json();
    const { storeId, buyerId } = body;

    if (!storeId || !buyerId) {
      return c.json({ success: false, message: 'Missing storeId or buyerId' }, 400);
    }

    // Check if room exists
    const existingRoom = await pool.query(
      `SELECT * FROM chat_room WHERE store_id = $1 AND buyer_id = $2`,
      [storeId, buyerId]
    );

    if (existingRoom.rows.length > 0) {
      return c.json({
        success: true,
        data: existingRoom.rows[0],
      });
    }

    // Create new room
    const result = await pool.query(
      `INSERT INTO chat_room (store_id, buyer_id, created_at, updated_at)
       VALUES ($1, $2, NOW(), NOW())
       RETURNING *`,
      [storeId, buyerId]
    );

    return c.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error creating chat room:', error);
    return c.json({
      success: false,
      message: error instanceof Error ? error.message : 'Server error',
    }, 500);
  }
});

// POST /api/chat/rooms/:storeId/:buyerId - Create or get chat room (alt)
chatController.post('/rooms/:storeId/:buyerId', async (c) => {
  try {
    const storeId = parseInt(c.req.param('storeId'));
    const buyerId = parseInt(c.req.param('buyerId'));

    if (!storeId || !buyerId) {
      return c.json({ success: false, message: 'Invalid storeId or buyerId' }, 400);
    }

    // Check if room exists
    const existingRoom = await pool.query(
      `SELECT * FROM chat_room WHERE store_id = $1 AND buyer_id = $2`,
      [storeId, buyerId]
    );

    if (existingRoom.rows.length > 0) {
      return c.json({
        success: true,
        data: existingRoom.rows[0],
      });
    }

    // Create new room
    const result = await pool.query(
      `INSERT INTO chat_room (store_id, buyer_id, created_at, updated_at)
       VALUES ($1, $2, NOW(), NOW())
       RETURNING *`,
      [storeId, buyerId]
    );

    return c.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error creating chat room:', error);
    return c.json({
      success: false,
      message: error instanceof Error ? error.message : 'Server error',
    }, 500);
  }
});

// GET /api/chat/rooms/:storeId/:buyerId/messages - Get messages for a specific room
chatController.get('/rooms/:storeId/:buyerId/messages', async (c) => {
  try {
    const storeId = parseInt(c.req.param('storeId'));
    const buyerId = parseInt(c.req.param('buyerId'));
    const limit = parseInt(c.req.query('limit') || '50');
    const offset = parseInt(c.req.query('offset') || '0');
    const beforeMessageId = c.req.query('beforeMessageId');

    if (!storeId || !buyerId) {
      return c.json({ success: false, message: 'Invalid storeId or buyerId' }, 400);
    }

    let query = '';
    let params: any[] = [];

    if (beforeMessageId) {
      // Load older messages (pagination)
      query = `
        SELECT
          message_id,
          store_id,
          buyer_id,
          sender_id,
          message_type,
          content,
          product_id,
          is_read,
          created_at
        FROM chat_messages
        WHERE store_id = $1 AND buyer_id = $2 AND message_id < $3
        ORDER BY message_id DESC
        LIMIT $4
      `;
      params = [storeId, buyerId, parseInt(beforeMessageId), limit];
    } else {
      // Initial load - get messages with offset
      query = `
        SELECT
          message_id,
          store_id,
          buyer_id,
          sender_id,
          message_type,
          content,
          product_id,
          is_read,
          created_at
        FROM chat_messages
        WHERE store_id = $1 AND buyer_id = $2
        ORDER BY message_id DESC
        LIMIT $3 OFFSET $4
      `;
      params = [storeId, buyerId, limit, offset];
    }

    const result = await pool.query(query, params);

    console.log("Messages retrieved: ", result.rows.length);

    return c.json({
      success: true,
      data: result.rows.reverse(),
    });
  } catch (error) {
    console.error('Error fetching messages:', error);
    return c.json({
      success: false,
      message: error instanceof Error ? error.message : 'Server error',
    }, 500);
  }
});

// POST /api/chat/rooms/:storeId/:buyerId/upload - Upload image for chat
import { writeFile, mkdir } from "fs/promises";
import path from "path";

chatController.post('/rooms/:storeId/:buyerId/upload', async (c) => {
  try {
    const storeId = Number(c.req.param("storeId"));
    const buyerId = Number(c.req.param("buyerId"));

    const body = await c.req.parseBody();
    const file = body["file"];

    if (!file || !(file instanceof File)) {
      console.log("Received body:", body);
      return c.json({ success: false, message: "No valid file uploaded" }, 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    const uploadDir = path.join(
      '/var/www/html',
      'src/public/uploads/chat_images'
    );

    await mkdir(uploadDir, { recursive: true });

    const filename = `${storeId}_${buyerId}_${Date.now()}_${file.name}`;
    const savedPath = path.join(uploadDir, filename);

    await writeFile(savedPath, buffer);
    const fileUrl = `/uploads/chat_images/${filename}`;

    return c.json({ success: true, url: fileUrl });
  } catch (error) {
    console.error("Upload error:", error);
    return c.json({ success: false, message: "Server error" }, 500);
  }
});

// HELPER FUNCTIONS FOR SOCKET HANDLERS
export async function handleSendMessage(
  storeId: number,
  buyerId: number,
  senderId: number,
  messageType: string,
  content: string,
  productId?: number
) {
  try {
    // Check feature flag
    const flagResult = await pool.query(
      `SELECT is_enabled FROM user_feature_access
       WHERE user_id = $1 AND feature_name = 'chat_enabled'`,
      [senderId]
    );

    if (flagResult.rows.length > 0 && !flagResult.rows[0].is_enabled) {
      return { success: false, message: 'Chat feature is disabled' };
    }

    // Save message to database
    const result = await pool.query(
      `INSERT INTO chat_messages
       (store_id, buyer_id, sender_id, message_type, content, product_id, is_read, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, false, NOW())
       RETURNING message_id, store_id, buyer_id, sender_id, message_type, content, product_id, is_read, created_at`,
      [storeId, buyerId, senderId, messageType, content, productId || null]
    );

    // Update chat room last_message_at
    await pool.query(
      `UPDATE chat_room SET last_message_at = NOW(), updated_at = NOW()
       WHERE store_id = $1 AND buyer_id = $2`,
      [storeId, buyerId]
    );

    return { success: true, data: result.rows[0] };
  } catch (error) {
    console.error('Error in handleSendMessage:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Failed to send message',
    };
  }
}

export async function handleMarkAsRead(storeId: number, buyerId: number, userId: number) {
  try {
    await pool.query(
      `UPDATE chat_messages
       SET is_read = true
       WHERE store_id = $1 AND buyer_id = $2 AND sender_id != $3`,
      [storeId, buyerId, userId]
    );
  } catch (error) {
    console.error('Error in handleMarkAsRead:', error);
    throw error;
  }
}

// GET /api/chat/unread_count - Get total unread count for a user
chatController.get('/unread_count', async (c) => {
  try {
    const userId = c.req.query('userId');
    const role = c.req.query('role');
    const storeId = c.req.query('storeId');

    if (!userId || !role) {
      return c.json({ success: false, message: 'Missing userId or role' }, 400);
    }

    let query = '';
    let params: any[] = [];

    if (role === 'BUYER') {
      // Count unread messages from sellers in all buyer's chat rooms
      query = `
        SELECT COALESCE(SUM(unread), 0) AS total_unread
        FROM (
          SELECT COUNT(*) AS unread
          FROM chat_messages cm
          WHERE cm.buyer_id = $1
          AND cm.sender_id != $1
          AND cm.is_read = false
          GROUP BY cm.store_id, cm.buyer_id
        ) AS unread_counts
      `;
      params = [userId];
    } else if (role === 'SELLER') {
      if (!storeId) {
        return c.json({ success: false, message: 'Missing storeId for seller' }, 400);
      }
      // Count unread messages from buyers in all seller's chat rooms
      query = `
        SELECT COALESCE(SUM(unread), 0) AS total_unread
        FROM (
          SELECT COUNT(*) AS unread
          FROM chat_messages cm
          WHERE cm.store_id = $1
          AND cm.sender_id != $2
          AND cm.is_read = false
          GROUP BY cm.store_id, cm.buyer_id
        ) AS unread_counts
      `;
      params = [storeId, userId];
    } else {
      return c.json({ success: false, message: 'Invalid role' }, 400);
    }

    const result = await pool.query(query, params);
    const unreadCount = parseInt(result.rows[0]?.total_unread || '0');

    return c.json({
      success: true,
      unread: unreadCount,
    });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    return c.json({
      success: false,
      message: error instanceof Error ? error.message : 'Server error',
    }, 500);
  }
});

export default chatController;
export { io as chatIO };
