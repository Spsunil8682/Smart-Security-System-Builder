/**
 * Catalog shape. Mirrors `public/data/catalog.json` — the single source of truth
 * for everything rendered by the builder and the review panel.
 *
 * All monetary values are integer **cents**, so totals never accumulate float
 * error (`0.1 + 0.2` problems) and every subtotal is exact.
 */

export type CategoryId = string
export type StepId = string
export type ProductId = string
export type VariantId = string

export interface Category {
  id: CategoryId
  label: string
}

export interface Media {
  kind: 'image' | 'icon'
  src: string
  /** Intended render box, straight from the design. Drives the card's media slot. */
  width: number
  height: number
}

export interface Variant {
  id: VariantId
  label: string
  /** Small thumbnail shown inside the chip. Colour variants have one; capacity variants don't. */
  swatch?: string
  /** Optional per-variant price overrides (cents). Falls back to the product price. */
  price?: number
  compareAtPrice?: number
}

export interface Product {
  id: ProductId
  name: string
  /** Substring of `name` rendered in the accent colour (e.g. "Unlimited" in "Cam Unlimited"). */
  nameHighlight?: string
  description: string
  learnMoreUrl?: string
  /** Discount pill, e.g. "Save 22%". Absent for products without one. */
  badge?: string
  /** Struck-through compare-at price in cents. Absent when there's no discount. */
  compareAtPrice?: number
  price: number
  /** Rendered directly after the price, e.g. "/mo". */
  priceSuffix?: string
  category: CategoryId
  media: Media
  variantKind?: 'color' | 'capacity'
  variants?: Variant[]
  /** Required items: quantity is fixed and the stepper renders disabled. */
  locked?: boolean
  lockedQuantity?: number
  lockedNote?: string
}

export interface Step {
  id: StepId
  title: string
  icon: string
  /** Label of the advance button. The final step has none. */
  nextLabel?: string
  /** `single` = radio-like choice (the plan step); default is quantity-based. */
  selectionMode?: 'single' | 'quantity'
  products: Product[]
}

export interface SeededLine {
  productId: ProductId
  variantId?: VariantId
  quantity: number
}

export interface Catalog {
  version: number
  currency: string
  copy: {
    pageTitle: string
    reviewEyebrow: string
    reviewTitle: string
    reviewSubtitle: string
    savingsCallout: string
    financingLabel: string
    checkoutLabel: string
    saveForLaterLabel: string
    emptyReview: string
    freeLabel: string
  }
  categories: Category[]
  shipping: {
    id: string
    name: string
    icon: string
    compareAtPrice: number
    price: number
  }
  guarantee: {
    image: string
    title: string
    body: string
  }
  financing: {
    months: number
  }
  steps: Step[]
  seed: {
    openStepId: StepId | null
    activeVariants: Record<ProductId, VariantId>
    lines: SeededLine[]
  }
}
