import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// In the default `dev`/`build` flow the catalog is served as a static asset from
// /public, so no backend is required. Running `npm run dev:api` starts the small
// Express server in /server and proxies /api to it (the optional bonus).
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: {
    port: 5173,
    proxy:
      mode === 'api'
        ? {
            '/api': {
              target: 'http://localhost:8787',
              changeOrigin: true,
            },
          }
        : undefined,
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
}))
