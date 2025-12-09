import { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

interface User {
  user_id: number;
  name: string;
  email: string;
  role: string;
  address: string;
}

interface AuthResponse {
  authenticated: boolean;
  user?: User;
}

interface FeatureAccessResponse {
  isEnabled: boolean;
  reason: string | null;
  isGlobal: boolean;
}

interface PrivateAuctionRouteProps {
  children: React.ReactElement;
  allowedRoles?: string[];
  featureName?: string;
}

const PrivateAuctionChatRoute = ({ children, allowedRoles, featureName = 'AUCTION' }: PrivateAuctionRouteProps) => {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // 1. Cek autentikasi
        const authResponse = await axios.get<AuthResponse>('http://localhost:8080/app/controller/checkAuth.php', {
          withCredentials: true,
        });

        if (!authResponse.data.authenticated || !authResponse.data.user) {
          setIsAuthenticated(false);
          window.location.href = '/login';
          return;
        }

        const currentUser = authResponse.data.user;
        setUser(currentUser);

        console.log('User logged in:', {
          name: currentUser.name,
          email: currentUser.email,
          role: currentUser.role,
          user_id: currentUser.user_id,
          address: currentUser.address
        });

        // 2. Cek role
        if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
          console.log(`Access denied: User role ${currentUser.role} not in allowed roles`, allowedRoles);
          window.location.href = '/';
          return;
        }

        // 3. Cek feature access (GUNAKAN NGINX PROXY)
        try {
          const featureResponse = await axios.get<FeatureAccessResponse>(
            `/api/node/admin/feature-access/user/${currentUser.user_id}/feature/${featureName}`,
            {
              withCredentials: true
            }
          );

          if (!featureResponse.data.isEnabled) {
            console.log('Feature disabled for user:', featureResponse.data);
            // Redirect langsung ke disabled page
            window.location.href = `/disabled?feature=${featureName}&userId=${currentUser.user_id}`;
            return;
          }
        } catch (featureError) {
          console.error('Error checking feature access:', featureError);
          // Jika error saat cek feature, tetap lanjutkan (fail-open)
          // Bisa juga fail-closed dengan uncomment baris di bawah:
          // window.location.href = '/';
          // return;
        }

        setIsAuthenticated(true);
      } catch (error) {
        console.error('Auth check failed:', error);
        setIsAuthenticated(false);
        window.location.href = '/login';
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, [allowedRoles, featureName]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin mb-4 mx-auto"></div>
          <p className="text-gray-600">Checking authentication...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return children;
};

export default PrivateAuctionChatRoute;