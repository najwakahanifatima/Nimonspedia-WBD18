// UserManagement.tsx
import { UserTable } from './UserTable';
import { Pagination } from './Pagination';

interface User {
  id: number;
  name: string;
  email: string;
  role: 'BUYER' | 'SELLER';
  balance: number;
  created_at: string;
}

interface UserManagementProps {
  users: User[];
  loading: boolean;
  searchTerm: string;
  roleFilter: 'ALL' | 'BUYER' | 'SELLER';
  currentPage: number;
  totalPages: number;
  onSearchChange: (value: string) => void;
  onRoleFilterChange: (value: 'ALL' | 'BUYER' | 'SELLER') => void;
  onPageChange: (page: number) => void;
  onManageFlags: (user: User) => void;
}

export const UserManagement = ({
  users,
  loading,
  searchTerm,
  roleFilter,
  currentPage,
  totalPages,
  onSearchChange,
  onRoleFilterChange,
  onPageChange,
  onManageFlags,
}: UserManagementProps) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6">
      <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4 sm:mb-6">User Management</h2>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-4 sm:mb-6">
        <div className="flex-1">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari berdasarkan nama atau email..."
            className="w-full px-3 sm:px-4 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-sm"
          />
          <p className="text-xs text-gray-500 mt-1">Pencarian otomatis dengan debounce 300ms</p>
        </div>
        <div className="w-full sm:w-auto">
          <select
            value={roleFilter}
            onChange={(e) => onRoleFilterChange(e.target.value as 'ALL' | 'BUYER' | 'SELLER')}
            className="w-full sm:w-auto px-3 sm:px-4 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-sm"
          >
            <option value="ALL">Semua Role</option>
            <option value="BUYER">Buyer</option>
            <option value="SELLER">Seller</option>
          </select>
        </div>
      </div>

      <UserTable users={users} loading={loading} onManageFlags={onManageFlags} />
      <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={onPageChange} />
    </div>
  );
};