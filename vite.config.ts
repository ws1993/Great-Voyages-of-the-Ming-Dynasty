import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' 让产物既能部署在 Vercel 根路径，也能放进任意子目录静态托管
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  },
  server: {
    port: 5173,
    open: false,
  },
})