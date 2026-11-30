import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // Génère le manifest (nom, icônes, mode plein écran) et le service worker
    // qui met l'app en cache pour qu'elle s'ouvre même sans réseau.
    VitePWA({
      registerType: 'autoUpdate', // une nouvelle version s'installe toute seule
      includeAssets: ['icon.svg', 'icon-180.png'],
      manifest: {
        name: 'Life',
        short_name: 'Life',
        description: 'Suivi du quotidien : objectifs, sport, nutrition, santé, travail.',
        lang: 'fr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F5EFE3',
        theme_color: '#D4A73C',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        // Toutes les routes (/journee, /sante…) renvoient vers index.html hors ligne.
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
      },
    }),
  ],
})
