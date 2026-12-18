import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// Build ESM @zxing/library berisi impor tanpa ekstensi yang gagal di-resolve
// bundler pada sebagian sistem; versi CJS-nya setara dan stabil untuk scanner.
const zxingCjs = fileURLToPath(new URL('./node_modules/@zxing/library/cjs/index.js', import.meta.url));

// GitHub Pages menyajikan proyek di /nama-repo/, bukan di akar domain.
const base = process.env.PAGES_BASE
  ? `/${process.env.PAGES_BASE.replace(/^\/+|\/+$/g, '')}/`
  : '/';

export default defineConfig({
  base,
  resolve: {
    alias: {
      '@zxing/library': zxingCjs
    }
  },
  // Akses dari HP di jaringan yang sama dan dari tunnel HTTPS (trycloudflare.com).
  server: {
    host: '0.0.0.0',
    allowedHosts: ['.trycloudflare.com']
  },
  preview: {
    host: '0.0.0.0',
    allowedHosts: ['.trycloudflare.com']
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon-32.png', 'favicon-64.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'SiKANDA 45-3 — Sistem Informasi Kerja, Administrasi, dan Absensi',
        short_name: 'SiKANDA',
        description: 'Sistem Informasi Kerja, Administrasi, dan Absensi SMP Empat Lima 3 Kedungpring',
        lang: 'id',
        start_url: base,
        scope: base,
        display: 'standalone',
        // Rotasi otomatis: ikuti orientasi perangkat (HP/tablet boleh lanskap).
        orientation: 'any',
        background_color: '#0a1533',
        theme_color: '#1e4fd6',
        icons: [
          { src: `${base}icon-192.png?v=sikanda2`, sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: `${base}icon-512.png?v=sikanda2`, sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: `${base}icon-maskable-192.png?v=sikanda2`, sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: `${base}icon-maskable-512.png?v=sikanda2`, sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ],
        // Tekan lama ikon aplikasi di layar utama: langsung ke aksi yang sering dipakai.
        shortcuts: [
          {
            name: 'Presensi Masuk',
            short_name: 'Masuk',
            description: 'Buka sesi presensi masuk',
            url: `${base}admin/check-in`,
            icons: [{ src: `${base}icon-192.png?v=sikanda2`, sizes: '192x192', type: 'image/png' }]
          },
          {
            name: 'Scanner QR',
            short_name: 'Scanner',
            description: 'Pindai QR presensi',
            url: `${base}teacher/scanner`,
            icons: [{ src: `${base}icon-192.png?v=sikanda2`, sizes: '192x192', type: 'image/png' }]
          },
          {
            name: 'Rekap Kehadiran',
            short_name: 'Rekap',
            description: 'Rekapitulasi kehadiran',
            url: `${base}admin/recap`,
            icons: [{ src: `${base}icon-192.png?v=sikanda2`, sizes: '192x192', type: 'image/png' }]
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        navigateFallback: `${base}index.html`,
        cleanupOutdatedCaches: true,
        // Font Google di-cache saat pertama online agar aplikasi tetap
        // tampil normal saat dibuka tanpa internet.
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-css',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 }
            }
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 }
            }
          }
        ]
      }
    })
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts']
  }
});
