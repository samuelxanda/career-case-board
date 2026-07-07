import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons.svg'],
      manifest: {
        name: 'Case Board',
        short_name: 'CaseBoard',
        description: 'Detective board for career and people research',
        theme_color: '#6a4426',
        background_color: '#2b1d12',
        display: 'standalone',
        icons: [
          { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/.*\.insforge\.app\/api\/.*/i,
            handler: 'NetworkFirst',
            options: { cacheName: 'insforge-api' },
          },
        ],
      },
    }),
  ],
  build: {
    outDir: 'dist',
  },
});
