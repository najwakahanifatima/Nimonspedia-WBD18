import pool from '../model/database.js';
import { Server as SocketIOServer } from 'socket.io';

let io: SocketIOServer | null = null;

export function setIOForScheduler(socketIO: SocketIOServer) {
  io = socketIO;
  console.log('Socket.IO instance set in auctionScheduler');
}

export function startAuctionScheduler() {
  setInterval(async () => {
    try {
      const startResult = await pool.query(`
        UPDATE auctions 
        SET status = 'active',
            end_time = NOW() + INTERVAL '15 seconds'
        WHERE status = 'scheduled' 
          AND start_time <= NOW()
        RETURNING auction_id, product_id
      `);
      
      if (startResult.rows.length > 0) {
        startResult.rows.forEach((row) => {
          const auctionId = row.auction_id;
          
          console.log(`[Scheduler] Auction ${auctionId} started automatically`);
          
          if (io) {
            io.to(`auction-${auctionId}`).emit('auction-started', {
              auction_id: auctionId,
            });
            
            io.to('auction-list').emit('auction-started', {
              auction_id: auctionId,
            });
          }
        });
      }
    } catch (error) {
      console.error('[Scheduler] Error starting auctions:', error);
    }
  }, 5000);
}

export function startAuctionEndScheduler() {
  setInterval(async () => {
    try {
      const endResult = await pool.query(`
        SELECT 
          a.auction_id, 
          a.product_id, 
          a.quantity,
          a.current_price,
          (SELECT bidder_id FROM auction_bids WHERE auction_id = a.auction_id ORDER BY bid_amount DESC LIMIT 1) as winner_id,
          (SELECT store_id FROM product WHERE product_id = a.product_id) as store_id
        FROM auctions a
        WHERE a.status = 'active'
          AND a.end_time <= NOW()
      `);

      if (endResult.rows.length > 0) {
        for (const row of endResult.rows) {
          const auctionId = row.auction_id;
          const winnerId = row.winner_id;
          const productId = row.product_id;
          const storeId = row.store_id;
          const quantity = row.quantity;
          const currentPrice = row.current_price;

          // Update auction status
          await pool.query(`
            UPDATE auctions 
            SET status = 'ended',
                winner_id = $1
            WHERE auction_id = $2
          `, [winnerId, auctionId]);

          console.log(`[Scheduler] Auction ${auctionId} ended automatically. Winner: ${winnerId || 'None'}`);

          // Create order if there's a winner
          if (winnerId) {
            try {
              const phpBase = process.env.PHP_API_URL || process.env.PHP_BACKEND_URL || 'http://php:80';
              const endpoint = `${phpBase.replace(/\/$/, '')}/api/buyer/auctions/create-order`;
              
              console.log(`[Scheduler] Calling create-order endpoint: ${endpoint}`);
              
              const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  auction_id: auctionId,
                  winner_id: winnerId,
                  product_id: productId,
                  store_id: storeId,
                  quantity: quantity,
                  final_price: currentPrice
                })
              });
              
              const result = await response.json();
              if (result.success) {
                console.log(`[Scheduler]  Order created for auction ${auctionId}, winner ${winnerId}, order_id: ${result.order_id}`);
              } else {
                console.error(`[Scheduler]  Failed to create order for auction ${auctionId}:`, result.message);
              }
            } catch (error) {
              console.error(`[Scheduler] Error creating order for auction ${auctionId}:`, error);
            }
          } else {
            console.log(`[Scheduler] No winner for auction ${auctionId}`);
          }

          if (io) {
            io.to(`auction-${auctionId}`).emit('auction-ended', {
              auction_id: auctionId,
            });

            io.to('auction-list').emit('auction-ended', {
              auction_id: auctionId,
            });
          }
        }
      }
    } catch (error) {
      console.error('[Scheduler] Error ending auctions:', error);
    }
  }, 1000);
}

export function startAuctionCleanupScheduler() {
  setInterval(async () => {
    try {
      const cleanupResult = await pool.query(`
        DELETE FROM auctions 
        WHERE status = 'ended' 
          AND end_time < NOW() - INTERVAL '7 days'
        RETURNING auction_id
      `);

      if (cleanupResult.rows.length > 0) {
        console.log(`[Scheduler] Cleaned up ${cleanupResult.rows.length} old auctions`);
      }
    } catch (error) {
      console.error('[Scheduler] Error cleaning up auctions:', error);
    }
  }, 3600000);
}