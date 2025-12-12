import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import adminController from './controller/adminController.js';
import auctionController from './controller/auctionController.js';
import chatController from './controller/chatController.js';
import { setupSocketHandlers } from './controller/socketController.js';
import { setSocketIO } from './controller/auctionController.js';
import { setSocketIO as setAdminSocketIO } from './controller/adminController.js';
import { setSocketIOForChat } from './controller/chatController.js';
import paymentController, { setSocketIOForPayment } from './controller/paymentController.js';
import { 
  setIOForScheduler, 
  startAuctionScheduler, 
  startAuctionEndScheduler,
  startAuctionCleanupScheduler 
} from './scheduler/auctionScheduler.js';

const app = new Hono();

// Routes
app.route('/api/node', adminController);
app.route('/api/auctions', auctionController);
app.route('/api/chat', chatController);
app.route('/api/payment', paymentController);
app.route('/api/webhook', paymentController);

// Health check
app.get('/health', (c) => {
  return c.json({ status: 'ok', message: 'Node.js server running' });
});

// Start Hono on port 3000
const honoPort = 3000;
serve({
  fetch: app.fetch,
  port: honoPort,
});

console.log(`Hono HTTP server running on port ${honoPort}`);

// Create separate HTTP server for Socket.IO on port 3001
const socketPort = 3001;
const httpServer = createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Socket.IO server running. Use /socket.io/ endpoint.');
});

const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:8080', 'http://localhost:5173'],
    credentials: true,
  },
  path: '/socket.io/',
});

// Initialize WebSocket handlers
setupSocketHandlers(io);
setSocketIO(io);
setAdminSocketIO(io);
setSocketIOForChat(io);
setSocketIOForPayment(io);

// setup scheduler
setIOForScheduler(io);

httpServer.listen(socketPort, () => {
  console.log(`Socket.IO server running on port ${socketPort}`);
  console.log(`Allowed origins: ${process.env.ALLOWED_ORIGINS || 'localhost:8080, localhost:5173'}`);

  // Mulai schedulers
  console.log('Starting auction schedulers...');
  startAuctionScheduler();          // Start scheduled auctions (every 5 seconds)
  startAuctionEndScheduler();       // End expired auctions (every 1 second)
  startAuctionCleanupScheduler();   // Cleanup old auctions (every 1 hour)
  console.log('All schedulers started successfully!');
});

export default app;