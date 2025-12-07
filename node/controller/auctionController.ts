import { Hono } from 'hono';
import type { Server as SocketIOServer } from 'socket.io';
import pool from '../model/database.js';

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

  // GET /api/auctions - List auctions
  auctionController.get('/', async (c) => {
    try {
      const status = c.req.query('status') || 'active';
      const page = parseInt(c.req.query('page') || '1');
      const limit = parseInt(c.req.query('limit') || '12');
      const offset = (page - 1) * limit;
  
      const result = await pool.query(`
        SELECT 
          a.auction_id, a.product_id, p.product_name, p.main_image_path,
          a.starting_price, a.current_price, a.quantity,
          a.start_time, a.end_time, a.status, s.store_name,
          (SELECT COUNT(*) FROM auction_bids WHERE auction_id = a.auction_id) as bid_count,
          CASE 
            WHEN a.status = 'active' THEN 
              GREATEST(0, EXTRACT(EPOCH FROM (COALESCE(a.end_time, NOW() + INTERVAL '15 seconds') - NOW())))::INTEGER
            WHEN a.status = 'scheduled' THEN
              GREATEST(0, EXTRACT(EPOCH FROM (a.start_time - NOW())))::INTEGER
            ELSE 0
          END as seconds_remaining
        FROM auction a
        JOIN product p ON a.product_id = p.product_id
        JOIN store s ON p.store_id = s.store_id
        WHERE a.status = $1 AND p.deleted_at IS NULL
        ORDER BY a.start_time DESC
        LIMIT $2 OFFSET $3
      `, [status, limit, offset]);
  
      const countResult = await pool.query(
        'SELECT COUNT(*) FROM auction WHERE status = $1',
        [status]
      );
  
      return c.json({
        success: true,
        data: result.rows,
        pagination: {
          current_page: page,
          per_page: limit,
          total_items: parseInt(countResult.rows[0].count),
          total_pages: Math.ceil(parseInt(countResult.rows[0].count) / limit),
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

// POST /api/auctions/emit-started - Trigger auction start event
auctionController.post('/emit-started', async (c) => {
  try {
      const body = await c.req.json();
      const { auction_id } = body;

      if (!io) {
          return c.json({ success: false, message: 'Socket.IO not initialized' }, 500);
      }

      // Emit to auction detail room
      io.to(`auction-${auction_id}`).emit('auction-started', {
          auction_id,
      });

      // Emit to auction list
      io.to('auction-list').emit('auction-started', {
          auction_id,
      });

      console.log(`Auction ${auction_id} started event emitted`);

      return c.json({ success: true });
  } catch (error) {
      return c.json({
          success: false,
          message: error instanceof Error ? error.message : 'Server error',
      }, 500);
  }
});

auctionController.post('/emit-ended', async (c) => {
  try {
      const body = await c.req.json();
      const { auction_id, product_id, winner_id } = body;

      if (!io) {
          return c.json({ success: false, message: 'Socket.IO not initialized' }, 500);
      }

      // Emit globally
      io.emit('auction-ended', {
          auction_id,
          product_id,
          winner_id,
      });

      console.log(`🏁 Auction ${auction_id} ended event emitted`);

      return c.json({ success: true });
  } catch (error) {
      return c.json({
          success: false,
          message: error instanceof Error ? error.message : 'Server error',
      }, 500);
  }
});

export default auctionController;