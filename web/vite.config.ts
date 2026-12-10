import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// /api 由 Go 后端提供（backend/，默认 127.0.0.1:8080），开发时代理过去
const api = process.env.API_URL ?? 'http://127.0.0.1:8080'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: { '/api': api },
  },
  preview: {
    host: '127.0.0.1',
    port: 5173,
    proxy: { '/api': api },
  },
})
