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
    const query = 'SELECT user_id AS id, name, email, role, balance, created_at FROM "user" WHERE role != \'ADMIN\' ORDER BY created_at DESC';
    const result = await pool.query(query);
    return result.rows;
  },

  searchUsers: async (searchTerm: string) => {
    const query = 'SELECT user_id AS id, name, email, role, balance, created_at FROM "user" WHERE (name ILIKE $1 OR email ILIKE $1) AND role != \'ADMIN\' ORDER BY created_at DESC';
    const result = await pool.query(query, [`%${searchTerm}%`]);
    return result.rows;
  },

  getUserPassword: async (email: string) => {
    const query = 'SELECT password, email, role FROM "user" WHERE email = $1';
    const result = await pool.query(query, [email]);
    return result.rows[0];
  },

  getAllFeatureAccess: async () => {
    const query = 'SELECT access_id AS id, user_id, feature_name, is_enabled, reason, updated_at FROM "user_feature_access" ORDER BY updated_at DESC';
    const result = await pool.query(query);
    const reverseMap: { [key: string]: string } = {
      'auction_enabled': 'AUCTION',
      'chat_enabled': 'CHAT',
      'checkout_enabled': 'CHECKOUT'
    };
    
    return result.rows.map(row => ({
      ...row,
      feature_name: reverseMap[row.feature_name] || row.feature_name
    }));
  },

  updateFeatureAccess: async (accessId: string, updates: FeatureAccessUpdates) => {
    const fields: string[] = [];
    const values: any[] = [];
    let index = 1;
    if (updates.is_enabled !== undefined) { fields.push(`is_enabled = $${index++}`); values.push(updates.is_enabled); }
    if (updates.reason !== undefined) { fields.push(`reason = $${index++}`); values.push(updates.reason); }
    fields.push(`updated_at = NOW()`);
    values.push(accessId);
    const query = `UPDATE "user_feature_access" SET ${fields.join(', ')} WHERE access_id = $${index} RETURNING *`;
    const result = await pool.query(query, values);
    
    const row = result.rows[0];
    const reverseMap: { [key: string]: string } = {
      'auction_enabled': 'AUCTION',
      'chat_enabled': 'CHAT',
      'checkout_enabled': 'CHECKOUT'
    };
    
    return {
      id: row.access_id,
      user_id: row.user_id,
      feature_name: reverseMap[row.feature_name] || row.feature_name,
      is_enabled: row.is_enabled,
      reason: row.reason,
      updated_at: row.updated_at
    };
  },

  createFeatureAccess: async (userId: string | null, featureName: string, isEnabled: boolean, reason?: string) => {
    const featureMap: { [key: string]: string } = {
      'AUCTION': 'auction_enabled',
      'CHAT': 'chat_enabled',
      'CHECKOUT': 'checkout_enabled'
    };
    
    const dbFeatureName = featureMap[featureName] || featureName;
    const query = 'INSERT INTO "user_feature_access" (user_id, feature_name, is_enabled, reason) VALUES ($1, $2, $3, $4) RETURNING *';
    const result = await pool.query(query, [userId, dbFeatureName, isEnabled, reason]);
    
    const row = result.rows[0];
    const reverseMap: { [key: string]: string } = {
      'auction_enabled': 'AUCTION',
      'chat_enabled': 'CHAT',
      'checkout_enabled': 'CHECKOUT'
    };
    
    return {
      id: row.access_id,
      user_id: row.user_id,
      feature_name: reverseMap[row.feature_name] || row.feature_name,
      is_enabled: row.is_enabled,
      reason: row.reason,
      updated_at: row.updated_at
    };
  },

  deleteFeatureAccess: async (accessId: string) => {
    const query = 'DELETE FROM "user_feature_access" WHERE access_id = $1';
    await pool.query(query, [accessId]);
    return { message: 'Feature access deleted' };
  },

  getFeatureAccessForUser: async (userId: string, featureName: string) => {
    const featureMap: { [key: string]: string } = {
      'AUCTION': 'auction_enabled',
      'CHAT': 'chat_enabled',
      'CHECKOUT': 'checkout_enabled'
    };
    
    const dbFeatureName = featureMap[featureName] || featureName;
    
    // Ambil semua settings (global dan user-specific)
    const query = `
      SELECT * FROM "user_feature_access" 
      WHERE (user_id = $1 OR user_id IS NULL) 
      AND feature_name = $2
    `;
    
    const result = await pool.query(query, [userId, dbFeatureName]);
    
    if (result.rows.length > 0) {
      // Cek apakah ada yang disabled
      const globalSetting = result.rows.find(row => row.user_id === null);
      const userSetting = result.rows.find(row => row.user_id !== null);
      
      // Jika salah satu disabled, maka disabled
      const globalDisabled = globalSetting && !globalSetting.is_enabled;
      const userDisabled = userSetting && !userSetting.is_enabled;
      
      if (globalDisabled || userDisabled) {
        // Prioritas reason: global > user-specific
        const reason = globalDisabled && globalSetting ? globalSetting.reason : (userSetting ? userSetting.reason : null);
        const isGlobal = globalDisabled ? true : false;
        
        return {
          isEnabled: false,
          reason,
          isGlobal
        };
      } else {
        // Semua enabled
        return {
          isEnabled: true,
          reason: null,
          isGlobal: false
        };
      }
    } else {
      // Tidak ada setting, default enabled
      return {
        isEnabled: true,
        reason: null,
        isGlobal: false
      };
    }
  },
  
    getFeatureAccessById: async (accessId: string) => {
    const query = 'SELECT * FROM "user_feature_access" WHERE access_id = $1';
    const result = await pool.query(query, [accessId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    const row = result.rows[0];
    const reverseMap: { [key: string]: string } = {
      'auction_enabled': 'AUCTION',
      'chat_enabled': 'CHAT',
      'checkout_enabled': 'CHECKOUT'
    };
    
    return {
      id: row.access_id,
      user_id: row.user_id,
      feature_name: reverseMap[row.feature_name] || row.feature_name,
      is_enabled: row.is_enabled,
      reason: row.reason,
      updated_at: row.updated_at
    };
  },
};