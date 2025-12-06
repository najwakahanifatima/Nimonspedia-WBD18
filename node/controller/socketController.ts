import { Server, Socket } from 'socket.io';

interface BidData {
  auction_id: number;
  bid_amount: number;
}

interface JoinAuctionData {
  auction_id: number;
}

interface User {
  user_id: number;
  name: string;
  role: string;
}

export function setupSocketHandlers(io: Server) {
  console.log('Setting up Socket.IO handlers...');

  // Middleware untuk authentication (optional - bisa implement session check)
  io.use(async (socket, next) => {
    try {
      // TODO: Implement session verification
      // const sessionCookie = socket.handshake.headers.cookie;
      // const user = await verifySession(sessionCookie);
      
      // For now, allow all connections (development mode)
      console.log(`New connection attempt from ${socket.id}`);
      next();
    } catch (error) {
      console.error('Socket authentication failed:', error);
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket: Socket) => {
    console.log(`Client connected: ${socket.id}`);

    // Join auction list room (for auction page)
    socket.on('join-auction-list', () => {
      socket.join('auction-list');
      console.log(`${socket.id} joined auction-list room`);
    });

    // Join specific auction room
    socket.on('join-auction', (data: JoinAuctionData) => {
      const roomName = `auction-${data.auction_id}`;
      socket.join(roomName);
      console.log(`${socket.id} joined ${roomName}`);
      
      // Send confirmation
      socket.emit('joined-auction', {
        auction_id: data.auction_id,
        message: 'Successfully joined auction room',
      });
    });

    // Leave auction room
    socket.on('leave-auction', (data: JoinAuctionData) => {
      const roomName = `auction-${data.auction_id}`;
      socket.leave(roomName);
      console.log(`${socket.id} left ${roomName}`);
    });

    // Handle new bid (broadcast to all users in auction room)
    socket.on('new-bid', (data: BidData & { bidder_name: string; bid_count: number; seconds_remaining: number }) => {
      const roomName = `auction-${data.auction_id}`;
      
      console.log(`New bid on auction ${data.auction_id}: ${data.bid_amount} by ${data.bidder_name}`);
      
      // Broadcast to all clients in auction room (including sender)
      io.to(roomName).emit('bid-update', {
        auction_id: data.auction_id,
        bid_amount: data.bid_amount,
        bidder_name: data.bidder_name,
        bid_count: data.bid_count,
        seconds_remaining: data.seconds_remaining,
        timestamp: new Date().toISOString(),
      });

      // Also broadcast to auction list for real-time price updates
      io.to('auction-list').emit('auction-price-update', {
        auction_id: data.auction_id,
        current_price: data.bid_amount,
        bid_count: data.bid_count,
      });
    });

    // Auction started event
    socket.on('auction-started', (data: { auction_id: number }) => {
      console.log(`Auction ${data.auction_id} started`);
      io.to('auction-list').emit('auction-started', data);
    });

    // Auction ended event
    socket.on('auction-ended', (data: { auction_id: number; winner_id?: number }) => {
      const roomName = `auction-${data.auction_id}`;
      console.log(`Auction ${data.auction_id} ended`);
      
      // Notify auction detail page
      io.to(roomName).emit('auction-ended', data);
      
      // Notify auction list
      io.to('auction-list').emit('auction-ended', data);
    });

    // Countdown update (optional - for smooth countdown sync)
    socket.on('countdown-update', (data: { auction_id: number; seconds_remaining: number }) => {
      const roomName = `auction-${data.auction_id}`;
      socket.to(roomName).emit('countdown-update', data); // Don't send back to sender
    });

    // Disconnect handler
    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);
    });

    // Error handler
    socket.on('error', (error) => {
      console.error(`Socket error for ${socket.id}:`, error);
    });
  });

  return io;
}