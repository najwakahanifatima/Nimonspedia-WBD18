import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import adminController from './controller/adminController.js';
import { httpServer } from './websocket.js';

// load .env from root directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: resolve(__dirname, '..', '.env') });

const app = new Hono();

app.route('/api/node', adminController);

app.get('/health', (c) => {
  return c.json({ status: 'ok', timestamp: new Date() });
});

const apiPort = 3000;
const wsPort = 3001;

// start API server
console.log(`API Server running on port ${apiPort}`);
serve({
  fetch: app.fetch,
  port: apiPort,
});

// start WebSocket server
httpServer.listen(wsPort, () => {
  console.log(`WebSocket server running on port ${wsPort}`);
});

export default {
  port: apiPort,
  fetch: app.fetch,
};
