import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // Landing de apresentação na raiz (index.html, prévia aprovada em 16/12/2026)
  // e app intacto em /app (app.html = antigo index.html, byte a byte).
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        app: 'app.html',
        privacidade: 'privacidade.html',
        termos: 'termos.html'
      }
    }
  },
  plugins: [
    react(),
    VitePWA({
      injectRegister: null,
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'masked-icon.svg'],
      workbox: {
        // Fallback de navegação continua sendo o app, mas nunca a raiz
        // (landing) nem as páginas legais.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest,json}'],
        // OG/capa sao imagem de compartilhamento (nao precisa offline) e GSAP e decorativo idle:
        globIgnores: ['**/og-image.png', '**/capa_aplicativo.png', '**/vendor/gsap.min.js'],
        // Arquivos pedidos com ?v=... (CSS do app, icones) precisam casar com o
        // precache sem a query; senao, offline, o app abre sem estilo.
        ignoreURLParametersMatching: [/^v$/],
        navigateFallback: 'app.html',
        navigateFallbackDenylist: [/^\/$/, /^\/(privacidade|termos)(\.html)?$/]
      },
      manifest: {
        name: 'Família em Foco - Gestão & Crescimento',
        short_name: 'FamíliaEmFoco',
        description: 'Aplicativo de desenvolvimento pessoal, hábitos e marcos para toda a família',
        theme_color: '#4F46E5',
        background_color: '#0F172A',
        id: '/app',
        start_url: '/app',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        lang: 'pt-BR',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ]
});
