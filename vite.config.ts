import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    // Le backend tourne en local avec APP_URL=http://localhost:5173. Sign-in
    // routes (/auth/) live on the backend too: same origin, like /api.
    proxy: { '/api': 'http://localhost:8080', '/auth/': 'http://localhost:8080' },
  },
  test: {
    environment: 'jsdom',
  },
})
