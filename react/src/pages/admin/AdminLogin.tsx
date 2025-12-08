import { useState, FormEvent } from 'react';
import axios, { AxiosError } from 'axios';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { Toast } from '../../components/admin/Toast';

interface ErrorResponse {
  error?: string;
}

function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{
    isVisible: boolean;
    type: 'success' | 'danger';
    message: string;
  }>({
    isVisible: false,
    type: 'success',
    message: '',
  });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    
    // Add delay to show spinner (2 seconds)
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    try {
      const response = await axios.post('http://localhost:8080/api/node/admin/login', { email, password });
      localStorage.setItem('token', response.data.token);
      window.location.href = '/admin';
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setToast({
        isVisible: true,
        type: 'danger',
        message: axiosError.response?.data?.error || 'Login failed',
      });
    } finally {
      setLoading(false);
    }
  };

  const togglePassword = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-white to-cyan-50 relative">
      <div className="min-h-screen flex flex-col justify-center items-center relative z-10">
        <a href="/explore" className="mb-6">
          <img src="/public/img/nimonspedia.png" alt="Nimonspedia Logo" className="w-44" />
        </a>
        <div className="bg-white rounded-xl shadow-lg p-10 max-w-md w-full flex flex-col items-stretch">
          <div className="flex justify-between items-center mb-2">
            <h1 className="text-2xl font-semibold text-left text-gray-800">Admin Login</h1>
          </div>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-4">
            <label htmlFor="email" className="text-base font-medium text-gray-800 mb-1">Email dan Password</label>
            <input
              type="text"
              id="email"
              name="email"
              className="px-3 py-3 border border-gray-300 rounded-lg text-base outline-none transition-colors focus:border-green-500"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />

            <div className="relative flex items-center">
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                className="w-full px-3 py-3 pr-10 border border-gray-300 rounded-lg text-base outline-none transition-colors focus:border-green-500"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 transform -translate-y-1/2 w-6 h-6 bg-no-repeat bg-contain"
                onClick={togglePassword}
                style={{
                  backgroundImage: showPassword
                    ? 'url(\'data:image/svg+xml;utf8,<svg fill="none" stroke="gray" stroke-width="2" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/></svg>\')'
                    : 'url(\'data:image/svg+xml;utf8,<svg fill="none" stroke="gray" stroke-width="2" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>\')'
                }}
                aria-label="Tampilkan Password"
              ></button>
            </div>

            <div className="text-right mb-2">
              <button type="button" className="text-green-600 text-sm font-medium underline" onClick={() => setShowHelp(true)}>Butuh bantuan?</button>
            </div>
            <button
              type="submit"
              className={`px-4 py-3.5 rounded-lg text-lg font-semibold transition-colors ${
                email && password && !loading
                  ? 'bg-green-600 text-white cursor-pointer hover:bg-green-700'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
              disabled={!email || !password || loading}
            >
              {loading ? 'Loading...' : 'Login'}
            </button>
          </form>
        </div>
        
        {/* Toggle Login Mode */}
        <div className="mt-4 text-center">
          <p className="text-gray-600 text-sm mb-2">Kembali ke login biasa?</p>
          <a 
            href="/login" 
            className="inline-block px-4 py-2 border border-green-600 text-green-600 rounded-lg text-sm font-medium hover:bg-green-600 hover:text-white transition-colors"
          >
            User Login
          </a>
        </div>
      </div>
      
      {/* Loading Spinner Overlay */}
      {loading && <LoadingSpinner />}
      
      {showHelp && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex justify-center items-center z-50">
          <div className="bg-white p-8 rounded-xl shadow-lg text-center min-w-60 relative">
            <span className="absolute top-2 right-4 text-xl text-gray-500 cursor-pointer" onClick={() => setShowHelp(false)}>&times;</span>
            <p>Silahkan hubungi <b>0812900800</b></p>
          </div>
        </div>
      )}

      {toast.isVisible && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(prev => ({ ...prev, isVisible: false }))}
        />
      )}
    </div>
  );
}

export default AdminLogin;