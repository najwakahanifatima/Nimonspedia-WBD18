import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react({
      jsxRuntime: 'automatic',
    })
  ],
  server: {
    host: '0.0.0.0',
    port: 5173, // ← Change to 5173 for local dev
    historyApiFallback: true,
    proxy: {
      // Change 'nginx' to 'localhost:8080' for local dev
      '/api/php': {
        target: 'http://localhost:8080', // ← Was: http://nginx
        changeOrigin: true,
      },
      '/api/node': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/api/buyer': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/api/seller': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/app/controller': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://localhost:8080', // ← WebSocket endpoint
        changeOrigin: true,
        ws: true, // Enable WebSocket proxy
      },
      '/uploads': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/public': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      }
    }
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    minify: 'terser',
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          socket: ['socket.io-client'],
        }
      }
    }
  }
})