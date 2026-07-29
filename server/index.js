/**
 * Optional catalog API (the assignment's bonus).
 *
 * The app works with no backend at all — it reads /data/catalog.json straight
 * from the static build. Run this server and point the app at it with
 * `VITE_CATALOG_URL=/api/catalog` (or use `npm run dev:api`, which sets up the
 * Vite proxy for you) to serve the same JSON over HTTP instead.
 */
import express from 'express'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const CATALOG_PATH = join(here, '..', 'public', 'data', 'catalog.json')
const PORT = Number(process.env.PORT ?? 8787)

const app = express()

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' })
})

app.get('/api/catalog', async (_request, response) => {
  try {
    const raw = await readFile(CATALOG_PATH, 'utf8')
    response
      .type('application/json')
      // Read fresh on every request so editing the JSON needs no restart.
      .set('Cache-Control', 'no-store')
      .send(raw)
  } catch (error) {
    console.error('Failed to read catalog:', error)
    response.status(500).json({ error: 'Catalog unavailable' })
  }
})

// Serve the production build too, so `npm run build && npm run api` gives a
// single-origin deployment.
app.use(express.static(join(here, '..', 'dist')))
app.use(express.static(join(here, '..', 'public')))

app.listen(PORT, () => {
  console.log(`Catalog API listening on http://localhost:${PORT}/api/catalog`)
})
