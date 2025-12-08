import { Server, Socket } from 'socket.io';
import adminModel from '../model/adminModel.js';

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

  io.use(async (socket, next) => {
    try {
      // TODO: Implement session verification
      console.log(`New connection attempt from ${socket.id}`);
      next();
    } catch (error) {
      console.error('Socket authentication failed:', error);
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket: Socket) => {
    console.log(`Client connected: ${socket.id}`);
    const user = (socket as any).user as User | undefined;

    socket.on('join-auction-list', async () => {
      try {
        const featureCheck = await adminModel.getFeatureAccessForUser(
          user?.user_id.toString() || '0',
          'AUCTION'
        );
        
        if (!featureCheck.isEnabled) {
          socket.emit('feature-disabled', {
            feature: 'auction',
            reason: featureCheck.reason,
            isGlobal: featureCheck.isGlobal,
            redirectUrl: `/disabled?feature=auction&userId=${user?.user_id || ''}`
          });
          return;
        }

        socket.join('auction-list');
        console.log(`${socket.id} joined auction-list room`);
      } catch (error) {
        console.error('Error checking feature access:', error);
        socket.emit('error', { message: 'Failed to join auction list' });
      }
    });

    socket.on('join-auction', async (data: JoinAuctionData) => {
      try {
        const featureCheck = await adminModel.getFeatureAccessForUser(
          user?.user_id.toString() || '0',
          'AUCTION'
        );
        
        if (!featureCheck.isEnabled) {
          socket.emit('feature-disabled', {
            feature: 'auction',
            reason: featureCheck.reason,
            isGlobal: featureCheck.isGlobal,
            redirectUrl: `/disabled?feature=auction&userId=${user?.user_id || ''}`
          });
          return;
        }

        const roomName = `auction-${data.auction_id}`;
        socket.join(roomName);
        console.log(`${socket.id} joined ${roomName}`);
        
        socket.emit('joined-auction', {
          auction_id: data.auction_id,
          message: 'Successfully joined auction room',
        });
      } catch (error) {
        console.error('Error joining auction:', error);
        socket.emit('error', { message: 'Failed to join auction' });
      }
    });

    socket.on('leave-auction', (data: JoinAuctionData) => {
      const roomName = `auction-${data.auction_id}`;
      socket.leave(roomName);
      console.log(`${socket.id} left ${roomName}`);
    });

    socket.on('new-bid', async (data: BidData & { bidder_name: string; bid_count: number; seconds_remaining: number }) => {
      try {
        if (!user) {
          socket.emit('error', { message: 'Authentication required to place bid' });
          return;
        }

        const featureCheck = await adminModel.getFeatureAccessForUser(
          user.user_id.toString(),
          'AUCTION'
        );
        
        if (!featureCheck.isEnabled) {
          socket.emit('feature-disabled', {
            feature: 'auction',
            reason: featureCheck.reason,
            isGlobal: featureCheck.isGlobal,
            redirectUrl: `/disabled?feature=auction&userId=${user.user_id}`
          });
          return;
        }

        const roomName = `auction-${data.auction_id}`;
        
        console.log(`New bid on auction ${data.auction_id}: ${data.bid_amount} by ${data.bidder_name}`);
        
        io.to(roomName).emit('bid-update', {
          auction_id: data.auction_id,
          bid_amount: data.bid_amount,
          bidder_name: data.bidder_name,
          bid_count: data.bid_count,
          seconds_remaining: data.seconds_remaining,
          timestamp: new Date().toISOString(),
        });

        io.to('auction-list').emit('auction-price-update', {
          auction_id: data.auction_id,
          current_price: data.bid_amount,
          bid_count: data.bid_count,
        });
      } catch (error) {
        console.error('Error processing bid:', error);
        socket.emit('error', { message: 'Failed to place bid' });
      }
    });

    socket.on('auction-started', (data: { auction_id: number }) => {
      console.log(`Auction ${data.auction_id} started`);
      io.to('auction-list').emit('auction-started', data);
    });

    socket.on('auction-ended', (data: { auction_id: number; winner_id?: number }) => {
      const roomName = `auction-${data.auction_id}`;
      console.log(`Auction ${data.auction_id} ended`);
      
      io.to(roomName).emit('auction-ended', data);
      io.to('auction-list').emit('auction-ended', data);
    });

    socket.on('countdown-update', (data: { auction_id: number; seconds_remaining: number }) => {
      const roomName = `auction-${data.auction_id}`;
      socket.to(roomName).emit('countdown-update', data);
    });

    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);
    });

    socket.on('error', (error) => {
      console.error(`Socket error for ${socket.id}:`, error);
    });
  });

  return io;
}

export function broadcastFeatureStatus(io: Server, feature: string, userId: string | null, isEnabled: boolean, reason: string | null, isGlobal: boolean) {
  if (!isEnabled) {
    const eventData = {
      feature: feature.toLowerCase(),
      reason,
      isGlobal,
      redirectUrl: `/disabled?feature=${feature.toLowerCase()}&userId=${userId || ''}`
    };

    if (isGlobal) {
      // Broadcast ke semua user di auction-list room
      io.to('auction-list').emit('feature-disabled', eventData);
      
      // Broadcast ke semua auction rooms
      const sockets = io.sockets.sockets;
      sockets.forEach((socket) => {
        const rooms = Array.from(socket.rooms);
        rooms.forEach((room) => {
          if (room.startsWith('auction-')) {
            socket.emit('feature-disabled', eventData);
          }
        });
      });
      
      console.log(`Broadcasted global feature-disabled for ${feature} to all auction rooms`);
    } else if (userId) {
      // Broadcast hanya ke user tertentu
      const sockets = io.sockets.sockets;
      sockets.forEach((socket) => {
        const socketUser = (socket as any).user as User | undefined;
        if (socketUser && socketUser.user_id.toString() === userId) {
          socket.emit('feature-disabled', eventData);
        }
      });
      
      console.log(`Broadcasted user-specific feature-disabled for ${feature} to user ${userId}`);
    }
  }
}