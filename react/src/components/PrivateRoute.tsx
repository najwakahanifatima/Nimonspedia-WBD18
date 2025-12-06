import { Navigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import { ReactNode } from 'react';

interface DecodedToken {
  exp: number;
  role?: string;
}

interface PrivateRouteProps {
  children: ReactNode;
  requiredRole?: string | null;
}

const PrivateRoute = ({ children, requiredRole = null }: PrivateRouteProps) => {
  const token = localStorage.getItem('token');
  
  if (!token) {
    return <Navigate to="/adminlogin" replace />;
  }

  try {
    const decoded = jwtDecode<DecodedToken>(token);
    const currentTime = Date.now() / 1000;
    
    if (decoded.exp < currentTime) {
      localStorage.removeItem('token'); 
      return <Navigate to="/adminlogin" replace />;
    }
    
    if (requiredRole && decoded.role !== requiredRole) {
      return <Navigate to="/explore" replace />;
    }
    
    return <>{children}</>;
  } catch (error) {
    localStorage.removeItem('token');
    return <Navigate to="/adminlogin" replace />;
  }
};

export default PrivateRoute;