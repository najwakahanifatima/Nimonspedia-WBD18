// UserFlagsModal.tsx
import { UserFeatureCheckbox } from './UserFeatureCheckbox';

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

interface UserFeatureFlags {
  auction: FeatureAccess | null;
  chat: FeatureAccess | null;
  checkout: FeatureAccess | null;
}

interface UserFlagsModalProps {
  isOpen: boolean;
  loading: boolean;
  selectedUser: User | null;
  featureFlags: UserFeatureFlags;
  featureStates: {
    auction: boolean;
    chat: boolean;
    checkout: boolean;
  };
  reasons: {
    auction: string;
    chat: string;
    checkout: string;
  };
  showReasons: {
    auction: boolean;
    chat: boolean;
    checkout: boolean;
  };
  onClose: () => void;
  onToggle: (feature: 'auction' | 'chat' | 'checkout') => void;
  onReasonChange: (feature: string, value: string) => void;
  onSave: () => void;
}

export const UserFlagsModal = ({
  isOpen,
  loading,
  selectedUser,
  featureFlags,
  featureStates,
  reasons,
  showReasons,
  onClose,
  onToggle,
  onReasonChange,
  onSave,
}: UserFlagsModalProps) => {
  if (!isOpen || !selectedUser) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-4 sm:p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-start mb-4 sm:mb-6">
          <div className="flex-1 pr-4">
            <h3 className="text-lg sm:text-xl font-bold text-gray-900">Kelola Feature Flags</h3>
            <p className="text-xs sm:text-sm text-gray-600 mt-1">
              User: <span className="font-medium">{selectedUser.name}</span>
              <span className="hidden sm:inline"> ({selectedUser.email})</span>
            </p>
            <p className="text-xs text-gray-600 sm:hidden mt-1 truncate">{selectedUser.email}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 shrink-0"
          >
            <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <>
            <div className="space-y-4 sm:space-y-6">
              <UserFeatureCheckbox
                label="Auction"
                isEnabled={featureStates.auction}
                existingFlag={featureFlags.auction}
                showReason={showReasons.auction}
                reason={reasons.auction}
                minChars={10}
                onToggle={() => onToggle('auction')}
                onReasonChange={(value) => onReasonChange('auction', value)}
                placeholder="Jelaskan alasan menonaktifkan Auction untuk user ini..."
              />

              <UserFeatureCheckbox
                label="Chat"
                isEnabled={featureStates.chat}
                existingFlag={featureFlags.chat}
                showReason={showReasons.chat}
                reason={reasons.chat}
                minChars={10}
                onToggle={() => onToggle('chat')}
                onReasonChange={(value) => onReasonChange('chat', value)}
                placeholder="Jelaskan alasan menonaktifkan Chat untuk user ini..."
              />

              <UserFeatureCheckbox
                label="Checkout"
                isEnabled={featureStates.checkout}
                existingFlag={featureFlags.checkout}
                showReason={showReasons.checkout}
                reason={reasons.checkout}
                minChars={10}
                onToggle={() => onToggle('checkout')}
                onReasonChange={(value) => onReasonChange('checkout', value)}
                placeholder="Jelaskan alasan menonaktifkan Checkout untuk user ini..."
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 mt-6">
              <button
                onClick={onClose}
                className="w-full sm:w-auto px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 font-medium text-sm"
              >
                Batal
              </button>
              <button
                onClick={onSave}
                disabled={loading}
                className={`w-full sm:w-auto px-4 sm:px-6 py-2 rounded-lg font-medium text-sm ${
                  loading
                    ? 'bg-gray-400 cursor-not-allowed text-white'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {loading ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};