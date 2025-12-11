import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Socket, io } from 'socket.io-client';
import axios from 'axios';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
});

export const useSocket = () => useContext(SocketContext);

interface SocketProviderProps {
  children: ReactNode;
}

export function SocketProvider({ children }: SocketProviderProps) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    let socketInstance: Socket | null = null;

    const initializeSocket = async () => {
      try {
        // Check authentication
        const authRes = await axios.get('/app/controller/checkAuth.php');
        if (!authRes.data.authenticated) {
          console.log('[Global Socket] User not authenticated, skipping socket connection');
          return;
        }

        const user = authRes.data.user;
        console.log('[Global Socket] User authenticated:', user.user_id);

        // Create socket connection
        socketInstance = io(window.location.origin, {
          path: '/socket.io/',
          withCredentials: true,
          auth: {
            userId: user.user_id,
            role: user.role,
            storeId: user.role === 'SELLER' ? user.store_id : undefined,
          },
        });

        socketInstance.on('connect', () => {
          console.log('[Global Socket] WebSocket connected');
          setIsConnected(true);
        });

        socketInstance.on('disconnect', () => {
          console.log('[Global Socket] WebSocket disconnected');
          setIsConnected(false);
        });

        socketInstance.on('error', (err: any) => {
          console.error('[Global Socket] WebSocket error:', err);
        });

        setSocket(socketInstance);
      } catch (error) {
        console.error('[Global Socket] Initialization error:', error);
      }
    };

    initializeSocket();

    // Cleanup
    return () => {
      if (socketInstance) {
        console.log('[Global Socket] Disconnecting socket');
        socketInstance.disconnect();
      }
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
}
