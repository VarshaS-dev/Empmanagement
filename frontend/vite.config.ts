import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Tailwind v4 integrates via a Vite plugin (no separate tailwind.config.js
// or postcss config needed). The dev server runs on port 5173, which the
// backend's CORS settings already allow.
// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
  },
})
