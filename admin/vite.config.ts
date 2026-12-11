import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 后台管理前端：独立项目，线上由 Go 后端挂在 /admin/（ADMIN_STATIC_DIR），和主站同域、共用登录 Cookie。
// /api 由 Go 后端提供（默认 127.0.0.1:8080），开发时代理过去
const api = process.env.API_URL ?? 'http://127.0.0.1:8080'

export default defineConfig({
  base: '/admin/',
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    port: 5174,
    strictPort: true,
    proxy: { '/api': api },
  },
  preview: {
    host: '127.0.0.1',
    port: 5174,
    proxy: { '/api': api },
  },
})
