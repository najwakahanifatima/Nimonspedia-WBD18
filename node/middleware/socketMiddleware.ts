import { Socket } from 'socket.io';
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

export async function getUserFromSession(socket: Socket): Promise<User | null> {
  try {
    const cookies = socket.handshake.headers.cookie || '';
    
    if (!cookies) {
      console.log('No cookies found in socket handshake');
      return null;
    }

    // php service name and port 80 (internal container port)
    const response = await axios.get<AuthResponse>('http://php:80/app/controller/checkAuth.php', {
      headers: {
        'Cookie': cookies,
      },
      withCredentials: true,
      validateStatus: (status) => status < 500,
    });

    if (response.data.authenticated && response.data.user) {
      console.log(`User authenticated via session: ${response.data.user.name} (${response.data.user.user_id})`);
      return response.data.user;
    }

    console.log('User not authenticated');
    return null;
  } catch (error) {
    console.error('Error validating session:', error);
    return null;
  }
}

export async function socketAuthMiddleware(socket: Socket, next: (err?: Error) => void) {
  try {
    const user = await getUserFromSession(socket);
    
    if (user) {
      (socket as any).user = user;
      console.log(`Socket authenticated: ${user.name} (${user.user_id})`);
    } else {
      console.log(`Socket connected without authentication: ${socket.id}`);
    }
    
    next();
  } catch (error) {
    console.error('Socket authentication middleware error:', error);
    next();
  }
}