// UserFeatureCheckbox.tsx
interface FeatureAccess {
  id: number;
  user_id: number | null;
  feature_name: 'AUCTION' | 'CHAT' | 'CHECKOUT';
  is_enabled: boolean;
  reason: string | null;
  updated_at: string;
}

interface UserFeatureCheckboxProps {
  label: string;
  isEnabled: boolean;
  existingFlag: FeatureAccess | null;
  showReason: boolean;
  reason: string;
  minChars: number;
  onToggle: () => void;
  onReasonChange: (value: string) => void;
  placeholder: string;
}

export const UserFeatureCheckbox = ({
  label,
  isEnabled,
  existingFlag,
  showReason,
  reason,
  minChars,
  onToggle,
  onReasonChange,
  placeholder,
}: UserFeatureCheckboxProps) => {
  return (
    <div className="p-3 sm:p-4 bg-gray-50 rounded-lg">
      <div className="flex items-center justify-between mb-2">
        <label className="flex items-center gap-2 sm:gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={isEnabled}
            onChange={onToggle}
            className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 rounded focus:ring-blue-500"
          />
          <span className="text-base sm:text-lg font-medium text-gray-900">{label}</span>
        </label>
        <span className={`px-2 sm:px-3 py-1 rounded-full text-xs font-semibold ${
          isEnabled 
            ? 'bg-green-100 text-green-800' 
            : 'bg-red-100 text-red-800'
        }`}>
          {isEnabled ? 'Aktif' : 'Nonaktif'}
        </span>
      </div>
      {existingFlag && !existingFlag.is_enabled && (
        <p className="text-xs sm:text-sm text-red-600 mt-2">
          Disabled: {existingFlag.reason}
        </p>
      )}
      {showReason && (
        <div className="mt-3">
          <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
            Alasan (minimal {minChars} karakter)
          </label>
          <textarea
            value={reason}
            onChange={(e) => onReasonChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-sm"
            rows={3}
            placeholder={placeholder}
          />
          <p className="text-xs text-gray-500 mt-1">
            {reason.length}/{minChars} karakter
          </p>
        </div>
      )}
    </div>
  );
};