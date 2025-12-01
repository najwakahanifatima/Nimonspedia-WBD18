import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { Server } from 'socket.io';
import http from 'http';
import pkg from 'pg';
const { Pool } = pkg;

const app = new Hono();

// Database connection
const pool = new Pool({
  host: process.env.DB_HOST || 'db',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'nimonspedia_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'owen',
});

// Test database connection
pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('Database connection error:', err);
  } else {
    console.log('Database connected successfully at:', res.rows[0].now);
  }
});

// Health check
app.get('/health', (c) => {
  return c.json({ 
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'Node.js Backend'
  });
});

// Admin login endpoint (placeholder)
app.post('/admin/login', async (c) => {
  return c.json({ 
    message: 'Admin login endpoint',
    todo: 'Implement JWT authentication'
  });
});

// REST API Server (port 3000)
const port = 3000;
console.log(`Hono REST API running on port ${port}`);

serve({
  fetch: app.fetch,
  port,
});

// WebSocket Server (port 3001)
const httpServer = http.createServer();
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
    credentials: true,
  },
  path: '/socket.io/',
});

// WebSocket authentication middleware
io.use(async (socket, next) => {
  const sessionId = socket.handshake.auth.sessionId;
  
  console.log('WebSocket connection attempt with session:', sessionId);
  
  // TODO: Verify PHP session with database
  next();
});

// WebSocket connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Join chat room
  socket.on('join-chat', (roomId) => {
    socket.join(`chat-${roomId}`);
    console.log(`User ${socket.id} joined chat room: ${roomId}`);
  });

  // Chat message
  socket.on('chat-message', async (data) => {
    console.log('Chat message received:', data);
    io.to(`chat-${data.roomId}`).emit('new-message', data);
  });

  // Join auction room
  socket.on('join-auction', (auctionId) => {
    socket.join(`auction-${auctionId}`);
    console.log(`User ${socket.id} joined auction room: ${auctionId}`);
  });

  // Place bid
  socket.on('place-bid', async (data) => {
    console.log('Bid received:', data);
    io.to(`auction-${data.auctionId}`).emit('new-bid', data);
  });

  // Typing indicator
  socket.on('typing', (data) => {
    socket.to(`chat-${data.roomId}`).emit('user-typing', {
      userId: data.userId,
      username: data.username
    });
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

httpServer.listen(3001, () => {
  console.log('WebSocket server running on port 3001');
});