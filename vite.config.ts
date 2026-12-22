import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/favicon.ico', 'icons/apple-touch-icon-v2.png'],
      // The manifest lives at public/manifest.webmanifest so it can include
      // display_override (minimal-ui), which iOS uses to let the fixed tab bar
      // sit in the home indicator safe area. vite-plugin-pwa's manifest types
      // don't expose display_override, so we manage the file by hand.
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        navigateFallback: 'offline.html',
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  base: '/gym-log/',
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
