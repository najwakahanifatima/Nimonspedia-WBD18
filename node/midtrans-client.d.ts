declare module 'midtrans-client' {
    export interface SnapConfig {
        isProduction?: boolean;
        serverKey: string;
        clientKey: string;
    }

    export interface TransactionDetails {
        order_id: string;
        gross_amount: number;
    }

    export interface ItemDetail {
        id: string;
        price: number;
        quantity: number;
        name: string;
    }

    export interface CustomerDetails {
        first_name: string;
        email: string;
        phone?: string;
    }

    export interface SnapParameter {
        transaction_details: TransactionDetails;
        item_details: ItemDetail[];
        customer_details: CustomerDetails;
        callbacks?: {
            finish?: string;
            error?: string;
            pending?: string;
        };
    }

    export interface SnapResponse {
        token: string;
        redirect_url: string;
    }

    export interface TransactionAPI {
        status(orderId: string): Promise<any>;
        cancel(orderId: string): Promise<any>;
    }

    export class Snap {
        constructor(config: SnapConfig);
        createTransaction(parameter: SnapParameter): Promise<SnapResponse>;
        transaction: TransactionAPI;
    }

    export default {
        Snap: Snap,
    };
}