// GlobalFeatureFlags.tsx
import { FeatureToggle } from './FeatureToggle';

interface GlobalFeatures {
  auction: boolean;
  chat: boolean;
  checkout: boolean;
}

interface GlobalFeatureFlagsProps {
  loading: boolean;
  globalLoading: boolean;
  features: GlobalFeatures;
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
  onToggle: (feature: keyof GlobalFeatures) => void;
  onReasonChange: (feature: string, value: string) => void;
  onSave: () => void;
}

export const GlobalFeatureFlags = ({
  loading,
  globalLoading,
  features,
  reasons,
  showReasons,
  onToggle,
  onReasonChange,
  onSave,
}: GlobalFeatureFlagsProps) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6 mb-6 sm:mb-8">
      <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-2 sm:mb-4">
        Global Feature Flags (Maintenance Mode)
      </h2>
      <p className="text-xs sm:text-sm text-gray-600 mb-4 sm:mb-6">
        Pengaturan fitur untuk seluruh pengguna
      </p>

      {loading ? (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <>
          <div className="space-y-4 sm:space-y-6">
            <FeatureToggle
              name="auction"
              label="Auction"
              isEnabled={features.auction}
              showReason={showReasons.auction}
              reason={reasons.auction}
              minChars={20}
              onToggle={() => onToggle('auction')}
              onReasonChange={(value) => onReasonChange('auction', value)}
              placeholder="Jelaskan alasan menonaktifkan fitur Auction..."
            />

            <FeatureToggle
              name="chat"
              label="Chat"
              isEnabled={features.chat}
              showReason={showReasons.chat}
              reason={reasons.chat}
              minChars={20}
              onToggle={() => onToggle('chat')}
              onReasonChange={(value) => onReasonChange('chat', value)}
              placeholder="Jelaskan alasan menonaktifkan fitur Chat..."
            />

            <FeatureToggle
              name="checkout"
              label="Checkout"
              isEnabled={features.checkout}
              showReason={showReasons.checkout}
              reason={reasons.checkout}
              minChars={20}
              onToggle={() => onToggle('checkout')}
              onReasonChange={(value) => onReasonChange('checkout', value)}
              placeholder="Jelaskan alasan menonaktifkan fitur Checkout..."
            />
          </div>

          <div className="mt-6 flex justify-end">
            <button
              onClick={onSave}
              disabled={globalLoading}
              className={`w-full sm:w-auto px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-medium transition-colors text-sm sm:text-base ${
                globalLoading
                  ? 'bg-gray-400 cursor-not-allowed text-white'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              {globalLoading ? 'Menyimpan...' : 'Simpan Pengaturan Global'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};