import midtransClient from 'midtrans-client';
import crypto from 'crypto';

const serverKey = process.env.MIDTRANS_SERVER_KEY || '';
const clientKey = process.env.MIDTRANS_CLIENT_KEY || '';
const isProduction = process.env.MIDTRANS_IS_PRODUCTION === 'true';

// Initialize Snap API
const snap = new midtransClient.Snap({
    isProduction: isProduction,
    serverKey: serverKey,
    clientKey: clientKey
});

export interface CreateTransactionParams {
    orderId: string;
    amount: number;
    customerDetails: {
        firstName: string;
        email: string;
        phone?: string;
    };
    itemDetails: Array<{
        id: string;
        price: number;
        quantity: number;
        name: string;
    }>;
    transactionType: 'topup' | 'order';
}

export interface MidtransNotification {
    order_id: string;
    status_code: string;
    gross_amount: string;
    signature_key: string;
    transaction_status: string;
    fraud_status?: string;
    payment_type: string;
    transaction_time: string;
    transaction_id: string;
    [key: string]: any;
}

class MidtransService {
    /**
     * Create Snap transaction
     */
    async createTransaction(params: CreateTransactionParams) {
        try {
            const parameter = {
                transaction_details: {
                    order_id: params.orderId,
                    gross_amount: params.amount
                },
                item_details: params.itemDetails,
                customer_details: {
                    first_name: params.customerDetails.firstName,
                    email: params.customerDetails.email,
                    phone: params.customerDetails.phone || ''
                },
                callbacks: {
                    finish: `${process.env.APP_URL || 'http://localhost:8080'}/payment/finish`,
                    error: `${process.env.APP_URL || 'http://localhost:8080'}/payment/error`,
                    pending: `${process.env.APP_URL || 'http://localhost:8080'}/payment/pending`
                }
            };

            console.log('Creating Midtrans transaction:', parameter);

            const transaction = await snap.createTransaction(parameter);
            
            return {
                success: true,
                snapToken: transaction.token,
                redirectUrl: transaction.redirect_url
            };
        } catch (error: any) {
            console.error('Midtrans create transaction error:', error);
            return {
                success: false,
                message: error.message || 'Failed to create transaction'
            };
        }
    }

    /**
     * Verify webhook notification signature
     * CRITICAL untuk security!
     */
    verifySignature(notification: MidtransNotification): boolean {
        try {
            const { order_id, status_code, gross_amount, signature_key } = notification;
            
            // Create hash from: orderId + statusCode + grossAmount + serverKey
            const hash = crypto
                .createHash('sha512')
                .update(order_id + status_code + gross_amount + serverKey)
                .digest('hex');

            console.log('Signature verification:', {
                received: signature_key,
                calculated: hash,
                match: hash === signature_key
            });

            return hash === signature_key;
        } catch (error) {
            console.error('Signature verification error:', error);
            return false;
        }
    }

    /**
     * Get transaction status from Midtrans API
     */
    async getTransactionStatus(orderId: string) {
        try {
            const response = await snap.transaction.status(orderId);
            return {
                success: true,
                data: response
            };
        } catch (error: any) {
            console.error('Get transaction status error:', error);
            return {
                success: false,
                message: error.message
            };
        }
    }

    /**
     * Cancel transaction
     */
    async cancelTransaction(orderId: string) {
        try {
            const response = await snap.transaction.cancel(orderId);
            return {
                success: true,
                data: response
            };
        } catch (error: any) {
            console.error('Cancel transaction error:', error);
            return {
                success: false,
                message: error.message
            };
        }
    }
}

export default new MidtransService();