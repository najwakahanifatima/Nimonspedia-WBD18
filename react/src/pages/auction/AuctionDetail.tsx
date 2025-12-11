import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import auctionService from '../../services/auctionService';
import type { AuctionDetail, Bid, WsBidUpdate } from '../../types/auction';
import { Toast } from '../../components/admin/Toast';
import axios from 'axios';
import { useSocket } from '../../contexts/SocketContext';

const AuctionDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { socket } = useSocket();
    const auctionId = parseInt(id || '0');

    const [auction, setAuction] = useState<AuctionDetail | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [bidAmount, setBidAmount] = useState<string>('');
    const [bidding, setBidding] = useState<boolean>(false);
    const [bidError, setBidError] = useState<string | null>(null);
    const [bidSuccess, setBidSuccess] = useState<string | null>(null);
    const [timeRemaining, setTimeRemaining] = useState<number>(0);
    const [toast, setToast] = useState<{ type: 'success' | 'danger'; message: string } | null>(null);
    
    const isFetchingRef = useRef(false);
    const fetchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
    
    const userRole = (window as any).USER_ROLE || 'BUYER';
    const backUrl = userRole === 'SELLER' ? '/seller/products' : '/auctions';

    // Fetch auction detail
    const fetchAuction = useCallback(async () => {
        if (!auctionId || isFetchingRef.current) return;

        isFetchingRef.current = true;

        try {
            const response = await auctionService.getAuctionDetail(auctionId);
            if (response.success && response.data) {
                setAuction(response.data);
                setTimeRemaining(response.data.seconds_remaining);
            } else {
                setError(response.message || 'Failed to load auction');
            }
        } catch (err) {
            console.error('Error fetching auction:', err);
            setError('Failed to load auction. Please try again.');
        } finally {
            setLoading(false);
            isFetchingRef.current = false;
        }
    }, [auctionId]);

    // WebSocket event listeners for auction detail
    useEffect(() => {
        if (!socket || !auctionId) return;

        const handleConnect = () => {
            console.log('[AuctionDetail] Using global WebSocket connection');
            socket.emit('join-auction', { auction_id: auctionId });
        };

        const handleBidUpdate = (data: WsBidUpdate) => {
            if (data.auction_id === auctionId) {
                console.log('Bid update:', data.bid_amount);

                setAuction((prev) => {
                    if (!prev) return prev;
                    return {
                        ...prev,
                        current_price: data.bid_amount,
                        bid_count: data.bid_count,
                    };
                });
                setTimeRemaining(data.seconds_remaining);

                // Debounced fetch for bid history
                if (fetchTimeoutRef.current) {
                    clearTimeout(fetchTimeoutRef.current);
                }
                fetchTimeoutRef.current = setTimeout(() => {
                    fetchAuction();
                }, 500);
            }
        };

        const handleAuctionEnded = (data: { auction_id: number }) => {
            if (data.auction_id === auctionId) {
                console.log('Auction ended');
                fetchAuction();
            }
        };

        const handleAuctionStarted = (data: { auction_id: number }) => {
            if (data.auction_id === auctionId) {
                console.log('Auction started');
                fetchAuction();
            }
        };

        // If already connected, join auction immediately
        if (socket.connected) {
            handleConnect();
        }

        // Add event listeners
        socket.on('connect', handleConnect);
        socket.on('bid-update', handleBidUpdate);
        socket.on('auction-ended', handleAuctionEnded);
        socket.on('auction-started', handleAuctionStarted);

        return () => {
            // Leave auction room
            socket.emit('leave-auction', { auction_id: auctionId });

            // Clean up event listeners
            socket.off('connect', handleConnect);
            socket.off('bid-update', handleBidUpdate);
            socket.off('auction-ended', handleAuctionEnded);
            socket.off('auction-started', handleAuctionStarted);
        };
    }, [socket, auctionId, fetchAuction]);

    // Initial load
    useEffect(() => {
        fetchAuction();
    }, [fetchAuction]);

    // Countdown timer 
    useEffect(() => {
        // Stop timer if auction not active/scheduled
        if (!auction || !['active', 'scheduled'].includes(auction.status)) {
            if (timerIntervalRef.current) {
                clearInterval(timerIntervalRef.current);
                timerIntervalRef.current = null;
            }
            return;
        }

        // Clear any existing timer
        if (timerIntervalRef.current) {
            clearInterval(timerIntervalRef.current);
        }

        // Start new timer
        timerIntervalRef.current = setInterval(() => {
            setTimeRemaining((prev) => {
                if (prev <= 1) {
                    console.log('Timer expired, fetching immediately');
                    fetchAuction(); 
                    
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        // Cleanup
        return () => {
            if (timerIntervalRef.current) {
                clearInterval(timerIntervalRef.current);
                timerIntervalRef.current = null;
            }
        };
    }, [auction?.status, fetchAuction]);

    // Auto-update bid amount placeholder
    useEffect(() => {
        if (!auction || auction.status !== 'active') return;
        
        const minBid = Math.max(
            auction.current_price + auction.min_increment,
            auction.starting_price
        );
        
        // Only update if current input is empty or equals old minBid
        if (!bidAmount || parseInt(bidAmount) <= auction.current_price) {
            setBidAmount(minBid.toString());
        }
    }, [auction?.current_price, auction?.min_increment, auction?.starting_price, auction?.status]);

    const handlePlaceBid = async () => {
        if (!auction || !bidAmount) return;

        if (timeRemaining <= 0) {
            setBidError('Waktu lelang habis');
            return;
        }

        if (auction.status !== 'active') {
            setBidError('Lelang sudah berakhir');
            return;
        }

        const amount = parseInt(bidAmount);
        const minBid = Math.max(auction.current_price + auction.min_increment, auction.starting_price);

        if (isNaN(amount) || amount < minBid) {
            setBidError(`Minimum bid is ${formatRupiah(minBid)}`);
            return;
        }

        if (auction.user_balance !== null && amount > auction.user_balance) {
            setBidError('Insufficient balance');
            return;
        }

        setBidding(true);
        setBidError(null);
        setBidSuccess(null);

        try {
            const response = await auctionService.placeBid(auctionId, amount);
            if (response && response.success && response.data) {
                setBidSuccess('Bid placed successfully!');

                // Update state locally
                setAuction((prev) => {
                    if (!prev) return prev;
                    return {
                        ...prev,
                        user_balance: response.data!.new_balance,
                        current_price: response.data!.bid_amount,
                        is_winning: true,
                        bid_count: prev.bid_count + 1,
                    };
                });

                setTimeRemaining(15);

                // Clear success after 3s
                setTimeout(() => setBidSuccess(null), 3000);
            }
        } catch (err: any) {
            const errorMessage = 
                err.response?.data?.message || 
                err.message || 
                'Failed to place bid. Please try again.';
            
            setBidError(errorMessage);
        } finally {
            setBidding(false);
        }
    };

    const handleCancelAuction = async () => {
        try {
            const response = await fetch(`/api/seller/auctions/${auctionId}/cancel`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });
            const data = await response.json();
            
            if (data.success) {
                setToast({ type: 'success', message: 'Lelang berhasil dibatalkan!' });
                setTimeout(() => navigate('/seller/products'), 2000);
            } else {
                setToast({ type: 'danger', message: 'Error: ' + data.message });
            }
        } catch (err) {
            console.error(err);
            setToast({ type: 'danger', message: 'Gagal membatalkan lelang' });
        }
    };

    const handleStopAuction = async () => {
        try {
            const response = await fetch(`/api/seller/auctions/${auctionId}/stop`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });
            const data = await response.json();
            
            if (data.success) {
                setToast({ type: 'success', message: 'Lelang dihentikan! Order dibuat untuk pemenang.' });
                fetchAuction();
            } else {
                setToast({ type: 'danger', message: 'Error: ' + data.message });
            }
        } catch (err) {
            console.error(err);
            setToast({ type: 'danger', message: 'Gagal menghentikan lelang' });
        }
    };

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

    const formatDate = (dateString: string): string => {
        return new Date(dateString).toLocaleString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const getTimerColor = (): string => {
        if (auction?.status === 'scheduled') {
            if (timeRemaining <= 30) return 'bg-orange-500';
            if (timeRemaining <= 60) return 'bg-amber-500';
            return 'bg-blue-600';
        }
        
        if (timeRemaining <= 15) return 'bg-red-500';
        if (timeRemaining <= 60) return 'bg-orange-500';
        return 'bg-teal-600';
    };

    const getStatusBadge = (status: string) => {
        const styles: Record<string, string> = {
            active: 'bg-green-500 text-white',
            scheduled: 'bg-blue-500 text-white',
            ended: 'bg-gray-500 text-white',
            cancelled: 'bg-red-500 text-white',
        };
        const labels: Record<string, string> = {
            active: 'LIVE',
            scheduled: 'Akan Datang',
            ended: 'Selesai',
            cancelled: 'Dibatalkan',
        };
        return (
            <span className={`px-3 py-1 rounded-full text-sm font-bold ${styles[status] || 'bg-gray-500'}`}>
                {labels[status] || status}
            </span>
        );
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin mb-4 mx-auto"></div>
                    <p className="text-gray-600">Loading auction...</p>
                </div>
            </div>
        );
    }

    if (error || !auction) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <p className="text-red-500 text-lg mb-4">{error || 'Auction not found'}</p>
                    <button
                        onClick={() => navigate('/auctions')}
                        className="px-6 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
                    >
                        Back to Auctions
                    </button>
                </div>
            </div>
        );
    }

    const minBid = Math.max(auction.current_price + auction.min_increment, auction.starting_price);
    const canBid = auction.status === 'active' && auction.user_balance !== null && !auction.is_seller;

    return (
        <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
            {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
            
            <div className="max-w-6xl mx-auto">
                <button 
                    onClick={() => navigate(backUrl)}
                    className="inline-flex items-center text-teal-600 hover:text-teal-700 mb-6 cursor-pointer"
                >
                    <span className="mr-2">←</span> 
                    {userRole === 'SELLER' ? 'Kembali ke Produk' : 'Kembali ke Daftar Lelang'}
                </button>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Left Column */}
                    <div>
                        <div className="bg-white rounded-xl overflow-hidden shadow-md mb-6">
                            <div className="relative pt-[75%] bg-gray-100">
                                <img
                                    src={auction.main_image_path || '/public/img/placeholder.jpg'}
                                    alt={auction.product_name}
                                    className="absolute top-0 left-0 w-full h-full object-cover"
                                    onError={(e) => {
                                        (e.target as HTMLImageElement).src = '/public/img/placeholder.jpg';
                                    }}
                                />
                            </div>
                        </div>

                        <div className="bg-white rounded-xl shadow-md p-6">
                            <div className="flex items-center gap-3 mb-4">
                                {getStatusBadge(auction.status)}
                                <span className="text-gray-500">Qty: {auction.quantity}</span>
                            </div>

                            <h1 className="text-2xl font-bold text-gray-900 mb-2">{auction.product_name}</h1>

                            <Link
                                to={`/shop?id=${auction.store_id}`}
                                className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors mb-4"
                            >
                                <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center">
                                    <span className="text-teal-600 font-bold">
                                        {(auction?.store_name || 'U').charAt(0).toUpperCase()}
                                    </span>
                                </div>
                                <span className="font-medium text-gray-900">{auction.store_name}</span>
                            </Link>

                            <div className="prose prose-sm max-w-none">
                                <h3 className="text-lg font-semibold mb-2">Deskripsi</h3>
                                <div
                                    className="text-gray-600"
                                    dangerouslySetInnerHTML={{ __html: auction?.description || 'Tidak ada deskripsi' }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Right Column */}
                    <div className="space-y-6">
                        <div className="bg-white rounded-xl shadow-md p-6">
                            {(auction.status === 'active' || auction.status === 'scheduled') && (
                                <div
                                    className={`${getTimerColor()} text-white rounded-lg p-4 mb-6 text-center ${
                                        timeRemaining <= 15 ? 'animate-pulse' : ''
                                    }`}
                                >
                                    <p className="text-sm opacity-80 mb-1">
                                        {auction.status === 'scheduled' ? 'Dimulai Dalam' : 'Waktu Tersisa'}
                                    </p>
                                    <p className="text-4xl font-mono font-bold">{formatTime(timeRemaining)}</p>
                                </div>
                            )}

                            <div className="space-y-4 mb-6">
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-500">Starting Price</span>
                                    <span className="text-lg font-medium">{formatRupiah(auction.starting_price)}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-500">Current Bid</span>
                                    <span className="text-2xl font-bold text-teal-600">
                                        {formatRupiah(auction.current_price)}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-500">Min. Increment</span>
                                    <span className="text-lg font-medium">{formatRupiah(auction.min_increment)}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-500">Total Bidders</span>
                                    <span className="text-lg font-medium">{auction.total_bidders}</span>
                                </div>
                            </div>

                            {auction.is_winning && auction.status === 'active' && (
                                <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6 text-center">
                                    <p className="text-green-700 font-semibold">🏆 Anda sedang memimpin!</p>
                                </div>
                            )}

                            {auction.user_balance !== null && (
                                <div className="bg-gray-50 rounded-lg p-4 mb-6">
                                    <div className="flex justify-between items-center">
                                        <span className="text-gray-600">Saldo Anda</span>
                                        <span className="text-lg font-bold text-teal-600">
                                            {formatRupiah(auction.user_balance)}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {auction.status === 'ended' ? (
                                <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-6 text-center border-2 border-gray-200">
                                    <p className="text-gray-700 font-semibold text-lg mb-3">Lelang telah berakhir</p>
                                    {auction.winner_id && auction.winner_name ? (
                                        <div className="bg-white rounded-lg p-4 shadow-sm">
                                            <p className="text-sm text-gray-600 mb-1">Pemenang:</p>
                                            <p className="text-xl font-bold text-teal-600">{auction.winner_name}</p>
                                            <p className="text-sm text-gray-500 mt-2">
                                                Harga Akhir: <span className="font-semibold">{formatRupiah(auction.current_price)}</span>
                                            </p>
                                        </div>
                                    ) : (
                                        <p className="text-gray-500">Tidak ada pemenang</p>
                                    )}
                                </div>
                            ) : auction.status === 'scheduled' ? (
                                <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-6 text-center">
                                    <p className="text-blue-900 font-semibold mb-2">Lelang Belum Dimulai</p>
                                    <p className="text-sm text-blue-700">
                                        {timeRemaining <= 60 
                                            ? 'Segera dimulai! Bersiaplah untuk bid...' 
                                            : `Dimulai dalam ${formatTime(timeRemaining)}`
                                        }
                                    </p>
                                </div>
                            ) : canBid && (
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Masukkan Bid (Min: {formatRupiah(minBid)})
                                        </label>
                                        <input
                                            type="number"
                                            value={bidAmount}
                                            onChange={(e) => setBidAmount(e.target.value)}
                                            min={minBid}
                                            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-teal-500 focus:ring-2 focus:ring-teal-200 outline-none text-lg"
                                            placeholder={formatRupiah(minBid)}
                                        />
                                    </div>

                                    <div className="flex gap-2 flex-wrap">
                                        {[1, 2, 5, 10].map((multiplier) => {
                                            const quickBid = minBid + (auction.min_increment * (multiplier - 1));
                                            return (
                                                <button
                                                    key={multiplier}
                                                    onClick={() => setBidAmount(quickBid.toString())}
                                                    className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-full transition-colors"
                                                >
                                                    +{formatRupiah(auction.min_increment * (multiplier - 1))}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {bidError && (
                                        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-600 text-sm">
                                            {bidError}
                                        </div>
                                    )}
                                    {bidSuccess && (
                                        <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-green-600 text-sm">
                                            {bidSuccess}
                                        </div>
                                    )}

                                    <button
                                        onClick={handlePlaceBid}
                                        disabled={bidding || !bidAmount}
                                        className="w-full py-4 bg-teal-600 text-white rounded-lg font-bold text-lg hover:bg-teal-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                                    >
                                        {bidding ? (
                                            <span className="flex items-center justify-center gap-2">
                                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                Processing...
                                            </span>
                                        ) : (
                                            `Place Bid ${bidAmount ? formatRupiah(parseInt(bidAmount)) : ''}`
                                        )}
                                    </button>
                                </div>
                            )}

                            {/* Seller Controls - sama seperti sebelumnya */}
                            {auction.is_seller && auction.status === 'active' && (
                                <div className="bg-amber-50 border-2 border-amber-200 rounded-lg p-6 mt-4">
                                    <p className="text-amber-900 font-semibold mb-4 text-center">
                                        Anda adalah penjual
                                    </p>
                                    
                                    <div className="space-y-3">
                                        {auction.bid_count === 0 ? (
                                            <button
                                                onClick={async () => {
                                                    if (!confirm('Batalkan lelang ini?')) return;
                                                    
                                                    try {
                                                        const response = await axios.post(
                                                            `/api/seller/auctions/${auctionId}/cancel`,
                                                            {},
                                                            { headers: { 'Content-Type': 'application/json' }, withCredentials: true }
                                                        );
                                                        
                                                        if (response.data.success) {
                                                            alert('Lelang berhasil dibatalkan!');
                                                            navigate('/seller/products');
                                                        } else {
                                                            alert('Error: ' + response.data.message);
                                                        }
                                                    } catch (err: any) {
                                                        alert(err.response?.data?.message || 'Gagal membatalkan lelang');
                                                    }
                                                }}
                                                className="w-full py-3 bg-red-500 text-white rounded-lg font-semibold hover:bg-red-600"
                                            >
                                                Batalkan Lelang
                                            </button>
                                        ) : (
                                            <button
                                                onClick={async () => {
                                                    if (!confirm(`Hentikan lelang?\n\nPemenang: ${auction.bid_history[0]?.bidder_name}\nHarga: ${formatRupiah(auction.current_price)}`)) return;
                                                    
                                                    try {
                                                        const response = await axios.post(
                                                            `/api/seller/auctions/${auctionId}/stop`,
                                                            {},
                                                            { headers: { 'Content-Type': 'application/json' }, withCredentials: true }
                                                        );
                                                        
                                                        if (response.data.success) {
                                                            alert('Lelang dihentikan!');
                                                            fetchAuction();
                                                        } else {
                                                            alert('Error: ' + response.data.message);
                                                        }
                                                    } catch (err: any) {
                                                        alert(err.response?.data?.message || 'Gagal menghentikan lelang');
                                                    }
                                                }}
                                                className="w-full py-3 bg-orange-500 text-white rounded-lg font-semibold hover:bg-orange-600"
                                            >
                                                Hentikan Lelang Sekarang
                                            </button>
                                        )}
                                        
                                        <p className="text-xs text-gray-600 text-center">
                                            {auction.bid_count === 0 
                                                ? 'Lelang dapat dibatalkan'
                                                : `${auction.bid_count} bid telah masuk`
                                            }
                                        </p>
                                    </div>
                                </div>
                            )}

                            {auction.user_balance === null && auction.status === 'active' && (
                                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
                                    <p className="text-yellow-700 mb-2">Login untuk ikut lelang</p>
                                    <Link
                                        to="/login"
                                        className="inline-block px-6 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
                                    >
                                        Login
                                    </Link>
                                </div>
                            )}
                        </div>

                        <div className="bg-white rounded-xl shadow-md p-6">
                            <h3 className="text-lg font-bold mb-4">Riwayat Bid ({auction.bid_count})</h3>

                            {auction.bid_history.length === 0 ? (
                                <p className="text-gray-500 text-center py-4">Belum ada bid</p>
                            ) : (
                                <div className="space-y-3 max-h-80 overflow-y-auto">
                                    {auction.bid_history.map((bid, index) => (
                                        <div
                                            key={bid.bid_id}
                                            className={`flex items-center justify-between p-3 rounded-lg ${
                                                bid.is_you ? 'bg-teal-50 border border-teal-200' : 'bg-gray-50'
                                            } ${index === 0 ? 'ring-2 ring-teal-500' : ''}`}
                                        >
                                            <div>
                                                <p className="font-medium text-gray-900">
                                                    {bid.bidder_name}
                                                    {index === 0 && (
                                                        <span className="ml-2 text-xs bg-teal-500 text-white px-2 py-0.5 rounded-full">
                                                            Tertinggi
                                                        </span>
                                                    )}
                                                    {bid.is_you && (
                                                        <span className="ml-2 text-xs bg-blue-500 text-white px-2 py-0.5 rounded-full">
                                                            Anda
                                                        </span>
                                                    )}
                                                </p>
                                                <p className="text-sm text-gray-500">{formatDate(bid.bid_time)}</p>
                                            </div>
                                            <p className="font-bold text-teal-600">{formatRupiah(bid.bid_amount)}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AuctionDetailPage;