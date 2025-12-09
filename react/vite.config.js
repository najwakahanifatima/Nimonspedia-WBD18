import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, path.resolve(__dirname, '..'), '')

  return {
  plugins: [react()],
  define: {
    'import.meta.env.VITE_VAPID_PUBLIC_KEY': JSON.stringify(env.VITE_VAPID_PUBLIC_KEY),
  },
  server: {
    host: '0.0.0.0',
    port: 8080,
    historyApiFallback: true,
    proxy: {
      '/api/php': {
        target: 'http://nginx',
        changeOrigin: true,
      },
      '/api/node': {
        target: 'http://nginx',
        changeOrigin: true,
      },
      '/app/controller':{
        target: 'http://nginx',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://nginx',
        changeOrigin: true,
        ws: true,
      },
      '/uploads': {
        target: 'http://nginx',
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
  },
  publicDir: 'public'
}})