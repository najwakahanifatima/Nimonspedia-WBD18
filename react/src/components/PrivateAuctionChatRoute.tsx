import { useEffect, useState } from 'react';
import axios from 'axios';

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

interface PrivateAuctionRouteProps {
  children: React.ReactElement;
  allowedRoles?: string[]; // Optional: restrict by role
}

const PrivateAuctionChatRoute = ({ children, allowedRoles }: PrivateAuctionRouteProps) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await axios.get<AuthResponse>('http://localhost:8080/app/controller/checkAuth.php', {
          withCredentials: true,
        });

        if (response.data.authenticated && response.data.user) {
          setUser(response.data.user);

          console.log('User logged in:', {
                name: response.data.user.name,
                email: response.data.user.email,
                role: response.data.user.role,
                user_id: response.data.user.user_id,
                address: response.data.user.address
            });
          
          // Check if user role is allowed
          if (allowedRoles && !allowedRoles.includes(response.data.user.role)) {
            console.log(`Access denied: User role ${response.data.user.role} not in allowed roles`, allowedRoles);
            window.location.href = '/';
            return;
          }
          
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
          window.location.href = '/login';
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        setIsAuthenticated(false);
        window.location.href = '/login';
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, [allowedRoles]);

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