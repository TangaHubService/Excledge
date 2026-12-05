import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// The app is served from the domain root (deploy.sh copies dist/ into /var/www/erp-fn). If it is
// ever moved under a sub-path, set Vite's `base` and the manifest start_url/scope together.
const base = '/'

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      // The UI asks before reloading, so a checkout or invoice edit is never interrupted.
      registerType: 'prompt',
      // Registration happens in PwaUpdatePrompt via virtual:pwa-register/react.
      injectRegister: null,
      manifest: {
        id: '/',
        name: 'Excledge ERP',
        short_name: 'Excledge',
        description:
          'Excledge ERP and POS — sales, inventory, customers and RRA/VSDC fiscalization.',
        // Launch the installed app at the POS (auth still routes to /login when signed out).
        start_url: '/dashboard/pos',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#ffffff',
        theme_color: '#2563eb',
        lang: 'en',
        categories: ['business', 'finance', 'productivity'],
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/maskable-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Point of Sale',
            short_name: 'POS',
            description: 'Open the Point of Sale',
            url: '/dashboard/pos',
            icons: [
              { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            ],
          },
          {
            name: 'Dashboard',
            short_name: 'Dashboard',
            description: 'Open the ERP dashboard',
            url: '/dashboard',
            icons: [
              { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            ],
          },
        ],
      },
      workbox: {
        // App shell + hashed static assets only. No runtime caching: authenticated API responses,
        // customer data, invoices and payment data must never enter the service worker cache.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,jpeg}'],
        // The main bundle is ~5 MB; the Workbox default of 2 MB would leave the app shell out.
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        // Take control on the first visit so the very first offline launch already works.
        // New versions still wait (registerType: 'prompt') until the operator clicks Update.
        clientsClaim: true,
        navigateFallback: '/index.html',
        // Never turn an API/upload navigation into the cached app shell.
        navigateFallbackDenylist: [/^\/api\//, /^\/uploads\//, /^\/socket\.io\//],
        cleanupOutdatedCaches: true,
      },
      devOptions: {
        // Service workers are only tested against the production preview.
        enabled: false,
      },
    }),
  ],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:4500',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:4500',
        changeOrigin: true,
      },
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
    include: ['recharts', 'lodash'],
  },
})
