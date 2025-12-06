import { Hono } from 'hono';
import type { Server as SocketIOServer } from 'socket.io';

const auctionController = new Hono();

// Store Socket.IO instance (will be set from server.ts)
let io: SocketIOServer | null = null;

export function setSocketIO(socketIO: SocketIOServer) {
  io = socketIO;
}

// POST /api/auctions/emit-bid - Trigger bid event from PHP
auctionController.post('/emit-bid', async (c) => {
    try {
      const body = await c.req.json();
      const { auction_id, bid_amount, bidder_name, bid_count, seconds_remaining } = body;
  
      if (!io) {
        return c.json({ success: false, message: 'Socket.IO not initialized' }, 500);
      }
  
      // Emit to auction room
      io.to(`auction-${auction_id}`).emit('bid-update', {
        auction_id,
        bid_amount,
        bidder_name,
        bid_count,
        seconds_remaining,
        timestamp: new Date().toISOString(),
      });
  
      // Emit to auction list
      io.to('auction-list').emit('auction-price-update', {
        auction_id,
        current_price: bid_amount,
        bid_count,
      });
  
      return c.json({ success: true, message: 'Event emitted' });
    } catch (error) {
      return c.json({
        success: false,
        message: error instanceof Error ? error.message : 'Server error',
      }, 500);
    }
  });

// GET /api/auctions - List all auctions
auctionController.get('/', async (c) => {
  try {
    const status = c.req.query('status') || 'active';
    const page = parseInt(c.req.query('page') || '1');
    const limit = parseInt(c.req.query('limit') || '12');
    
    // TODO: Fetch from database
    // For now, return empty array
    
    return c.json({
      success: true,
      data: [],
      pagination: {
        current_page: page,
        per_page: limit,
        total_items: 0,
        total_pages: 0,
      },
    });
  } catch (error) {
    return c.json({
      success: false,
      message: error instanceof Error ? error.message : 'Server error',
    }, 500);
  }
});

// GET /api/auctions/:id - Get auction detail
auctionController.get('/:id', async (c) => {
  try {
    const auctionId = parseInt(c.req.param('id'));
    
    // TODO: Fetch from database
    
    return c.json({
      success: true,
      data: {
        auction_id: auctionId,
        product_name: 'Sample Product',
        current_price: 100000,
        status: 'active',
      },
    });
  } catch (error) {
    return c.json({
      success: false,
      message: error instanceof Error ? error.message : 'Server error',
    }, 500);
  }
});

// POST /api/auctions/:id/bid - Place a bid
auctionController.post('/:id/bid', async (c) => {
  try {
    const auctionId = parseInt(c.req.param('id'));
    const body = await c.req.json();
    const bidAmount = body.bid_amount;

    // TODO: Validate bid and save to database
    
    // Emit WebSocket event
    if (io) {
      io.to(`auction-${auctionId}`).emit('bid-update', {
        auction_id: auctionId,
        bid_amount: bidAmount,
        bidder_name: 'User', // TODO: Get from session
        bid_count: 1,
        seconds_remaining: 15,
        timestamp: new Date().toISOString(),
      });
    }

    return c.json({
      success: true,
      message: 'Bid placed successfully',
      data: {
        auction_id: auctionId,
        bid_amount: bidAmount,
      },
    });
  } catch (error) {
    return c.json({
      success: false,
      message: error instanceof Error ? error.message : 'Server error',
    }, 500);
  }
});

export default auctionController;