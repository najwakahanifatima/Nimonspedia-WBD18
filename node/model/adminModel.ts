import { Pool } from 'pg';

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: Number(process.env.DB_PORT),
});

interface FeatureAccessUpdates {
  is_enabled?: boolean;
  reason?: string;
}

export default {
  getAllUsers: async () => {
    const query = 'SELECT user_id, name, email, role, balance, created_at FROM "user" WHERE role != \'ADMIN\' ORDER BY created_at DESC';
    const result = await pool.query(query);
    return result.rows;
  },

  searchUsers: async (searchTerm: string) => {
    const query = 'SELECT user_id, name, email, role, balance, created_at FROM "user" WHERE (name ILIKE $1 OR email ILIKE $1) AND role != \'ADMIN\' ORDER BY created_at DESC';
    const result = await pool.query(query, [`%${searchTerm}%`]);
    return result.rows;
  },

  getUserPassword: async (email: string) => {
    const query = 'SELECT password, email, role FROM "user" WHERE email = $1';
    const result = await pool.query(query, [email]);
    return result.rows[0];
  },

  getAllFeatureAccess: async () => {
    const query = 'SELECT user_id, feature_name, is_enabled, reason FROM "user_feature_access" ORDER BY updated_at DESC';
    const result = await pool.query(query);
    return result.rows;
  },

  updateFeatureAccess: async (accessId: string, updates: FeatureAccessUpdates) => {
    const fields: string[] = [];
    const values: any[] = [];
    let index = 1;
    if (updates.is_enabled !== undefined) { fields.push(`is_enabled = $${index++}`); values.push(updates.is_enabled); }
    if (updates.reason) { fields.push(`reason = $${index++}`); values.push(updates.reason); }
    fields.push(`updated_at = NOW()`);
    values.push(accessId);
    const query = `UPDATE "user_feature_access" SET ${fields.join(', ')} WHERE access_id = $${index} RETURNING *`;
    const result = await pool.query(query, values);
    return result.rows[0];
  },

  createFeatureAccess: async (userId: string, featureName: string, isEnabled: boolean, reason?: string) => {
    const query = 'INSERT INTO "user_feature_access" (user_id, feature_name, is_enabled, reason) VALUES ($1, $2, $3, $4) RETURNING *';
    const result = await pool.query(query, [userId, featureName, isEnabled, reason]);
    return result.rows[0];
  },

  deleteFeatureAccess: async (accessId: string) => {
    const query = 'DELETE FROM "user_feature_access" WHERE access_id = $1';
    await pool.query(query, [accessId]);
    return { message: 'Feature access deleted' };
  }
};