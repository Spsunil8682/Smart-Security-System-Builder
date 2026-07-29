import type { ProductId, VariantId } from '../data/types'

/**
 * A "line" is one product-variant pair — the unit of quantity in this app.
 * Each variant of a product is tracked separately, so Red and Blue of the same
 * camera have independent counts and independent review-panel rows.
 */
export interface LineRef {
  productId: ProductId
  variantId: VariantId | null
}

const SEPARATOR = '::'
/** Products without variants use a single stable pseudo-variant. */
export const NO_VARIANT = '_'

export function lineKey(productId: ProductId, variantId?: VariantId | null): string {
  return `${productId}${SEPARATOR}${variantId ?? NO_VARIANT}`
}

export function parseLineKey(key: string): LineRef {
  const index = key.indexOf(SEPARATOR)
  if (index === -1) return { productId: key, variantId: null }
  const productId = key.slice(0, index)
  const variantId = key.slice(index + SEPARATOR.length)
  return { productId, variantId: variantId === NO_VARIANT ? null : variantId }
}
