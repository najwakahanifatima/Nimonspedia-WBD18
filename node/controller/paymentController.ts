import { Hono } from 'hono';
import type { Server as SocketIOServer } from 'socket.io';
import midtransService, { type MidtransNotification } from '../services/midtransService.js';
import pool from '../model/database.js';

const paymentController = new Hono();

let io: SocketIOServer | null = null;

export function setSocketIOForPayment(socketIO: SocketIOServer) {
    io = socketIO;
}

/**
 * POST /api/payment/topup/create
 * Create top-up transaction - CALLED DIRECTLY FROM FRONTEND
 */
paymentController.post('/topup/create', async (c) => {
    try {
        const body = await c.req.json();
        const { amount, userId, sessionId } = body;

        console.log('📥 Topup request:', { amount, userId });

        // Validation
        if (!amount || !userId) {
            return c.json({
                success: false,
                message: 'Missing required fields'
            }, 400);
        }

        if (amount < 10000) {
            return c.json({
                success: false,
                message: 'Minimal top-up Rp 10.000'
            }, 400);
        }

        if (amount > 100000000) {
            return c.json({
                success: false,
                message: 'Maksimal top-up Rp 100.000.000'
            }, 400);
        }

        // Get user from database
        const userResult = await pool.query(
            'SELECT user_id, name, email, role FROM "user" WHERE user_id = $1',
            [userId]
        );

        if (userResult.rows.length === 0) {
            return c.json({
                success: false,
                message: 'User not found'
            }, 404);
        }

        const user = userResult.rows[0];

        if (user.role !== 'BUYER') {
            return c.json({
                success: false,
                message: 'Only buyers can top-up'
            }, 403);
        }

        // Generate order ID
        const orderId = `TOPUP-${userId}-${Date.now()}-${Math.floor(Math.random() * 9999)}`;
        // Save to payment_transactions
        await pool.query(
            `INSERT INTO payment_transactions (order_id, user_id, transaction_type, amount, status)
             VALUES ($1, $2, $3, $4, $5)`,
            [orderId, userId, 'topup', amount, 'pending']
        );

        console.log('📤 Creating Midtrans transaction:', { orderId, amount });

        // Create Midtrans transaction
        const result = await midtransService.createTransaction({
            orderId,
            amount,
            customerDetails: {
                firstName: user.name,
                email: user.email
            },
            itemDetails: [{
                id: 'topup-balance',
                price: amount,
                quantity: 1,
                name: 'Top-up Saldo'
            }],
            transactionType: 'topup'
        });

        if (!result.success) {
            // Rollback
            await pool.query('DELETE FROM payment_transactions WHERE order_id = $1', [orderId]);
            return c.json({
                success: false,
                message: result.message || 'Failed to create payment'
            }, 500);
        }

        // Update with snap token
        await pool.query(
            `UPDATE payment_transactions 
             SET snap_token = $1, snap_redirect_url = $2, updated_at = NOW()
             WHERE order_id = $3`,
            [result.snapToken, result.redirectUrl, orderId]
        );

        console.log('✅ Topup created:', { orderId, snapToken: result.snapToken?.substring(0, 20) + '...' });

        return c.json({
            success: true,
            data: {
                orderId,
                snapToken: result.snapToken,
                redirectUrl: result.redirectUrl
            }
        });

    } catch (error: any) {
        console.error('❌ Topup create error:', error);
        return c.json({
            success: false,
            message: error.message || 'Failed to create topup'
        }, 500);
    }
});

/**
 * GET /api/payment/status/:orderId
 * Get payment status
 */
paymentController.get('/status/:orderId', async (c) => {
    try {
        const orderId = c.req.param('orderId');
        const { userId } = c.req.query();

        if (!orderId || !userId) {
            return c.json({
                success: false,
                message: 'Missing orderId or userId'
            }, 400);
        }

        const result = await pool.query(
            'SELECT * FROM payment_transactions WHERE order_id = $1 AND user_id = $2',
            [orderId, userId]
        );

        if (result.rows.length === 0) {
            return c.json({
                success: false,
                message: 'Transaction not found'
            }, 404);
        }

        return c.json({
            success: true,
            data: result.rows[0]
        });

    } catch (error: any) {
        console.error('❌ Get status error:', error);
        return c.json({
            success: false,
            message: error.message
        }, 500);
    }
});

