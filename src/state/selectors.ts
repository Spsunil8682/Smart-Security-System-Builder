import type { Catalog, Product, StepId, Variant } from '../data/types'
import { lineKey, parseLineKey } from './lineKey'
import type { BundleState } from './bundleReducer'

/** A product-variant pair with a quantity above zero. */
export interface BundleLine {
  key: string
  product: Product
  variant: Variant | null
  quantity: number
  /** Unit prices in cents, with any variant override already applied. */
  unitPrice: number
  unitCompareAtPrice: number | null
  /** quantity x unit. This is what the review panel shows per row. */
  lineTotal: number
  lineCompareAtTotal: number
  /** True when the same product appears more than once (different variants). */
  showVariantLabel: boolean
}

export interface ReviewGroup {
  id: string
  label: string
  lines: BundleLine[]
}

export interface Totals {
  /** Sum of `compareAtPrice ?? price`, i.e. the pre-discount price. Excludes shipping. */
  compareAtTotal: number
  /** Sum of the active prices. Excludes shipping. */
  total: number
  savings: number
  itemCount: number
}

/** Flat product index, memoised per catalog by the caller. */
export function indexProducts(catalog: Catalog): Map<string, Product> {
  const index = new Map<string, Product>()
  for (const step of catalog.steps) {
    for (const product of step.products) index.set(product.id, product)
  }
  return index
}

export function findVariant(product: Product, variantId: string | null): Variant | null {
  if (!variantId || !product.variants) return null
  return product.variants.find((variant) => variant.id === variantId) ?? null
}

/** The variant the card's stepper is bound to; falls back to the first one. */
export function activeVariantOf(product: Product, state: BundleState): Variant | null {
  if (!product.variants?.length) return null
  const activeId = state.activeVariants[product.id]
  return findVariant(product, activeId ?? null) ?? product.variants[0] ?? null
}

export function unitPriceOf(product: Product, variant: Variant | null): number {
  return variant?.price ?? product.price
}

export function unitCompareAtOf(product: Product, variant: Variant | null): number | null {
  if (variant?.compareAtPrice != null) return variant.compareAtPrice
  // A variant that overrides the price must not inherit the product's compare-at,
  // or a 32GB card would appear discounted from the 256GB card's original price.
  if (variant?.price != null) return null
  return product.compareAtPrice ?? null
}

/** Quantity of one specific product-variant line. */
export function quantityOf(
  state: BundleState,
  productId: string,
  variantId?: string | null,
): number {
  return state.quantities[lineKey(productId, variantId)] ?? 0
}

/** Total quantity across every variant of a product. */
export function productQuantity(state: BundleState, productId: string): number {
  let total = 0
  for (const [key, quantity] of Object.entries(state.quantities)) {
    if (parseLineKey(key).productId === productId) total += quantity
  }
  return total
}

/**
 * "N selected" — the number of *distinct products* chosen in a step, so two
 * colours of the same camera still count once (matching the design's counter).
 */
export function selectedCountForStep(catalog: Catalog, state: BundleState, stepId: StepId): number {
  const step = catalog.steps.find((candidate) => candidate.id === stepId)
  if (!step) return 0
  let count = 0
  for (const product of step.products) {
    if (productQuantity(state, product.id) > 0) count += 1
  }
  return count
}

/**
 * Every selected line, in catalog order, resolved against the catalog.
 * Unknown ids (e.g. a stale saved payload) are skipped rather than crashing.
 */
export function selectedLines(catalog: Catalog, state: BundleState): BundleLine[] {
  const productLineCounts = new Map<string, number>()

  for (const key of Object.keys(state.quantities)) {
    const { productId } = parseLineKey(key)
    productLineCounts.set(productId, (productLineCounts.get(productId) ?? 0) + 1)
  }

  const lines: BundleLine[] = []
  // Iterate the catalog (not the state) so review rows keep a stable design order.
  for (const step of catalog.steps) {
    for (const product of step.products) {
      const variantIds: (string | null)[] = product.variants?.length
        ? product.variants.map((variant) => variant.id)
        : [null]

      for (const variantId of variantIds) {
        const quantity = quantityOf(state, product.id, variantId)
        if (quantity <= 0) continue
        const variant = findVariant(product, variantId)
        const unitPrice = unitPriceOf(product, variant)
        const unitCompareAtPrice = unitCompareAtOf(product, variant)
        lines.push({
          key: lineKey(product.id, variantId),
          product,
          variant,
          quantity,
          unitPrice,
          unitCompareAtPrice,
          lineTotal: unitPrice * quantity,
          lineCompareAtTotal: (unitCompareAtPrice ?? unitPrice) * quantity,
          showVariantLabel:
            product.variantKind === 'capacity' ||
            (productLineCounts.get(product.id) ?? 0) > 1,
        })
      }
    }
  }
  return lines
}

/** Selected lines bucketed into the review panel's category subheadings. */
export function reviewGroups(catalog: Catalog, lines: BundleLine[]): ReviewGroup[] {
  return catalog.categories
    .map((category) => ({
      id: category.id,
      label: category.label,
      lines: lines.filter((line) => line.product.category === category.id),
    }))
    .filter((group) => group.lines.length > 0)
}

/**
 * Bundle totals. Shipping is deliberately excluded from both sides: it is free
 * with the bundle, and including its compare-at price would inflate "savings".
 */
export function computeTotals(lines: BundleLine[]): Totals {
  let total = 0
  let compareAtTotal = 0
  let itemCount = 0
  for (const line of lines) {
    total += line.lineTotal
    compareAtTotal += line.lineCompareAtTotal
    itemCount += line.quantity
  }
  return {
    total,
    compareAtTotal,
    savings: Math.max(0, compareAtTotal - total),
    itemCount,
  }
}
