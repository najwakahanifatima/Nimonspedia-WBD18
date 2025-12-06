// WarningBanner.tsx
interface WarningBannerProps {
  disabledFeatures: {
    auction: boolean;
    chat: boolean;
    checkout: boolean;
  };
}

export const WarningBanner = ({ disabledFeatures }: WarningBannerProps) => {
  const hasDisabled = !disabledFeatures.auction || !disabledFeatures.chat || !disabledFeatures.checkout;
  
  if (!hasDisabled) return null;

  return (
    <div className="bg-red-50 border-l-4 border-red-500 p-3 sm:p-4 mb-6">
      <div className="flex">
        <div className="shrink-0">
          <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3">
          <h3 className="text-xs sm:text-sm font-medium text-red-800">Peringatan: Beberapa fitur global dinonaktifkan</h3>
          <div className="mt-2 text-xs sm:text-sm text-red-700">
            <ul className="list-disc list-inside space-y-1">
              {!disabledFeatures.auction && <li>Auction sedang dinonaktifkan</li>}
              {!disabledFeatures.chat && <li>Chat sedang dinonaktifkan</li>}
              {!disabledFeatures.checkout && <li>Checkout sedang dinonaktifkan</li>}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};