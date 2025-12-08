import axios from 'axios';
import type { 
    AuctionListResponse, 
    AuctionDetailResponse, 
    PlaceBidResponse,
    PlaceBidRequest 
} from '../types/auction';

// axios
const api = axios.create({
    baseURL: '',
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

export const auctionService = {
    getAuctions: async (params: {
        status?: 'active' | 'scheduled' | 'ended';
        page?: number;
        limit?: number;
        search?: string;
    }): Promise<AuctionListResponse> => {
        const response = await api.get<AuctionListResponse>('/api/buyer/auctions', {
            params: {
                status: params.status || 'active',
                page: params.page || 1,
                limit: params.limit || 12,
                search: params.search || '',
            },
        });
        return response.data;
    },

    getAuctionDetail: async (auctionId: number): Promise<AuctionDetailResponse> => {
        const response = await api.get<AuctionDetailResponse>(`/api/buyer/auctions/${auctionId}`);
        return response.data;
    },

    placeBid: async (auctionId: number, bidAmount: number): Promise<PlaceBidResponse> => {
        const response = await api.post<PlaceBidResponse>(
            `/api/buyer/auctions/${auctionId}/bid`,
            { bid_amount: bidAmount } as PlaceBidRequest
        );
        return response.data;
    },

    getBidHistory: async (auctionId: number, page: number = 1): Promise<{
        success: boolean;
        data: Array<{
            bid_id: number;
            bidder_name: string;
            bid_amount: number;
            bid_time: string;
            is_you: boolean;
        }>;
    }> => {
        const response = await api.get(`/api/buyer/auctions/${auctionId}/bids`, {
            params: { page, limit: 10 },
        });
        return response.data;
    },
};

export default auctionService;