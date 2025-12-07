// FeatureToggle.tsx
interface FeatureToggleProps {
  name: string;
  label: string;
  isEnabled: boolean;
  showReason: boolean;
  reason: string;
  minChars: number;
  onToggle: () => void;
  onReasonChange: (value: string) => void;
  placeholder: string;
}

export const FeatureToggle = ({
  label,
  isEnabled,
  showReason,
  reason,
  minChars,
  onToggle,
  onReasonChange,
  placeholder,
}: FeatureToggleProps) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between p-3 sm:p-4 bg-gray-50 rounded-lg gap-3">
      <div className="flex-1 w-full">
        <div className="flex items-center gap-3 mb-2">
          <h3 className="text-base sm:text-lg font-medium text-gray-900">{label}</h3>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
            isEnabled 
              ? 'bg-green-100 text-green-800' 
              : 'bg-red-100 text-red-800'
          }`}>
            {isEnabled ? 'Aktif' : 'Nonaktif'}
          </span>
        </div>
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
      <button
        onClick={onToggle}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0 ${
          isEnabled ? 'bg-green-600' : 'bg-gray-300'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            isEnabled ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
};