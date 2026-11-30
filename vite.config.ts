import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(() => {
  const base = process.env.BASE_PATH || '/'

  return {
  base,
  resolve: {
    alias: [
      {
        find: /^onnxruntime-web$/,
        replacement: 'onnxruntime-web/wasm',
      },
    ],
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        id: base,
        name: 'Medicine Assistant',
        short_name: 'MedAssist',
        description: 'AI-Powered Multilingual Medicine Assistant',
        theme_color: '#1e40af',
        background_color: '#ffffff',
        display: 'standalone',
        scope: base,
        start_url: base,
        icons: [
          {
            src: `${base}icons/icon-192.png`,
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: `${base}icons/icon-512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,gz}'],
        globIgnores: ['**/assets/paddle-ocr-*.js', '**/ocr-models/**'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/ocr-models/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'medicine-assistant-ocr-models',
              expiration: { maxEntries: 5, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            urlPattern: ({ request, url }) =>
              request.destination === 'script' && url.pathname.includes('/assets/'),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'medicine-assistant-scripts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: ({ url }) => url.pathname.endsWith('.wasm'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'medicine-assistant-wasm',
              expiration: { maxEntries: 5, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
        ],
        maximumFileSizeToCacheInBytes: 20 * 1024 * 1024
      }
    })
  ],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('/node_modules/@gutenye/') ||
            id.includes('/node_modules/onnxruntime-web/') ||
            id.includes('/node_modules/@techstark/opencv-js/')
          ) {
            return 'paddle-ocr';
          }
        },
      },
    },
  },
  server: {
    port: 5173,
    open: true
  }
  }
})
