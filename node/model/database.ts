import { Pool } from 'pg';

const pool = new Pool({
  host: process.env.DB_HOST || 'db',
  database: process.env.DB_NAME || 'nimonspedia_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'owen',
  port: parseInt(process.env.DB_PORT || '5432'),
});

export default pool;