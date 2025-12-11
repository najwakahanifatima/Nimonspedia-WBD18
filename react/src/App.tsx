import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Chat from './pages/chat/Chat'
import Auction from './pages/auction/Auction'
import AuctionDetailPage from './pages/auction/AuctionDetail'
import Admin from './pages/admin/Admin'
import AdminLogin from './pages/admin/AdminLogin'
import PrivateRoute from './components/PrivateRoute'
import PrivateAuctionChatRoute from './components/PrivateAuctionChatRoute'
import { useChatBadgeUpdater } from './hooks/useChatBadgeUpdater'
import { useGlobalChatListener } from './hooks/useGlobalChatListener'
import { SocketProvider } from './contexts/SocketContext'
import Disabled from './pages/admin/Disabled'
import './App.css'

function App() {
  useChatBadgeUpdater();
  useGlobalChatListener();
  return (
    <BrowserRouter>
      <div className="App">
        <Routes>
          <Route path="/chat" element={
            <PrivateAuctionChatRoute allowedRoles={['BUYER', 'SELLER']}>
              <Chat />
            </PrivateAuctionChatRoute>
          } />

          {/* Auction list - BUYER only */}
          <Route
            path="/auctions"
            element={
              <PrivateAuctionChatRoute allowedRoles={['BUYER']}>
                <Auction />
              </PrivateAuctionChatRoute>
            }
          />

          {/* Auction detail - BUYER and SELLER */}
          <Route
            path="/auctions/:id"
            element={
              <PrivateAuctionChatRoute allowedRoles={['BUYER', 'SELLER']}>
                <AuctionDetailPage />
              </PrivateAuctionChatRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <PrivateRoute requiredRole="ADMIN">
                <Admin />
              </PrivateRoute>
            }
          />

          <Route path="/adminlogin" element={<AdminLogin />} />
          <Route path='/disabled' element={<Disabled />} />
          <Route path="*" element={<div>404 Not Found</div>} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}

function AppWithProviders() {
  return (
    <SocketProvider>
      <App />
    </SocketProvider>
  )
}

export default AppWithProviders