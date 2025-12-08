import { Socket } from 'socket.io-client';

export interface ChatRoom {
    store_id: number;
    buyer_id: number;
    store_name?: string;
    buyer_name?: string;
    store_logo_path?: string;
    last_message_preview?: string;
    last_message_at?: string;
    unread_count: number;
}

export interface User {
    user_id: number;
    role: 'BUYER' | 'SELLER';
    name: string;
    store_id?: number | null;
}

export interface Message {
    message_id: number;
    store_id: number;
    buyer_id: number;
    sender_id: number;
    message_type: 'text' | 'image' | 'item_preview';
    content: string;
    product_id?: number;
    is_read: boolean;
    created_at: string;
}

export interface ChatPanelProps {
    room: ChatRoom;
    user: User;
    socket: Socket;
    chatFlagEnabled: boolean;
}