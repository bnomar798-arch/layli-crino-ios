import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    proxy: {
      '/api': 'http://127.0.0.1:8787',
    },
  },
  // فالإنتاج: بلا console/debugger فالبندل
  esbuild: process.env.NODE_ENV === 'production' ? { drop: ['console', 'debugger'] } : {},
  build: {
    outDir: 'dist',
    target: 'es2020',
    // بلا source maps: الكود المصدري ما كيتسربش للمتصفح
    sourcemap: false,
    minify: 'esbuild',
  },
})
