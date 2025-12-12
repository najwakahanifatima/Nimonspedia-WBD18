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
        SELECT a.auction_id, a.product_id, MAX(ab.bidder_id) as winner_id
        FROM auctions a
        LEFT JOIN auction_bids ab ON a.auction_id = ab.auction_id
        WHERE a.status = 'active'
          AND a.end_time <= NOW()
        GROUP BY a.auction_id, a.product_id
      `);

      if (endResult.rows.length > 0) {
        for (const row of endResult.rows) {
          const auctionId = row.auction_id;
          const winnerId = row.winner_id;

          await pool.query(`
            UPDATE auctions 
            SET status = 'ended',
                winner_id = $1
            WHERE auction_id = $2
          `, [winnerId, auctionId]);

          console.log(`[Scheduler] Auction ${auctionId} ended automatically. Winner: ${winnerId || 'None'}`);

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