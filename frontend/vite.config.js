import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    // PWA: la app se puede instalar en el celular o el computador, y la interfaz carga sin conexión.
    // Solo se activa en la versión compilada (npm run build), no en el servidor de desarrollo.
    VitePWA({
      registerType: 'autoUpdate', // al desplegar una versión nueva, se actualiza sola
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'LiquiVerde',
        short_name: 'LiquiVerde',
        description: 'Arma la lista de compras más sostenible dentro de tu presupuesto.',
        lang: 'es',
        start_url: '/',
        display: 'standalone',
        theme_color: '#1f8a4c',
        background_color: '#f3f6f1',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        runtimeCaching: [
          {
            // Consultas a la API: primero la red; si no hay conexión, la última respuesta guardada
            urlPattern: ({ url }) => /^\/(categories|products)/.test(url.pathname),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'liquiverde-api',
              networkTimeoutSeconds: 15,
              expiration: { maxEntries: 200, maxAgeSeconds: 24 * 60 * 60 },
            },
          },
          {
            // Fotos de Open Food Facts: casi no cambian, se guardan una semana
            urlPattern: ({ url }) => url.hostname === 'images.openfoodfacts.org',
            handler: 'CacheFirst',
            options: {
              cacheName: 'off-images',
              expiration: { maxEntries: 150, maxAgeSeconds: 7 * 24 * 60 * 60 },
            },
          },
        ],
      },
    }),
  ],
  server: {
    // En Docker (Windows), los cambios en archivos montados no se detectan sin polling
    watch: { usePolling: true },
  },
})
