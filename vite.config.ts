import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'favicon.ico', 'robots.txt', 'fonts/*.woff2', 'icons/*.svg', 'icons/*.png'],
      manifest: {
        name: 'OCTANE — Smart Car Wallet',
        short_name: 'OCTANE',
        description: 'Offline-first automotive expense tracker and fuel economy manager for car infotainment and mobile.',
        theme_color: '#12151b',
        background_color: '#0d0f12',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        categories: ['utilities', 'productivity', 'auto'],
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: '/icons/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}']
      }
    })
  ],
})
