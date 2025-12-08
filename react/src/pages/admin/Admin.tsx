// Admin.tsx -
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AdminHeader } from '../../components/admin/AdminHeader';
import { WarningBanner } from '../../components/admin/WarningBanner';
import { GlobalFeatureFlags } from '../../components/admin/GlobalFeatureFlags';
import { UserManagement } from '../../components/admin/UserManagement';
import { UserFlagsModal } from '../../components/admin/UserFlagsModal';
import { ConfirmationModal } from '../../components/admin/ConfirmationModal';
import { Toast } from '../../components/admin/Toast';
import { jwtDecode } from 'jwt-decode';

// Type Definitions
interface JwtPayload {
  email: string;
  role: string;
  exp: number;
  iat?: number;
}
interface User {
  id: number;
  name: string;
  email: string;
  role: 'BUYER' | 'SELLER';
  balance: number;
  created_at: string;
}

interface FeatureAccess {
  id: number;
  user_id: number | null;
  feature_name: 'AUCTION' | 'CHAT' | 'CHECKOUT';
  is_enabled: boolean;
  reason: string | null;
  updated_at: string;
}

interface GlobalFeatures {
  auction: boolean;
  chat: boolean;
  checkout: boolean;
}

interface UserFeatureFlags {
  auction: FeatureAccess | null;
  chat: FeatureAccess | null;
  checkout: FeatureAccess | null;
}

// API Base URL
const API_BASE_URL = 'http://localhost:8080/api/node';

