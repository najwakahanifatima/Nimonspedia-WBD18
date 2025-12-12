import { Hono } from 'hono';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import adminModel from '../model/adminModel.js';
import { adminAuth } from '../middleware/adminMiddleware.js';
import { Server as SocketIOServer } from 'socket.io';
import { broadcastFeatureStatus } from './socketController.js';
import pool from '../model/database.js';

// DEFINISIKAN TIPE VARIABLES AGAR C.GET('USER') TIDAK ERROR
type Variables = {
  user: {
    email: string;
    role: string;
  }
}

// GUNAKAN GENERIC SAAT INISIALISASI HONO
const adminController = new Hono<{ Variables: Variables }>();
const JWT_SECRET = process.env.JWT_SECRET || '';

// Socket.IO instance
let io: SocketIOServer | null = null;

export function setSocketIO(socketIO: SocketIOServer) {
  io = socketIO;
  console.log('Socket.IO instance set in adminController');
}

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is not defined in environment variables');
}

adminController.post('/admin/login', async (c) => {
  try {
    const { email, password } = await c.req.json();
    if (!email || !password) return c.json({ error: 'Email and password required' }, 400);
    const user = await adminModel.getUserPassword(email);
    if (!user || !(await bcrypt.compare(password, user.password)) || user.role !== 'ADMIN') {
      return c.json({ error: 'Invalid credentials' }, 401);
    }
    const token = jwt.sign({ email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '1h' });
    return c.json({ token });
  } catch (error) {
    return c.json({ error: (error as Error).message }, 500);
  }
});

adminController.get('/admin/users', adminAuth, async (c) => {
  try {
    const users = await adminModel.getAllUsers();
    return c.json(users);
  } catch (error) {
    return c.json({ error: (error as Error).message }, 500);
  }
});

adminController.get('/admin/users/search', adminAuth, async (c) => {
  try {
    const { term } = c.req.query();
    if (!term) return c.json({ error: 'Search term required' }, 400);
    const users = await adminModel.searchUsers(term);
    return c.json(users);
  } catch (error) {
    return c.json({ error: (error as Error).message }, 500);
  }
});

adminController.get('/admin/feature-access', adminAuth, async (c) => {
  try {
    const features = await adminModel.getAllFeatureAccess();
    return c.json(features);
  } catch (error) {
    return c.json({ error: (error as Error).message }, 500);
  }
});

adminController.put('/admin/feature-access/:id', adminAuth, async (c) => {
  try {
    const { id } = c.req.param();
    const updates = await c.req.json();
    const normalizedUpdates = {
      is_enabled: updates.is_enabled !== undefined ? updates.is_enabled : updates.isEnabled,
      reason: updates.reason
    };
    
    const result = await adminModel.updateFeatureAccess(id, normalizedUpdates);
    
    // Broadcast feature status change via WebSocket
    if (io && normalizedUpdates.is_enabled === false) {
      const isGlobal = result.user_id === null;
      const userId = result.user_id ? result.user_id.toString() : null;
      
      console.log(`Broadcasting feature-disabled: feature=${result.feature_name}, userId=${userId}, isGlobal=${isGlobal}`);
      
      broadcastFeatureStatus(
        io,
        result.feature_name,
        userId,
        false,
        normalizedUpdates.reason || null,
        isGlobal
      );
    }
    
    return c.json(result);
  } catch (error) {
    return c.json({ error: (error as Error).message }, 500);
  }
});

adminController.post('/admin/feature-access', adminAuth, async (c) => {
  try {
    const { userId, featureName, isEnabled, reason } = await c.req.json();
    if (!featureName) return c.json({ error: 'Feature name required' }, 400);
    const result = await adminModel.createFeatureAccess(userId, featureName, isEnabled, reason);
    
    // Broadcast feature status change via WebSocket
    if (io && isEnabled === false) {
      const isGlobal = !userId;
      
      console.log(`Broadcasting feature-disabled (new): feature=${featureName}, userId=${userId}, isGlobal=${isGlobal}`);
      
      broadcastFeatureStatus(
        io,
        featureName,
        userId || null,
        false,
        reason || null,
        isGlobal
      );
    }
    
    return c.json(result);
  } catch (error) {
    return c.json({ error: (error as Error).message }, 500);
  }
});

adminController.delete('/admin/feature-access/:id', adminAuth, async (c) => {
  try {
    const { id } = c.req.param();
    const result = await adminModel.deleteFeatureAccess(id);
    return c.json(result);
  } catch (error) {
    return c.json({ error: (error as Error).message }, 500);
  }
});

adminController.get('/admin/feature-access/user/:userId/feature/:featureName', async (c) => {
  try {
    const { userId, featureName } = c.req.param();
    const result = await adminModel.getFeatureAccessForUser(userId, featureName);
    return c.json(result);
  } catch (error) {
    return c.json({ error: (error as Error).message }, 500);
  }
});

// === REVIEW MODERATION ENDPOINTS ===

// 1. GET All Reviews
adminController.get('/admin/reviews', adminAuth, async (c) => {
  try {
    const page = parseInt(c.req.query('page') || '1');
    const limit = 10;
    const offset = (page - 1) * limit;

    const query = `
      SELECT 
        r.review_id, r.rating, r.comment, r.is_hidden, r.created_at,
        u.name as buyer_name,
        p.product_name,
        (SELECT COUNT(*) FROM review_responses WHERE review_id = r.review_id AND user_id = (SELECT user_id FROM "user" WHERE role = 'ADMIN' LIMIT 1)) as admin_replied
      FROM reviews r
      JOIN "user" u ON r.user_id = u.user_id
      JOIN product p ON r.product_id = p.product_id
      ORDER BY r.created_at DESC
      LIMIT $1 OFFSET $2
    `;
    
    const result = await pool.query(query, [limit, offset]);
    const countResult = await pool.query('SELECT COUNT(*) FROM reviews');

    return c.json({
      data: result.rows,
      total: parseInt(countResult.rows[0].count),
      page,
      limit
    });
  } catch (error) {
    return c.json({ error: (error as Error).message }, 500);
  }
});

// 2. PUT Toggle Hide/Show Review
adminController.put('/admin/reviews/:id/visibility', adminAuth, async (c) => {
  try {
    const reviewId = c.req.param('id');
    const { is_hidden } = await c.req.json();

    await pool.query('UPDATE reviews SET is_hidden = $1 WHERE review_id = $2', [is_hidden, reviewId]);
    
    return c.json({ success: true, message: `Review ${is_hidden ? 'hidden' : 'visible'}` });
  } catch (error) {
    return c.json({ error: (error as Error).message }, 500);
  }
});

// 3. POST Admin Reply
adminController.post('/admin/reviews/:id/reply', adminAuth, async (c) => {
  try {
    const reviewId = c.req.param('id');
    const { comment } = await c.req.json();
    
    // c.get('user') sekarang aman karena generic type Variables
    const adminUser = c.get('user'); 
    
    const adminQuery = await pool.query('SELECT user_id FROM "user" WHERE email = $1', [adminUser.email]);
    if (adminQuery.rows.length === 0) return c.json({ error: 'Admin not found' }, 404);
    const adminId = adminQuery.rows[0].user_id;

    await pool.query(
      'INSERT INTO review_responses (review_id, user_id, comment) VALUES ($1, $2, $3)',
      [reviewId, adminId, comment]
    );

    return c.json({ success: true, message: 'Reply added' });
  } catch (error) {
    return c.json({ error: (error as Error).message }, 500);
  }
});

export default adminController;