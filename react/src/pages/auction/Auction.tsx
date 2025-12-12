import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../../components/auction/Navbar';
import auctionService from '../../services/auctionService';
import type { Auction, AuctionStatus, Pagination, WsBidUpdate } from '../../types/auction';
import { Toast } from '../../components/admin/Toast';
import { useSocket } from '../../contexts/SocketContext';

interface User {
  user_id: number;
  name: string;
  email: string;
  role: 'BUYER' | 'SELLER' | 'ADMIN';
  address: string;
}

const AuctionPage: React.FC = () => {
    const navigate = useNavigate();
    const { socket } = useSocket();
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [user, setUser] = useState<User | null>(null);
    const [auctions, setAuctions] = useState<Auction[]>([]);
    const [activeTab, setActiveTab] = useState<'active' | 'scheduled' | 'ended'>('active');
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [pagination, setPagination] = useState<Pagination | null>(null);
    const [timers, setTimers] = useState<Record<number, number>>({});
    const [toast, setToast] = useState<{ type: 'success' | 'danger'; message: string } | null>(null);

    const ITEMS_PER_PAGE = 12;

    // Check authentication on mount
    useEffect(() => {
        const checkAuth = async () => {
            try {
                const response = await axios.get('http://localhost:8080/app/controller/checkAuth.php', {
                    withCredentials: true,
                });
                if (response.data.authenticated && response.data.user) {
                    setIsAuthenticated(true);
                    setUser(response.data.user);
                } else {
                    setIsAuthenticated(false);
                }
            } catch (error) {
                console.error('Auth check error:', error);
                setIsAuthenticated(false);
            }
        };

        checkAuth();
    }, []);

    const fetchAuctions = useCallback(async () => {
        try {
            setLoading(true);
            setError('');

            let apiStatus: 'active' | 'scheduled' | 'ended' = activeTab;

            const response = await auctionService.getAuctions({
                status: apiStatus,
                page: currentPage,
                limit: 12,
                search: searchQuery,
            });

            if (response.success) {
                setAuctions(response.data);
                setPagination(response.pagination);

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

    // WebSocket event listeners for auction-specific events
    useEffect(() => {
        if (!socket) return;

        const handleConnect = () => {
            console.log('[Auction] Using global WebSocket connection');
            socket.emit('join-auction-list');
        };

        const handleFeatureDisabled = (data: {
            feature: string;
            reason: string | null;
            isGlobal: boolean;
            userId? : string | null;
            redirectUrl?: string;
        }) => {
            console.log('Feature disabled:', data);
            console.log('User ID affected:', data.userId);
            setToast({
                type: 'danger',
                message: `Fitur auction telah dinonaktifkan${data.isGlobal ? ' secara global' : ''}.${data.reason ? '\nAlasan: ' + data.reason : ''}`
            });

            setTimeout(() => {
                if (data.redirectUrl) {
                    window.location.href = data.redirectUrl;
                } else {
                    navigate('/');
                }
            }, 2000);
        };

        const handleAuctionStarted = (data: { auction_id: number }) => {
            console.log('Auction started:', data);
            fetchAuctions();
        };

        const handleAuctionEnded = (data: { auction_id: number }) => {
            console.log('Auction ended:', data);
            fetchAuctions();
        };

        const handleBidUpdate = (data: WsBidUpdate) => {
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
        };

        const handleAuctionPriceUpdate = (data: any) => {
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
        };

        // If already connected, join auction list immediately
        if (socket.connected) {
            handleConnect();
        }

        // Add event listeners
        socket.on('connect', handleConnect);
        socket.on('feature-disabled', handleFeatureDisabled);
        socket.on('auction-started', handleAuctionStarted);
        socket.on('auction-ended', handleAuctionEnded);
        socket.on('bid-update', handleBidUpdate);
        socket.on('auction-price-update', handleAuctionPriceUpdate);

        return () => {
            // Clean up event listeners
            socket.off('connect', handleConnect);
            socket.off('feature-disabled', handleFeatureDisabled);
            socket.off('auction-started', handleAuctionStarted);
            socket.off('auction-ended', handleAuctionEnded);
            socket.off('bid-update', handleBidUpdate);
            socket.off('auction-price-update', handleAuctionPriceUpdate);
        };
    }, [socket, navigate, fetchAuctions]);

    useEffect(() => {
        fetchAuctions();
    }, [activeTab, currentPage]);

    useEffect(() => {
        const interval = setInterval(() => {
            setTimers((prev) => {
                const newTimers = { ...prev };
                let needsRefresh = false;

                Object.keys(newTimers).forEach((id) => {
                    const numId = parseInt(id);
                    if (newTimers[numId] > 0) {
                        newTimers[numId] -= 1;

                        if (newTimers[numId] === 0) {
                            needsRefresh = true;
                        }
                    }
                });

                if (needsRefresh) {
                    console.log('Timer expired, refreshing auctions...');
                    setTimeout(() => fetchAuctions(), 1000);
                }

                return newTimers;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [fetchAuctions]);

    // Debounced search (800ms delay)
    useEffect(() => {
        // Skip debounce on initial load
        if (searchQuery === '' && currentPage === 1 && activeTab === 'active') {
            return;
        }

        const timeoutId = setTimeout(() => {
            console.log('Search query:', searchQuery);
            setCurrentPage(1); // Reset to page 1
            fetchAuctions();
        }, 800);

        return () => {
            console.log('Clearing debounce timer');
            clearTimeout(timeoutId);
        };
    }, [searchQuery]);

    const formatTime = (seconds: number): string => {
        if (seconds <= 0) return '00:00:00';
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    const formatRupiah = (amount: number): string => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(amount);
    };

    return (
        <>
            <Navbar isAuthenticated={isAuthenticated} user={user} />
            
            <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
                {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
                
                <div className="max-w-7xl mx-auto">
                    <header className="text-center mb-8">
                        <h1 className="text-4xl font-bold text-teal-600 mb-2">Lelang Produk</h1>
                        <p className="text-gray-600 text-lg">Dapatkan produk dengan harga terbaik melalui lelang</p>
                    </header>

                    <div className="max-w-2xl mx-auto mb-8">
                        <input
                            type="text"
                            placeholder="Cari produk atau toko..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full px-6 py-3 rounded-full border-2 border-gray-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-200 outline-none transition-all"
                        />
                    </div>

                    {/* Tabs with 'Berakhir' */}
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
                        {/* Berakhir Tab */}
                        <button
                            className={`px-6 py-3 font-semibold transition-all relative ${
                                activeTab === 'ended' ? 'text-teal-600' : 'text-gray-500 hover:text-teal-600'
                            }`}
                            onClick={() => {
                                setActiveTab('ended');
                                setCurrentPage(1);
                            }}
                        >
                            Berakhir
                            {activeTab === 'ended' && (
                                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-600"></div>
                            )}
                        </button>
                    </div>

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
                                {activeTab === 'active' && 'Tidak ada lelang yang sedang berlangsung'}
                                {activeTab === 'scheduled' && 'Tidak ada lelang yang akan datang'}
                                {activeTab === 'ended' && 'Belum ada lelang yang berakhir'}
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
                                {auctions.map((auction) => (
                                    <AuctionCard
                                        key={auction.auction_id}
                                        auction={auction}
                                        timeRemaining={timers[auction.auction_id] || 0}
                                        formatTime={formatTime}
                                        formatRupiah={formatRupiah}
                                        isScheduled={activeTab === 'scheduled'}
                                        isEnded={activeTab === 'ended'}
                                    />
                                ))}
                            </div>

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
        </>
    );
};

interface AuctionCardProps {
    auction: Auction;
    timeRemaining: number;
    formatTime: (seconds: number) => string;
    formatRupiah: (amount: number) => string;
    isScheduled: boolean;
    isEnded: boolean;
}

const AuctionCard: React.FC<AuctionCardProps> = ({
    auction,
    timeRemaining,
    formatTime,
    formatRupiah,
    isScheduled,
    isEnded,
}) => {
    const getTimerColor = (seconds: number): string => {
        if (seconds <= 15) return 'bg-red-50 text-red-600 animate-pulse';
        if (seconds <= 60) return 'bg-orange-50 text-orange-600';
        return 'bg-blue-50 text-blue-600';
    };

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
            <div className="relative pt-[75%] overflow-hidden bg-gray-100">
                <img
                    src={getImageSrc(auction.main_image_path)}
                    alt={auction.product_name}
                    className="absolute top-0 left-0 w-full h-full object-cover"
                    onError={(e) => {
                        (e.target as HTMLImageElement).src = '/public/img/placeholder.jpg';
                    }}
                />
                {/* Badge based on status */}
                {!isScheduled && !isEnded && (
                    <div className="absolute top-3 right-3 bg-red-500 text-white px-3 py-1 rounded-full text-xs font-bold uppercase animate-pulse">
                        LIVE
                    </div>
                )}
                {isEnded && (
                    <div className="absolute top-3 right-3 bg-gray-500 text-white px-3 py-1 rounded-full text-xs font-bold uppercase">
                        SELESAI
                    </div>
                )}
            </div>

            <div className="p-4 flex flex-col flex-1">
                <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2 min-h-[3rem]">
                    {auction.product_name}
                </h3>
                <p className="text-sm text-gray-500 mb-3">{auction.store_name}</p>

                {/* Content based on status */}
                {isEnded ? (
                    <>
                        {/* Winner Info */}
                        <div className="bg-gradient-to-r from-teal-50 to-green-50 rounded-lg p-3 mb-3">
                            <p className="text-xs text-gray-600 mb-1">Pemenang:</p>
                            <p className="font-bold text-teal-700 text-sm truncate">
                                {auction.current_leader_name || 'Tidak ada pemenang'}
                            </p>
                        </div>

                        {/* Final Price */}
                        <div className="mb-3">
                            <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">
                                Harga Akhir
                            </p>
                            <p className="text-xl font-bold text-gray-700">
                                {formatRupiah(auction.current_price)}
                            </p>
                        </div>

                        {/* Bid Stats */}
                        <div className="text-sm text-gray-600">
                            <span>Total {auction.bid_count} bidders</span>
                        </div>
                    </>
                ) : (
                    <>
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
                            <span className="font-mono text-lg">{formatTime(timeRemaining)}</span>
                            <span className="text-xs opacity-80 ml-auto">{isScheduled ? 'mulai' : 'tersisa'}</span>
                        </div>
                    </>
                )}
            </div>
        </Link>
    );
};

export default AuctionPage;