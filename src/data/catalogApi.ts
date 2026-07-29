import type { Catalog } from './types'

/**
 * The catalog is loaded at runtime rather than bundled, so the same build can be
 * pointed at a real API. By default it reads the static JSON from /public; set
 * `VITE_CATALOG_URL=/api/catalog` (see `server/index.js`) to use the bonus backend.
 */
const CATALOG_URL = import.meta.env.VITE_CATALOG_URL ?? '/data/catalog.json'

export class CatalogError extends Error {
  constructor(message: string, readonly cause?: unknown) {
    super(message)
    this.name = 'CatalogError'
  }
}

/** Minimal structural validation — enough to fail loudly instead of rendering a broken page. */
function assertCatalog(value: unknown): asserts value is Catalog {
  const catalog = value as Partial<Catalog> | null
  if (!catalog || typeof catalog !== 'object') throw new CatalogError('Catalog is not an object')
  if (!Array.isArray(catalog.steps) || catalog.steps.length === 0) {
    throw new CatalogError('Catalog has no steps')
  }
  if (!Array.isArray(catalog.categories)) throw new CatalogError('Catalog has no categories')
  if (!catalog.copy || !catalog.seed) throw new CatalogError('Catalog is missing copy or seed')
  for (const step of catalog.steps) {
    if (!step.id || !Array.isArray(step.products)) {
      throw new CatalogError(`Step "${step?.id ?? '?'}" is malformed`)
    }
  }
}

export async function fetchCatalog(signal?: AbortSignal): Promise<Catalog> {
  let response: Response
  try {
    response = await fetch(CATALOG_URL, { signal, headers: { Accept: 'application/json' } })
  } catch (cause) {
    if (signal?.aborted) throw cause
    throw new CatalogError('Could not reach the catalog', cause)
  }
  if (!response.ok) {
    throw new CatalogError(`Catalog request failed with ${response.status}`)
  }
  const data: unknown = await response.json()
  assertCatalog(data)
  return data
}
