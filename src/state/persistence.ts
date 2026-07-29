import type { Catalog } from '../data/types'
import type { BundleState } from './bundleReducer'
import { MAX_QUANTITY } from './bundleReducer'
import { indexProducts, findVariant } from './selectors'
import { lineKey, parseLineKey } from './lineKey'

/**
 * "Save my system for later" persistence.
 *
 * The stored payload is deliberately minimal — quantities keyed by
 * product+variant, the active variant per product, and the open step. It stores
 * *choices*, never prices or copy, so a catalog price change is picked up on the
 * next visit instead of resurrecting a stale total.
 *
 * `SCHEMA_VERSION` guards against a future shape change: an older payload is
 * discarded rather than half-applied.
 */

export const STORAGE_KEY = 'security-bundle-builder/saved-system'
export const SCHEMA_VERSION = 1

export interface SavedSystem {
  schemaVersion: number
  /** Catalog version the choices were made against, for diagnostics. */
  catalogVersion: number
  savedAt: string
  state: BundleState
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Rebuilds trustworthy state from untrusted JSON: drops products and variants
 * that no longer exist, clamps quantities, and pins locked products to their
 * required quantity. Anything unrecognised is ignored, never thrown.
 */
export function sanitizeState(catalog: Catalog, candidate: unknown): BundleState | null {
  if (!isRecord(candidate)) return null

  const products = indexProducts(catalog)
  const quantities: Record<string, number> = {}

  if (isRecord(candidate.quantities)) {
    for (const [key, rawQuantity] of Object.entries(candidate.quantities)) {
      const quantity = typeof rawQuantity === 'number' ? Math.trunc(rawQuantity) : 0
      if (!Number.isFinite(quantity) || quantity <= 0) continue

      const { productId, variantId } = parseLineKey(key)
      const product = products.get(productId)
      if (!product) continue

      // A variant id must still resolve; a product with variants must have one.
      if (product.variants?.length) {
        if (!variantId || !findVariant(product, variantId)) continue
      } else if (variantId) {
        continue
      }

      quantities[lineKey(productId, variantId)] = product.locked
        ? (product.lockedQuantity ?? 1)
        : Math.min(quantity, MAX_QUANTITY)
    }
  }

  const activeVariants: Record<string, string> = {}
  if (isRecord(candidate.activeVariants)) {
    for (const [productId, variantId] of Object.entries(candidate.activeVariants)) {
      if (typeof variantId !== 'string') continue
      const product = products.get(productId)
      if (!product || !findVariant(product, variantId)) continue
      activeVariants[productId] = variantId
    }
  }

  const openStepId =
    typeof candidate.openStepId === 'string' &&
    catalog.steps.some((step) => step.id === candidate.openStepId)
      ? candidate.openStepId
      : null

  return { quantities, activeVariants, openStepId }
}

export function loadSavedSystem(catalog: Catalog): { state: BundleState; savedAt: string } | null {
  if (typeof window === 'undefined') return null
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(STORAGE_KEY)
  } catch {
    // Private-mode / blocked storage: behave as if nothing was saved.
    return null
  }
  if (!raw) return null

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || parsed.schemaVersion !== SCHEMA_VERSION) return null
    const state = sanitizeState(catalog, parsed.state)
    if (!state || Object.keys(state.quantities).length === 0) return null
    return {
      state,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
    }
  } catch {
    return null
  }
}

export function saveSystem(catalog: Catalog, state: BundleState): SavedSystem | null {
  if (typeof window === 'undefined') return null
  const payload: SavedSystem = {
    schemaVersion: SCHEMA_VERSION,
    catalogVersion: catalog.version,
    savedAt: new Date().toISOString(),
    state,
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    return payload
  } catch {
    return null
  }
}
