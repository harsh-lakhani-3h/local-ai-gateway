import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // listen on 0.0.0.0 so other devices on Wi‑Fi can open the Vite dev URL
    proxy: {
      // Same-origin /api/* in dev → backend. Works for http://localhost:5173 and http://<LAN-IP>:5173
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('error', (err, _req, _res) => {
            console.error('[Vite proxy] ✖ could not reach backend at http://127.0.0.1:5000 — is the server running?', err.message);
          });
          proxy.on('proxyReq', (proxyReq, req) => {
            console.log('[Vite proxy] →', req.method, req.url, '→', proxyReq.path);
          });
        },
      },
    },
  },
})