// Axios instance with auth
const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function Admin() {
  const navigate = useNavigate();
  const [adminEmail, setAdminEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [globalLoading, setGlobalLoading] = useState(false);
  

  // Get admin email from token
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const decoded = jwtDecode<JwtPayload>(token);
        setAdminEmail(decoded.email || '');
      } catch (error) {
        console.error('Error decoding token:', error);
      }
    }
  }, []);

  // Global Features State
  const [globalFeatures, setGlobalFeatures] = useState<GlobalFeatures>({
    auction: true,
    chat: true,
    checkout: true,
  });
  
  // state terpisah untuk banner
  const [savedGlobalFeatures, setSavedGlobalFeatures] = useState<GlobalFeatures>({
    auction: true,
    chat: true,
    checkout: true,
  });
  
  const [globalReasons, setGlobalReasons] = useState({
    auction: '',
    chat: '',
    checkout: '',
  });
  const [showGlobalReasons, setShowGlobalReasons] = useState({
    auction: false,
    chat: false,
    checkout: false,
  });

  // User Management State
  const [users, setUsers] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'BUYER' | 'SELLER'>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const usersPerPage = 10;

  // User Feature Flags State
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [userFeatureFlags, setUserFeatureFlags] = useState<UserFeatureFlags>({
    auction: null,
    chat: null,
    checkout: null,
  });
  const [userFeatureStates, setUserFeatureStates] = useState({
    auction: true,
    chat: true,
    checkout: true,
  });
  const [userReasons, setUserReasons] = useState({
    auction: '',
    chat: '',
    checkout: '',
  });
  const [showUserReasons, setShowUserReasons] = useState({
    auction: false,
    chat: false,
    checkout: false,
  });
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [userModalLoading, setUserModalLoading] = useState(false);

  // Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // Toast State
  const [toast, setToast] = useState<{
    isVisible: boolean;
    type: 'success' | 'danger';
    message: string;
  }>({
    isVisible: false,
    type: 'success',
    message: '',
  });

  // Debounce hook
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');

  // Load initial data
  useEffect(() => {
    if (adminEmail) {
      loadGlobalFeatures();
      loadUsers();
    }
  }, [adminEmail]);

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Load users when search or filter changes
  useEffect(() => {
    if (adminEmail) {
      setCurrentPage(1);
      loadUsers();
    }
  }, [debouncedSearchTerm, roleFilter]);

  // Load users when page changes
  useEffect(() => {
    if (adminEmail) {
      loadUsers();
    }
  }, [currentPage]);

  // Load Global Features
  const loadGlobalFeatures = async () => {
    try {
      const response = await api.get('/admin/feature-access');
      const features = response.data as FeatureAccess[];
      
      const globalAuction = features.find(f => f.user_id === null && f.feature_name === 'AUCTION');
      const globalChat = features.find(f => f.user_id === null && f.feature_name === 'CHAT');
      const globalCheckout = features.find(f => f.user_id === null && f.feature_name === 'CHECKOUT');

      const featuresData = {
        auction: globalAuction?.is_enabled ?? true,
        chat: globalChat?.is_enabled ?? true,
        checkout: globalCheckout?.is_enabled ?? true,
      };

      setGlobalFeatures(featuresData);
      setSavedGlobalFeatures(featuresData);

      setLoading(false);
    } catch (error) {
      console.error('Error loading global features:', error);
      setLoading(false);
    }
  };

  // Load Users
  const loadUsers = async () => {
    try {
      setLoading(true);
      let response;
      
      if (debouncedSearchTerm.trim()) {
        response = await api.get(`/admin/users/search?term=${encodeURIComponent(debouncedSearchTerm)}`);
      } else {
        response = await api.get('/admin/users');
      }

      let filteredUsers = response.data as User[];
      
      // Apply role filter
      if (roleFilter !== 'ALL') {
        filteredUsers = filteredUsers.filter(u => u.role === roleFilter);
      }

      // Calculate pagination
      const total = Math.ceil(filteredUsers.length / usersPerPage);
      setTotalPages(total);
      
      const startIndex = (currentPage - 1) * usersPerPage;
      const endIndex = startIndex + usersPerPage;
      setUsers(filteredUsers.slice(startIndex, endIndex));

      setLoading(false);
    } catch (error) {
      console.error('Error loading users:', error);
      setLoading(false);
    }
  };

  // Handle Logout
  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/adminlogin', { replace: true });
  };

  // Handle Global Feature Toggle
  const handleGlobalToggle = (feature: keyof GlobalFeatures) => {
    const newValue = !globalFeatures[feature];
    
    if (!newValue) {
      setShowGlobalReasons(prev => ({ ...prev, [feature]: true }));
      setGlobalFeatures(prev => ({ ...prev, [feature]: newValue }));
    } else {
      setGlobalFeatures(prev => ({ ...prev, [feature]: newValue }));
      setShowGlobalReasons(prev => ({ ...prev, [feature]: false }));
      setGlobalReasons(prev => ({ ...prev, [feature]: '' }));
    }
  };

  // Handle Global Reason Change
  const handleGlobalReasonChange = (feature: string, value: string) => {
    setGlobalReasons(prev => ({ ...prev, [feature]: value }));
  };

  // Save Global Features
  const saveGlobalFeatures = () => {
    const errors: string[] = [];
    
    if (!globalFeatures.auction && globalReasons.auction.trim().length < 20) {
      errors.push('Alasan Auction harus minimal 20 karakter');
    }
    if (!globalFeatures.chat && globalReasons.chat.trim().length < 20) {
      errors.push('Alasan Chat harus minimal 20 karakter');
    }
    if (!globalFeatures.checkout && globalReasons.checkout.trim().length < 20) {
      errors.push('Alasan Checkout harus minimal 20 karakter');
    }

    if (errors.length > 0) {
      setToast({
        isVisible: true,
        type: 'danger',
        message: errors.join('\n'),
      });
      return;
    }

    setConfirmModal({
      isOpen: true,
      title: 'Konfirmasi Perubahan Global',
      message: 'Apakah Anda yakin ingin menyimpan pengaturan global feature flags?',
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        await executeGlobalFeaturesSave();
      },
    });
  };

  const executeGlobalFeaturesSave = async () => {
    try {
      setGlobalLoading(true);
      const response = await api.get('/admin/feature-access');
      const allFeatures = response.data as FeatureAccess[];

      const features: Array<keyof GlobalFeatures> = ['auction', 'chat', 'checkout'];
      
      for (const feature of features) {
        const featureName = feature.toUpperCase() as 'AUCTION' | 'CHAT' | 'CHECKOUT';
        const isEnabled = globalFeatures[feature];
        const reason = isEnabled ? null : globalReasons[feature];

        // Cek apakah sudah ada entry global untuk feature ini
        const existingGlobal = allFeatures.find(
          f => f.user_id === null && f.feature_name === featureName
        );

        if (existingGlobal) {
          // Update entry yang sudah ada
          await api.put(`/admin/feature-access/${existingGlobal.id}`, {
            is_enabled: isEnabled,
            reason,
          });
        } else {
          // Buat entry baru
          await api.post('/admin/feature-access', {
            userId: null,
            featureName,
            isEnabled,
            reason,
          });
        }
      }

      setToast({
        isVisible: true,
        type: 'success',
        message: 'Pengaturan global berhasil disimpan',
      });
      
      // Update savedGlobalFeatures setelah berhasil save
      setSavedGlobalFeatures({ ...globalFeatures });
      
      await loadGlobalFeatures();
      
      setGlobalLoading(false);
    } catch (error) {
      console.error('Error saving global features:', error);
      setToast({
        isVisible: true,
        type: 'danger',
        message: 'Gagal menyimpan pengaturan global',
      });
      setGlobalLoading(false);
    }
  };

  // Open User Feature Flags Modal
  const openUserFlagsModal = async (user: User) => {
    setSelectedUser(user);
    setIsUserModalOpen(true);
    setUserModalLoading(true);

    try {
      const response = await api.get('/admin/feature-access');
      const allFeatures = response.data as FeatureAccess[];
      
      const userAuction = allFeatures.find(f => f.user_id === user.id && f.feature_name === 'AUCTION');
      const userChat = allFeatures.find(f => f.user_id === user.id && f.feature_name === 'CHAT');
      const userCheckout = allFeatures.find(f => f.user_id === user.id && f.feature_name === 'CHECKOUT');

      setUserFeatureFlags({
        auction: userAuction || null,
        chat: userChat || null,
        checkout: userCheckout || null,
      });

      const userStates = {
        auction: userAuction?.is_enabled ?? true,
        chat: userChat?.is_enabled ?? true,
        checkout: userCheckout?.is_enabled ?? true,
      };

      setUserFeatureStates(userStates);

      setUserReasons({
        auction: userAuction?.reason || '',
        chat: userChat?.reason || '',
        checkout: userCheckout?.reason || '',
      });

      // Tampilkan textbox alasan untuk fitur yang disabled
      setShowUserReasons({
        auction: !userStates.auction,
        chat: !userStates.chat,
        checkout: !userStates.checkout,
      });

      setUserModalLoading(false);
    } catch (error) {
      console.error('Error loading user features:', error);
      setUserModalLoading(false);
    }
  };

  // Handle User Feature Toggle
  const handleUserFeatureToggle = (feature: 'auction' | 'chat' | 'checkout') => {
    const newValue = !userFeatureStates[feature];
    
    if (!newValue) {
      setShowUserReasons(prev => ({ ...prev, [feature]: true }));
      setUserFeatureStates(prev => ({ ...prev, [feature]: newValue }));
    } else {
      setUserFeatureStates(prev => ({ ...prev, [feature]: newValue }));
      setShowUserReasons(prev => ({ ...prev, [feature]: false }));
      setUserReasons(prev => ({ ...prev, [feature]: '' }));
    }
  };

  // Handle User Reason Change
  const handleUserReasonChange = (feature: string, value: string) => {
    setUserReasons(prev => ({ ...prev, [feature]: value }));
  };

  // Save User Feature Flags
  const saveUserFeatureFlags = async () => {
    if (!selectedUser) return;

    const errors: string[] = [];
    
    // Hanya validasi fitur yang di-disable DAN global feature-nya enabled
    if (!userFeatureStates.auction && userReasons.auction.trim().length < 10) {
      errors.push('Alasan Auction harus minimal 10 karakter');
    }
    if (!userFeatureStates.chat && userReasons.chat.trim().length < 10) {
      errors.push('Alasan Chat harus minimal 10 karakter');
    }
    if (!userFeatureStates.checkout && userReasons.checkout.trim().length < 10) {
      errors.push('Alasan Checkout harus minimal 10 karakter');
    }

    if (errors.length > 0) {
      setToast({
        isVisible: true,
        type: 'danger',
        message: errors.join('\n'),
      });
      return;
    }

    try {
      setUserModalLoading(true);

      const features: Array<'auction' | 'chat' | 'checkout'> = ['auction', 'chat', 'checkout'];
      
      for (const feature of features) {      
        const featureName = feature.toUpperCase() as 'AUCTION' | 'CHAT' | 'CHECKOUT';
        const isEnabled = userFeatureStates[feature];
        const reason = isEnabled ? null : userReasons[feature];
        const existingFlag = userFeatureFlags[feature];

        if (existingFlag) {
          await api.put(`/admin/feature-access/${existingFlag.id}`, {
            isEnabled,
            reason,
          });
        } else {
          await api.post('/admin/feature-access', {
            userId: selectedUser.id,
            featureName,
            isEnabled,
            reason,
          });
        }
      }

      setToast({
        isVisible: true,
        type: 'success',
        message: 'Feature flags berhasil disimpan',
      });
      setIsUserModalOpen(false);
      setUserModalLoading(false);
      await loadUsers();
    } catch (error) {
      console.error('Error saving user features:', error);
      setToast({
        isVisible: true,
        type: 'danger',
        message: 'Gagal menyimpan feature flags',
      });
      setUserModalLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminHeader adminEmail={adminEmail} onLogout={handleLogout} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        {/*savedGlobalFeatures untuk banner */}
        <WarningBanner disabledFeatures={savedGlobalFeatures} />

        <GlobalFeatureFlags
          loading={loading}
          globalLoading={globalLoading}
          features={globalFeatures}
          reasons={globalReasons}
          showReasons={showGlobalReasons}
          onToggle={handleGlobalToggle}
          onReasonChange={handleGlobalReasonChange}
          onSave={saveGlobalFeatures}
        />

        <UserManagement
          users={users}
          loading={loading}
          searchTerm={searchTerm}
          roleFilter={roleFilter}
          currentPage={currentPage}
          totalPages={totalPages}
          onSearchChange={setSearchTerm}
          onRoleFilterChange={setRoleFilter}
          onPageChange={setCurrentPage}
          onManageFlags={openUserFlagsModal}
        />
      </div>

      <UserFlagsModal
        isOpen={isUserModalOpen}
        loading={userModalLoading}
        selectedUser={selectedUser}
        featureFlags={userFeatureFlags}
        featureStates={userFeatureStates}
        reasons={userReasons}
        showReasons={showUserReasons}
        onClose={() => setIsUserModalOpen(false)}
        onToggle={handleUserFeatureToggle}
        onReasonChange={handleUserReasonChange}
        onSave={saveUserFeatureFlags}
      />

      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
      />

      {toast.isVisible && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(prev => ({ ...prev, isVisible: false }))}
        />
      )}
    </div>
  );
}

export default Admin;