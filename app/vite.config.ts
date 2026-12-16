import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // GitHub Pages builds set VITE_BASE=/<repo>/; local/tunnel builds use './'-free default '/'.
  base: process.env.VITE_BASE || '/',
  server: {
    // Phase-1 API (npm run server). The SPA calls /v1 on its own origin in dev.
    proxy: {
      '/v1': 'http://localhost:8787',
      '/health': 'http://localhost:8787',
    },
  },
  preview: {
    proxy: {
      '/v1': 'http://localhost:8787',
      '/health': 'http://localhost:8787',
    },
  },
})