paymentController.post('/create', async (c) => {
    try {
        const body = await c.req.json();
        const { orderId, amount, customerDetails, itemDetails, transactionType } = body;

        // Validation
        if (!orderId || !amount || !customerDetails || !itemDetails) {
            return c.json({
                success: false,
                message: 'Missing required fields'
            }, 400);
        }

        console.log('📤 Creating Midtrans transaction:', { orderId, amount, transactionType });

        // Create transaction via Midtrans
        const result = await midtransService.createTransaction({
            orderId,
            amount,
            customerDetails,
            itemDetails,
            transactionType
        });

        if (!result.success) {
            return c.json({
                success: false,
                message: result.message
            }, 500);
        }

        return c.json({
            success: true,
            snapToken: result.snapToken,
            redirectUrl: result.redirectUrl
        });

    } catch (error: any) {
        console.error('❌ Payment create error:', error);
        return c.json({
            success: false,
            message: error.message || 'Failed to create payment'
        }, 500);
    }
});

/**
 * POST /api/webhook/payment
 * Midtrans webhook notification handler
 * CRITICAL: This is where payment confirmation happens!
 */
paymentController.post('/payment', async (c) => {
    try {
        const notification: MidtransNotification = await c.req.json();
        
        console.log('🔔 Webhook received:', {
            orderId: notification.order_id,
            transactionStatus: notification.transaction_status,
            paymentType: notification.payment_type
        });

        // Verify signature (CRITICAL for security!)
        const isValid = midtransService.verifySignature(notification);
        
        if (!isValid) {
            console.error('❌ Invalid signature!', notification);
            return c.json({
                success: false,
                message: 'Invalid signature'
            }, 403);
        }

        console.log('✅ Signature verified');

        // Idempotency check - prevent double processing
        const client = await pool.connect();
        
        try {
            await client.query('BEGIN');

            // Check if webhook already processed
            const checkQuery = `
                SELECT log_id, is_processed 
                FROM webhook_logs
                WHERE order_id = $1 AND signature_key = $2
            `;
            const checkResult = await client.query(checkQuery, [
                notification.order_id,
                notification.signature_key
            ]);

            if (checkResult.rows.length > 0 && checkResult.rows[0].is_processed) {
                console.log('⚠️  Webhook already processed, skipping...');
                await client.query('COMMIT');
                return c.json({
                    success: true,
                    message: 'Already processed'
                });
            }

            // Log webhook (with UNIQUE constraint to prevent race condition)
            const logQuery = `
                INSERT INTO webhook_logs (
                    order_id, signature_key, status_code, 
                    transaction_status, raw_data, is_processed
                ) VALUES ($1, $2, $3, $4, $5, $6)
                ON CONFLICT (order_id, signature_key) DO NOTHING
                RETURNING log_id
            `;
            const logResult = await client.query(logQuery, [
                notification.order_id,
                notification.signature_key,
                notification.status_code,
                notification.transaction_status,
                JSON.stringify(notification),
                false
            ]);

            // If INSERT returned nothing, another process is handling it
            if (logResult.rows.length === 0) {
                console.log('⚠️  Concurrent webhook detected, skipping...');
                await client.query('COMMIT');
                return c.json({
                    success: true,
                    message: 'Concurrent request handled'
                });
            }

            // Get payment transaction from database
            const getTransactionQuery = `
                SELECT * FROM payment_transactions 
                WHERE order_id = $1
            `;
            const transactionResult = await client.query(getTransactionQuery, [notification.order_id]);

            if (transactionResult.rows.length === 0) {
                console.error('❌ Transaction not found:', notification.order_id);
                await client.query('ROLLBACK');
                return c.json({
                    success: false,
                    message: 'Transaction not found'
                }, 404);
            }

            const transaction = transactionResult.rows[0];

            // Map Midtrans status to our status
            let newStatus = 'pending';
            let shouldProcessPayment = false;

            const { transaction_status, fraud_status } = notification;

            switch (transaction_status) {
                case 'capture':
                    if (fraud_status === 'accept') {
                        newStatus = 'success';
                        shouldProcessPayment = true;
                    }
                    break;
                case 'settlement':
                    newStatus = 'success';
                    shouldProcessPayment = true;
                    break;
                case 'pending':
                    newStatus = 'pending';
                    break;
                case 'deny':
                case 'cancel':
                case 'expire':
                    newStatus = 'failed';
                    break;
            }

            console.log('📊 Status mapping:', {
                midtransStatus: transaction_status,
                ourStatus: newStatus,
                shouldProcess: shouldProcessPayment
            });

            // Update payment_transactions
            const updateTransactionQuery = `
                UPDATE payment_transactions 
                SET status = $1::VARCHAR,
                    payment_type = $2,
                    midtrans_transaction_id = $3,
                    midtrans_transaction_status = $4,
                    midtrans_fraud_status = $5,
                    raw_notification = $6,
                    updated_at = NOW(),
                    paid_at = CASE WHEN $1::VARCHAR = 'success' THEN NOW() ELSE paid_at END
                WHERE order_id = $7
            `;
            await client.query(updateTransactionQuery, [
                newStatus,
                notification.payment_type,
                notification.transaction_id,
                transaction_status,
                fraud_status || null,
                JSON.stringify(notification),
                notification.order_id
            ]);

            // Process payment (top-up balance or approve order)
            if (shouldProcessPayment && transaction.status !== 'success') {
                if (transaction.transaction_type === 'topup') {
                    // Top-up balance
                    const updateBalanceQuery = `
                        UPDATE "user" 
                        SET balance = balance + $1 
                        WHERE user_id = $2
                        RETURNING balance
                    `;
                    const balanceResult = await client.query(updateBalanceQuery, [
                        transaction.amount,
                        transaction.user_id
                    ]);

                    console.log('💰 Balance updated:', {
                        userId: transaction.user_id,
                        amount: transaction.amount,
                        newBalance: balanceResult.rows[0].balance
                    });

                    // Send push notification via Socket.IO
                    if (io) {
                        io.to(`user-${transaction.user_id}`).emit('balance-updated', {
                            newBalance: balanceResult.rows[0].balance,
                            amount: transaction.amount
                        });
                    }
                } else if (transaction.transaction_type === 'order') {
                    // Auto-approve order (if payment via Midtrans)
                    if (transaction.reference_id) {
                        const updateOrderQuery = `
                            UPDATE "order" 
                            SET status = 'approved',
                                confirmed_at = NOW()
                            WHERE order_id = $1
                        `;
                        await client.query(updateOrderQuery, [transaction.reference_id]);

                        console.log('📦 Order auto-approved:', transaction.reference_id);

                        // Send notification
                        if (io) {
                            io.to(`user-${transaction.user_id}`).emit('order-approved', {
                                orderId: transaction.reference_id
                            });
                        }
                    }
                }
            }

            // Mark webhook as processed
            const markProcessedQuery = `
                UPDATE webhook_logs 
                SET is_processed = true 
                WHERE order_id = $1 AND signature_key = $2
            `;
            await client.query(markProcessedQuery, [
                notification.order_id,
                notification.signature_key
            ]);

            await client.query('COMMIT');

            console.log('✅ Webhook processed successfully');

            return c.json({
                success: true,
                message: 'Webhook processed'
            });

        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }

    } catch (error: any) {
        console.error('❌ Webhook processing error:', error);
        return c.json({
            success: false,
            message: error.message
        }, 500);
    }
});

export default paymentController;