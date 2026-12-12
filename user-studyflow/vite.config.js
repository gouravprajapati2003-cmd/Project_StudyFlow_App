import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),

    VitePWA({
      registerType: 'autoUpdate',

      includeAssets: [
        'studyflow-favicon.svg',
        'studyflow-192.png',
        'studyflow-512.png'
      ],

      manifest: {
        id: '/',
        name: 'StudyFlow - Smart Study Planner',
        short_name: 'StudyFlow',
        description:
          'Plan your study, manage tasks and track your productivity.',

        theme_color: '#2C8C7F',
        background_color: '#2C8C7F',

        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',

        icons: [
          {
            src: '/studyflow-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/studyflow-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          }
        ]
      },

      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,

        navigateFallback: '/index.html',

        runtimeCaching: [
          {
            urlPattern: /^https:\/\/studyflow-api-oyr2\.onrender\.com\/.*/i,
            handler: 'NetworkOnly'
          }
        ]
      }
    })
  ]
})
