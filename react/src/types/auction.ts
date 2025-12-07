export interface Auction {
    auction_id: number;
    product_id: number;
    product_name: string;
    description: string;
    main_image_path: string | null;
    quantity: number;
    starting_price: number;
    current_price: number;
    min_increment: number;
    start_time: string;
    end_time: string | null;
    status: AuctionStatus;
    store_id: number;
    store_name: string;
    store_logo_path?: string | null;
    bid_count: number;
    seconds_remaining: number;
    current_leader_name?: string | null;
}

export interface AuctionDetail extends Auction {
    total_bidders: number;
    bid_history: Bid[];
    is_winning: boolean;
    user_balance: number | null;
    winner_id: number | null;
    winner_name?: string;
    is_seller?: boolean; 
}

export interface Bid {
    bid_id: number;
    bidder_id: number;
    bidder_name: string;
    bid_amount: number;
    bid_time: string;
    is_you: boolean;
}

export type AuctionStatus = 'scheduled' | 'active' | 'ended' | 'cancelled';

export interface Pagination {
    current_page: number;
    per_page: number;
    total_items: number;
    total_pages: number;
}

export interface AuctionListResponse {
    success: boolean;
    data: Auction[];
    pagination: Pagination;
    message?: string;
}

export interface AuctionDetailResponse {
    success: boolean;
    data: AuctionDetail;
    message?: string;
}

export interface PlaceBidRequest {
    bid_amount: number;
}

export interface PlaceBidResponse {
    success: boolean;
    message: string;
    data?: {
        bid_amount: number;
        new_balance: number;
        auction_id: number;
    };
}

// WebSocket Event Types
export interface WsBidUpdate {
    auction_id: number;
    bid_amount: number;
    bidder_name: string;
    bid_count: number;
    seconds_remaining: number;
}

export interface WsAuctionEvent {
    type: 'auction-started' | 'auction-ended' | 'new-bid';
    auction_id: number;
    data?: WsBidUpdate;
}