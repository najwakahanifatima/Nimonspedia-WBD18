// AdminHeader.tsx
interface AdminHeaderProps {
  adminEmail: string;
  onLogout: () => void;
}

export const AdminHeader = ({ adminEmail, onLogout }: AdminHeaderProps) => {
  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center py-4 sm:py-6 gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">Nimonspedia</p>
          </div>
          <div className="flex items-center space-x-3 sm:space-x-4 w-full sm:w-auto">
            <div className="text-left sm:text-right flex-1 sm:flex-initial">
              <p className="text-xs sm:text-sm text-gray-500">Logged in as</p>
              <p className="text-xs sm:text-sm font-medium text-gray-900 truncate max-w-[200px]">{adminEmail}</p>
            </div>
            <button
              onClick={onLogout}
              className="px-3 sm:px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium transition-colors text-sm whitespace-nowrap"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};