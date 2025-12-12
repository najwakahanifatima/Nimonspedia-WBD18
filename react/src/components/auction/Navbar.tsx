import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Toast } from '../admin/Toast';

// User interface
interface User {
  user_id: number;
  name: string;
  email: string;
  role: 'BUYER' | 'SELLER' | 'ADMIN';
  address: string;
}

// Navbar props
interface NavbarProps {
  isAuthenticated: boolean;
  user: User | null;
}

const Navbar: React.FC<NavbarProps> = ({ isAuthenticated, user }) => {
  // State management
  const [balance, setBalance] = useState<number>(0);
  const [cartCount, setCartCount] = useState<number>(0);
  const [chatUnread, setChatUnread] = useState<number>(0);
  const [showTopupDropdown, setShowTopupDropdown] = useState<boolean>(false);
  const [showMobileMenu, setShowMobileMenu] = useState<boolean>(false);
  const [showMobileTopup, setShowMobileTopup] = useState<boolean>(false);
  const [topupAmount, setTopupAmount] = useState<string>('');
  const [isLoadingPayment, setIsLoadingPayment] = useState<boolean>(false);
  const [toast, setToast] = useState<{ type: 'success' | 'danger'; message: string } | null>(null);
  const [isCheckoutEnabled, setIsCheckoutEnabled] = useState<boolean>(true);

  // Fetch data on mount and user change
  useEffect(() => {
    if (isAuthenticated && user) {
      fetchBalance();
      fetchCheckoutStatus();
      const balanceInterval = setInterval(fetchBalance, 30000); // Refresh balance every 30s

      if (user.role === 'BUYER') {
        fetchCartCount();
        fetchChatUnread();
        const cartInterval = setInterval(fetchCartCount, 10000); // Refresh cart every 10s
        const chatInterval = setInterval(fetchChatUnread, 10000); // Refresh chat every 10s
        return () => {
          clearInterval(balanceInterval);
          clearInterval(cartInterval);
          clearInterval(chatInterval);
        };
      }

      return () => clearInterval(balanceInterval);
    }
  }, [isAuthenticated, user]);

  // Fetch user balance
  const fetchBalance = async () => {
    try {
      const response = await axios.get(
        'http://localhost:8080/app/controller/Layout/navbar.php',
        { withCredentials: true }
      );
      if (response.data.success) {
        setBalance(response.data.balance || 0);
      }
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  };

  // Fetch cart count for BUYER
  const fetchCartCount = async () => {
    try {
      const response = await axios.get(
        'http://localhost:8080/app/controller/buyer/cart.php?action=count',
        { withCredentials: true }
      );
      if (response.data.success) {
        setCartCount(response.data.count || 0);
      }
    } catch (error) {
      console.error('Error fetching cart count:', error);
    }
  };

  // Fetch unread chat count for BUYER
  const fetchChatUnread = async () => {
    if (!user) return;
    try {
      const response = await axios.get(
        `/api/chat/unread_count?userId=${user.user_id}&role=${user.role}`,
        { withCredentials: true }
      );
      if (response.data.success) {
        setChatUnread(response.data.unread || 0);
      }
    } catch (error) {
      console.error('Error fetching chat unread:', error);
    }
  };

  // Fetch checkout feature status
  const fetchCheckoutStatus = async () => {
    if (!user) return;
    try {
      const response = await axios.get(
        `/api/node/admin/feature-access/user/${user.user_id}/feature/CHECKOUT`,
        { withCredentials: true }
      );
      if (response.data && response.data.isEnabled !== undefined) {
        setIsCheckoutEnabled(response.data.isEnabled);
        console.log('Checkout status:', response.data.isEnabled);
      }
    } catch (error) {
      console.error('Error fetching checkout status:', error);
      setIsCheckoutEnabled(true); // Default to enabled on error
    }
  };

  // Handle top-up payment
  const handleTopup = async (amount: string) => {
    // Validate input
    if (!amount || amount.trim() === '') {
      setToast({ type: 'danger', message: 'Masukkan nominal top-up!' });
      return;
    }

    const amountNum = parseInt(amount, 10);

    console.log('=== TOPUP DEBUG ===');
    console.log('Input amount (string):', amount);
    console.log('Parsed amount (number):', amountNum);
    console.log('Is NaN?:', isNaN(amountNum));
    console.log('===================');

    if (isNaN(amountNum)) {
      setToast({ type: 'danger', message: 'Nominal harus berupa angka!' });
      return;
    }

    if (amountNum < 10000) {
      setToast({ type: 'danger', message: 'Minimal top-up Rp 10.000!' });
      return;
    }

    if (amountNum > 100000000) {
      setToast({ type: 'danger', message: 'Maksimal top-up Rp 100.000.000!' });
      return;
    }

    setIsLoadingPayment(true);

    try {
      console.log('Sending to backend:', { amount: amountNum });
      
      const response = await axios.post(
        'http://localhost:8080/app/controller/Layout/navbar.php',
        { amount: amountNum },
        { withCredentials: true }
      );

      console.log('Backend response:', response.data);

      if (response.data.success && response.data.snapToken) {
        // Initialize Midtrans Snap payment
        if ((window as any).snap) {
          (window as any).snap.pay(response.data.snapToken, {
            onSuccess: (result: any) => {
              console.log('Payment success:', result);
              setToast({ type: 'success', message: 'Top-up berhasil!' });
              setTopupAmount('');
              setShowTopupDropdown(false);
              setShowMobileTopup(false);
              fetchBalance();
            },
            onPending: (result: any) => {
              console.log('Payment pending:', result);
              setToast({ type: 'danger', message: 'Menunggu pembayaran...' });
            },
            onError: (result: any) => {
              console.error('Payment error:', result);
              setToast({ type: 'danger', message: 'Pembayaran gagal!' });
            },
            onClose: () => {
              console.log('Payment popup closed');
            },
          });
        } else {
          console.error('Snap not loaded');
          setToast({ type: 'danger', message: 'Payment gateway tidak tersedia' });
        }
      } else {
        setToast({ type: 'danger', message: response.data.message || 'Top-up gagal' });
      }
    } catch (error) {
      console.error('Error during top-up:', error);
      if (axios.isAxiosError(error) && error.response) {
        console.error('Error response:', error.response.data);
      }
      setToast({ type: 'danger', message: 'Terjadi kesalahan saat top-up' });
    } finally {
      setIsLoadingPayment(false);
    }
  };

  // Format currency to Rupiah
  const formatRupiah = (num: number): string => {
    return new Intl.NumberFormat('id-ID').format(num);
  };

  // Get logo URL based on authentication and role
  const getLogoUrl = (): string => {
    if (!isAuthenticated) return '/explore';
    return user?.role === 'SELLER' ? '/seller/dashboard' : '/explore';
  };

  // Handle user logout
  const handleLogout = async () => {
    try {
      await axios.get('http://localhost:8080/app/controller/Logout.php', {
        withCredentials: true,
      });
      window.location.href = '/';
    } catch (error) {
      console.error('Logout error:', error);
      window.location.href = '/';
    }
  };

  return (
    <>
      {/* Toast notification */}
      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      {/* Desktop Navbar */}
      <nav className="hidden md:flex sticky top-0 z-50 w-full items-center justify-between bg-white h-14 border-b-2 border-gray-200 px-6 mb-8">
        <div className="flex items-center">
          <a href={getLogoUrl()} className="flex items-center">
            <img src="/public/img/nimonspedia.png" alt="Nimonspedia" className="h-8" />
          </a>
        </div>

        <div className="flex items-center gap-0" id="navbar-center">
          {!isAuthenticated ? (
            <>
              <a href="/login" className="px-4 py-2 text-gray-900 font-medium hover:text-teal-600 transition-colors">
                Login
              </a>
              <a href="/register" className="px-4 py-2 text-gray-900 font-medium hover:text-teal-600 transition-colors">
                Daftar
              </a>
            </>
          ) : user?.role === 'BUYER' ? (
            <>
              {/* Cart link with badge - redirects to disabled page if checkout is not enabled */}
              <a href={isCheckoutEnabled ? "/cart" : `/disabled?feature=CHECKOUT&userId=${user.user_id}`} className="relative p-4 hover:text-teal-600 transition-colors">
                <img src="/public/img/cart.svg" alt="Cart" className="w-6 h-6" />
                {cartCount > 0 && (
                  <span className="absolute top-0 right-0 bg-green-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow">
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
              </a>

              {/* Auctions link */}
              <a href="/auctions" className="px-4 py-2 text-gray-900 font-medium hover:text-teal-600 transition-colors">
                <img src="/public/img/auctions-logo.svg" alt="Cart" className="w-6 h-6" />
              </a>

              {/* Chat link with badge */}
              <a href="/chat" className="relative p-4 hover:text-teal-600 transition-colors">
                <img src="/public/img/chat.png" alt="Chat" className="w-6 h-6" />
                {chatUnread > 0 && (
                  <span className="absolute -top-1 -right-1 bg-green-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow">
                    {chatUnread > 99 ? '99+' : chatUnread}
                  </span>
                )}
              </a>

              {/* Balance with topup dropdown */}
              <div className="relative group px-4">
                <button
                  onClick={() => setShowTopupDropdown(!showTopupDropdown)}
                  className="py-2 text-gray-900 font-medium hover:text-teal-600 transition-colors"
                >
                  Balance: Rp {formatRupiah(balance)}
                </button>

                {showTopupDropdown && (
                  <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg p-5 w-48 z-20">
                    <input
                      type="number"
                      min="1"
                      placeholder="Nominal Topup"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg mb-3 focus:outline-none focus:ring-2 focus:ring-teal-500"
                      value={topupAmount}
                      onChange={(e) => setTopupAmount(e.target.value)}
                    />
                    <button
                      type="button"
                      className="w-full py-2 bg-green-500 text-white font-semibold rounded-lg hover:bg-green-600 transition-colors disabled:bg-gray-400"
                      onClick={() => handleTopup(topupAmount)}
                      disabled={isLoadingPayment}
                    >
                      {isLoadingPayment ? 'Loading...' : 'Confirm'}
                    </button>
                  </div>
                )}
              </div>

              {/* Divider */}
              <div className="w-px h-7 bg-gray-300 mx-3"></div>

              {/* User dropdown */}
              <div className="relative group px-4">
                <button className="flex items-center gap-2 py-2 text-gray-900 font-medium hover:text-teal-600 transition-colors">
                  <img src="/public/img/profile.svg" alt="Profile" className="w-6 h-6" />
                  {user.name}
                </button>
                <div className="absolute right-0 top-full mt-1 w-40 bg-white border border-gray-200 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-20">
                  <a href="/profile" className="block px-4 py-3 text-gray-900 hover:bg-gray-100 first:rounded-t-lg transition-colors">
                    Profile
                  </a>
                  <a href="/order-history" className="block px-4 py-3 text-gray-900 hover:bg-gray-100 transition-colors">
                    Order History
                  </a>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-3 text-gray-900 hover:bg-gray-100 last:rounded-b-lg transition-colors border-t border-gray-200"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </>
          ) : user?.role === 'SELLER' ? (
            <>
              {/* Dashboard link */}
              <a href="/seller/dashboard" className="px-4 py-2 text-gray-900 font-medium hover:text-teal-600 transition-colors">
                Dashboard
              </a>

              {/* Chat link with badge */}
              <a href="/chat" className="relative p-4 hover:text-teal-600 transition-colors">
                <img src="/public/img/chat.png" alt="Chat" className="w-6 h-6" />
                {chatUnread > 0 && (
                  <span className="absolute -top-1 -right-1 bg-green-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow">
                    {chatUnread > 99 ? '99+' : chatUnread}
                  </span>
                )}
              </a>

              {/* Balance display */}
              <div className="px-4">
                <span className="py-2 text-gray-900 font-medium block">
                  Balance: Rp {formatRupiah(balance)}
                </span>
              </div>

              {/* Divider */}
              <div className="w-px h-7 bg-gray-300 mx-3"></div>

              {/* User dropdown */}
              <div className="relative group px-4">
                <button className="flex items-center gap-2 py-2 text-gray-900 font-medium hover:text-teal-600 transition-colors">
                  <img src="/public/img/profile.svg" alt="Profile" className="w-6 h-6" />
                  {user.name}
                </button>
                <div className="absolute right-0 top-full mt-1 w-40 bg-white border border-gray-200 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-20">
                  <a href="/profile" className="block px-4 py-3 text-gray-900 hover:bg-gray-100 first:rounded-t-lg transition-colors">
                    Profile
                  </a>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-3 text-gray-900 hover:bg-gray-100 last:rounded-b-lg transition-colors border-t border-gray-200"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </nav>

      {/* Mobile Navbar */}
      <div className="md:hidden sticky top-0 z-50 flex items-center justify-between w-full px-4 h-14 bg-white border-b-2 border-gray-200 mb-4">
        <a href={getLogoUrl()} className="flex items-center">
          <img src="/public/img/nimonspedia.png" alt="Nimonspedia" className="h-8" />
        </a>
        <button
          onClick={() => setShowMobileMenu(!showMobileMenu)}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <img src="/public/img/hamburger.svg" alt="Menu" className="w-8 h-8" />
        </button>
      </div>

      {/* Mobile Menu */}
      {showMobileMenu && (
        <div className="md:hidden fixed top-14 left-0 right-0 bg-white border-b-2 border-gray-200 shadow-lg z-40">
          <div className="flex flex-col max-h-[80vh] overflow-y-auto">
            {!isAuthenticated ? (
              <>
                <a href="/login" className="px-6 py-3 border-b border-gray-100 text-gray-900 font-medium hover:bg-gray-50 transition-colors">
                  Login
                </a>
                <a href="/register" className="px-6 py-3 text-gray-900 font-medium hover:bg-gray-50 transition-colors">
                  Daftar
                </a>
              </>
            ) : user?.role === 'BUYER' ? (
              <>
                {/* Cart link with badge - redirects to disabled page if checkout is not enabled */}
                <a href={isCheckoutEnabled ? "/cart" : `/disabled?feature=CHECKOUT&userId=${user.user_id}`} className="px-6 py-3 border-b border-gray-100 text-gray-900 font-medium hover:bg-gray-50 transition-colors flex items-center justify-between">
                  Cart
                  {cartCount > 0 && (
                    <span className="bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                      {cartCount > 99 ? '99+' : cartCount}
                    </span>
                  )}
                </a>

                {/* Auctions link */}
                <a href="/auctions" className="px-6 py-3 border-b border-gray-100 text-gray-900 font-medium hover:bg-gray-50 transition-colors">
                  Auctions
                </a>

                {/* Chat link with badge */}
                <a href="/chat" className="px-6 py-3 border-b border-gray-100 text-gray-900 font-medium hover:bg-gray-50 transition-colors flex items-center justify-between">
                  Chat
                  {chatUnread > 0 && (
                    <span className="bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                      {chatUnread > 99 ? '99+' : chatUnread}
                    </span>
                  )}
                </a>

                {/* Balance button with mobile topup */}
                <button
                  onClick={() => setShowMobileTopup(!showMobileTopup)}
                  className="px-6 py-3 border-b border-gray-100 text-gray-900 font-semibold bg-gray-50 hover:bg-gray-100 transition-colors text-left"
                >
                  Balance: Rp {formatRupiah(balance)}
                </button>

                {showMobileTopup && (
                  <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
                    <input
                      type="number"
                      min="1"
                      placeholder="Nominal Topup"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg mb-3 focus:outline-none focus:ring-2 focus:ring-teal-500"
                      value={topupAmount}
                      onChange={(e) => setTopupAmount(e.target.value)}
                    />
                    <button
                      type="button"
                      className="w-full py-2 bg-green-500 text-white font-semibold rounded-lg hover:bg-green-600 transition-colors disabled:bg-gray-400"
                      onClick={() => handleTopup(topupAmount)}
                      disabled={isLoadingPayment}
                    >
                      {isLoadingPayment ? 'Loading...' : 'Confirm'}
                    </button>
                  </div>
                )}

                {/* Profile link */}
                <a href="/profile" className="px-6 py-3 border-b border-gray-100 text-gray-900 font-medium hover:bg-gray-50 transition-colors">
                  Profile
                </a>

                {/* Order history link */}
                <a href="/order-history" className="px-6 py-3 border-b border-gray-100 text-gray-900 font-medium hover:bg-gray-50 transition-colors">
                  Order History
                </a>

                {/* Logout button */}
                <button
                  onClick={handleLogout}
                  className="px-6 py-3 text-gray-900 font-medium hover:bg-gray-50 transition-colors w-full text-left"
                >
                  Logout
                </button>
              </>
            ) : user?.role === 'SELLER' ? (
              <>
                {/* Dashboard link */}
                <a href="/seller/dashboard" className="px-6 py-3 border-b border-gray-100 text-gray-900 font-medium hover:bg-gray-50 transition-colors">
                  Dashboard
                </a>

                {/* Chat link with badge */}
                <a href="/chat" className="px-6 py-3 border-b border-gray-100 text-gray-900 font-medium hover:bg-gray-50 transition-colors flex items-center justify-between">
                  Chat
                  {chatUnread > 0 && (
                    <span className="bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                      {chatUnread > 99 ? '99+' : chatUnread}
                    </span>
                  )}
                </a>

                {/* Balance display */}
                <div className="px-6 py-3 border-b border-gray-100 text-gray-900 font-semibold bg-gray-50">
                  Balance: Rp {formatRupiah(balance)}
                </div>

                {/* Profile link */}
                <a href="/profile" className="px-6 py-3 border-b border-gray-100 text-gray-900 font-medium hover:bg-gray-50 transition-colors">
                  Profile
                </a>

                {/* Logout button */}
                <button
                  onClick={handleLogout}
                  className="px-6 py-3 text-gray-900 font-medium hover:bg-gray-50 transition-colors w-full text-left"
                >
                  Logout
                </button>
              </>
            ) : null}
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;