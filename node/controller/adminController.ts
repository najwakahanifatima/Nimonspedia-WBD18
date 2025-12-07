import { Hono } from 'hono';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import adminModel from '../model/adminModel.js';
import { adminAuth } from '../middleware/adminMiddleware.js';

const adminController = new Hono();
const JWT_SECRET = process.env.JWT_SECRET || '';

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

export default adminController;