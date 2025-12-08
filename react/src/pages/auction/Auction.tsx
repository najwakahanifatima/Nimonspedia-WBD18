import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { io, Socket } from 'socket.io-client';
import auctionService from '../../services/auctionService';
import axios from 'axios';
import type { Auction, AuctionStatus, Pagination, WsBidUpdate } from '../../types/auction';

const AuctionPage: React.FC = () => {
    const navigate = useNavigate();
    const [auctions, setAuctions] = useState<Auction[]>([]);
    const [activeTab, setActiveTab] = useState<'active' | 'scheduled'>('active');
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [pagination, setPagination] = useState<Pagination | null>(null);
    const [socket, setSocket] = useState<Socket | null>(null);
    const [timers, setTimers] = useState<Record<number, number>>({});

    const ITEMS_PER_PAGE = 12;

    // Initialize WebSocket
    useEffect(() => {
        const socketConnection = io(window.location.origin, {
            path: '/socket.io/',
            withCredentials: true,
        });

        socketConnection.on('connect', () => {
            console.log('WebSocket connected');
            socketConnection.emit('join-auction-list');
        });

        // Handler: Kick user jika fitur disabled
        socketConnection.on('feature-disabled', (data: { 
            feature: string; 
            reason: string | null; 
            isGlobal: boolean;
            redirectUrl?: string;
        }) => {
            console.log('Feature disabled:', data);
            alert(`Fitur auction telah dinonaktifkan${data.isGlobal ? ' secara global' : ''}.${data.reason ? '\nAlasan: ' + data.reason : ''}`);
            
            // Redirect ke home atau halaman disabled
            if (data.redirectUrl) {
                window.location.href = data.redirectUrl;
            } else {
                navigate('/');
            }
        });

        socketConnection.on('auction-started', (data: { auction_id: number }) => {
            console.log('Auction started:', data);
            fetchAuctions();
        });

        socketConnection.on('auction-ended', (data: { auction_id: number }) => {
            console.log('Auction ended:', data);
            fetchAuctions();
        });

        // Update harga real-time saat ada bid baru
        socketConnection.on('bid-update', (data: WsBidUpdate) => {
            console.log('New bid:', data);
            setAuctions((prev) =>
                prev.map((auction) =>
                    auction.auction_id === data.auction_id
                        ? {
                              ...auction,
                              current_price: data.bid_amount,
                              bid_count: data.bid_count,
                          }
                        : auction
                )
            );
            setTimers((prev) => ({
                ...prev,
                [data.auction_id]: data.seconds_remaining,
            }));
        });

        socketConnection.on('auction-price-update', (data: any) => {
            console.log('Price update:', data);
            setAuctions((prev) =>
                prev.map((auction) =>
                    auction.auction_id === data.auction_id
                        ? {
                              ...auction,
                              current_price: data.current_price,
                              bid_count: data.bid_count,
                          }
                        : auction
                )
            );
        });

        socketConnection.on('disconnect', () => {
            console.log('WebSocket disconnected');
        });

        setSocket(socketConnection);

        return () => {
            socketConnection.disconnect();
        };
    }, [navigate]);

    // Fetch auctions dari API
    const fetchAuctions = useCallback(async () => {
        try {
            setLoading(true);
            setError('');
    
            const response = await auctionService.getAuctions({                
                    status: activeTab === 'active' ? 'active' : 'scheduled',
                    page: currentPage,
                    limit: 12,
                    search: searchQuery,
            });
    
            if (response.success) {
                setAuctions(response.data);
                setPagination(response.pagination);
    
                // Initialize timer untuk setiap auction
                const newTimers: Record<number, number> = {};
                response.data.forEach((auction: Auction) => {
                    newTimers[auction.auction_id] = auction.seconds_remaining || 0;
                });
                setTimers(newTimers);
            } else {
                setError(response.message || 'Failed to load auctions');
            }
        } catch (err) {
            console.error('Error fetching auctions:', err);
            setError('Failed to load auctions. Please try again.');
        } finally {
            setLoading(false);
        }
    }, [activeTab, currentPage, searchQuery]);

    useEffect(() => {
        fetchAuctions();
    }, [fetchAuctions]);

    // Countdown timer (update setiap detik)
    useEffect(() => {
        const interval = setInterval(() => {
            setTimers((prev) => {
                const newTimers = { ...prev };
                Object.keys(newTimers).forEach((id) => {
                    const numId = parseInt(id);
                    if (newTimers[numId] > 0) {
                        newTimers[numId] -= 1;
                    }
                });
                return newTimers;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    // Debounced search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            setCurrentPage(1);
        }, 500);

        return () => clearTimeout(timeoutId);
    }, [searchQuery]);

    // Format waktu HH:MM:SS
    const formatTime = (seconds: number): string => {
        if (seconds <= 0) return '00:00:00';
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    // Format Rupiah
    const formatRupiah = (amount: number): string => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(amount);
    };

    return (
        <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <header className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-teal-600 mb-2">Lelang Produk</h1>
                    <p className="text-gray-600 text-lg">Dapatkan produk dengan harga terbaik melalui lelang</p>
                </header>

                {/* Search Bar */}
                <div className="max-w-2xl mx-auto mb-8">
                    <input
                        type="text"
                        placeholder="Cari produk atau toko..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full px-6 py-3 rounded-full border-2 border-gray-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-200 outline-none transition-all"
                    />
                </div>

                {/* Tabs */}
                <div className="flex gap-4 mb-8 border-b-2 border-gray-200">
                    <button
                        className={`px-6 py-3 font-semibold transition-all relative ${
                            activeTab === 'active' ? 'text-teal-600' : 'text-gray-500 hover:text-teal-600'
                        }`}
                        onClick={() => {
                            setActiveTab('active');
                            setCurrentPage(1);
                        }}
                    >
                        Lelang Aktif
                        {activeTab === 'active' && (
                            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-600"></div>
                        )}
                    </button>
                    <button
                        className={`px-6 py-3 font-semibold transition-all relative ${
                            activeTab === 'scheduled' ? 'text-teal-600' : 'text-gray-500 hover:text-teal-600'
                        }`}
                        onClick={() => {
                            setActiveTab('scheduled');
                            setCurrentPage(1);
                        }}
                    >
                        Akan Datang
                        {activeTab === 'scheduled' && (
                            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-600"></div>
                        )}
                    </button>
                </div>

                {/* Loading State */}
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-16">
                        <div className="w-16 h-16 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin mb-4"></div>
                        <p className="text-gray-600">Memuat lelang...</p>
                    </div>
                ) : error ? (
                    <div className="text-center py-16">
                        <p className="text-red-500 text-lg mb-4">{error}</p>
                        <button
                            onClick={fetchAuctions}
                            className="px-6 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
                        >
                            Coba Lagi
                        </button>
                    </div>
                ) : auctions.length === 0 ? (
                    <div className="text-center py-16">
                        <p className="text-gray-500 text-lg">
                            Tidak ada lelang {activeTab === 'active' ? 'yang sedang berlangsung' : 'yang akan datang'}
                        </p>
                    </div>
                ) : (
                    <>
                        {/* Auction Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
                            {auctions.map((auction) => (
                                <AuctionCard
                                    key={auction.auction_id}
                                    auction={auction}
                                    timeRemaining={timers[auction.auction_id] || 0}
                                    formatTime={formatTime}
                                    formatRupiah={formatRupiah}
                                    isScheduled={activeTab === 'scheduled'}
                                />
                            ))}
                        </div>

                        {/* Pagination */}
                        {pagination && pagination.total_pages > 1 && (
                            <div className="flex items-center justify-center gap-4">
                                <button
                                    disabled={currentPage === 1}
                                    onClick={() => setCurrentPage((prev) => prev - 1)}
                                    className="px-6 py-2 bg-teal-600 text-white rounded-lg font-semibold hover:bg-teal-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                                >
                                    Prev
                                </button>
                                <span className="text-gray-600">
                                    Page {currentPage} of {pagination.total_pages}
                                </span>
                                <button
                                    disabled={currentPage === pagination.total_pages}
                                    onClick={() => setCurrentPage((prev) => prev + 1)}
                                    className="px-6 py-2 bg-teal-600 text-white rounded-lg font-semibold hover:bg-teal-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                                >
                                    Next
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    )};

// ===================================
// AUCTION CARD COMPONENT
// ===================================

interface AuctionCardProps {
    auction: Auction;
    timeRemaining: number;
    formatTime: (seconds: number) => string;
    formatRupiah: (amount: number) => string;
    isScheduled: boolean;
}

const AuctionCard: React.FC<AuctionCardProps> = ({
    auction,
    timeRemaining,
    formatTime,
    formatRupiah,
    isScheduled,
}) => {
    // Warna timer berdasarkan sisa waktu
    const getTimerColor = (seconds: number): string => {
        if (seconds <= 15) return 'bg-red-50 text-red-600 animate-pulse';
        if (seconds <= 60) return 'bg-orange-50 text-orange-600';
        return 'bg-blue-50 text-blue-600';
    };

    // Handle gambar dengan fallback
    const getImageSrc = (path: string | null): string => {
        if (!path) return '/public/img/placeholder.jpg';
        if (path.startsWith('/public/')) return path;
        return `/public/uploads/products/${path}`;
    };

    return (
        <Link
            to={`/auctions/${auction.auction_id}`}
            className="bg-white rounded-xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1 flex flex-col"
        >
            {/* Image */}
            <div className="relative pt-[75%] overflow-hidden bg-gray-100">
                <img
                    src={getImageSrc(auction.main_image_path)}
                    alt={auction.product_name}
                    className="absolute top-0 left-0 w-full h-full object-cover"
                    onError={(e) => {
                        (e.target as HTMLImageElement).src = '/public/img/placeholder.jpg';
                    }}
                />
                {!isScheduled && (
                    <div className="absolute top-3 right-3 bg-red-500 text-white px-3 py-1 rounded-full text-xs font-bold uppercase animate-pulse">
                        LIVE
                    </div>
                )}
            </div>

            {/* Body */}
            <div className="p-4 flex flex-col flex-1">
                <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2 min-h-[3rem]">
                    {auction.product_name}
                </h3>
                <p className="text-sm text-gray-500 mb-3">{auction.store_name}</p>

                {/* Price */}
                <div className="mb-3">
                    <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">
                        {isScheduled ? 'Starting Price' : 'Current Bid'}
                    </p>
                    <p className="text-xl font-bold text-teal-600">
                        {formatRupiah(isScheduled ? auction.starting_price : auction.current_price)}
                    </p>
                </div>

                {/* Bid Count / Quantity */}
                <div className="text-sm text-gray-600 mb-3">
                    {isScheduled ? (
                        <span>Quantity: {auction.quantity}</span>
                    ) : (
                        <span>{auction.bid_count} bidders</span>
                    )}
                </div>

                {/* Timer */}
                <div
                    className={`mt-auto flex items-center gap-2 px-3 py-2 rounded-lg font-semibold ${getTimerColor(
                        timeRemaining
                    )}`}
                >
                    <span className="text-lg">⏱</span>
                    <span className="font-mono text-lg">{formatTime(timeRemaining)}</span>
                    <span className="text-xs opacity-80 ml-auto">{isScheduled ? 'mulai' : 'tersisa'}</span>
                </div>
            </div>
        </Link>
    );
};

export default AuctionPage;