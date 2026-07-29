import type { Catalog, ProductId, StepId, VariantId } from '../data/types'
import { lineKey, parseLineKey } from './lineKey'

export const MAX_QUANTITY = 99

export interface BundleState {
  /** lineKey -> quantity. Only lines with quantity > 0 are kept. */
  quantities: Record<string, number>
  /** productId -> the variant the card's stepper is currently bound to. */
  activeVariants: Record<ProductId, VariantId>
  /** The single expanded accordion step, or null when everything is collapsed. */
  openStepId: StepId | null
}

export type BundleAction =
  | { type: 'hydrate'; state: BundleState }
  | { type: 'setQuantity'; productId: ProductId; variantId?: VariantId | null; quantity: number }
  | { type: 'increment'; productId: ProductId; variantId?: VariantId | null; by?: number }
  | { type: 'selectVariant'; productId: ProductId; variantId: VariantId }
  | { type: 'selectOnly'; stepId: StepId; productId: ProductId; catalog: Catalog }
  | { type: 'toggleStep'; stepId: StepId }
  | { type: 'openStep'; stepId: StepId }
  | { type: 'reset'; state: BundleState }

function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(MAX_QUANTITY, Math.trunc(value)))
}

/** Writes a quantity, dropping the key entirely when it hits zero. */
function withQuantity(
  quantities: Record<string, number>,
  key: string,
  quantity: number,
): Record<string, number> {
  const next = { ...quantities }
  if (quantity <= 0) delete next[key]
  else next[key] = quantity
  return next
}

export function bundleReducer(state: BundleState, action: BundleAction): BundleState {
  switch (action.type) {
    case 'hydrate':
    case 'reset':
      return action.state

    case 'setQuantity': {
      const key = lineKey(action.productId, action.variantId)
      const quantity = clampQuantity(action.quantity)
      if ((state.quantities[key] ?? 0) === quantity) return state
      return { ...state, quantities: withQuantity(state.quantities, key, quantity) }
    }

    case 'increment': {
      const key = lineKey(action.productId, action.variantId)
      const quantity = clampQuantity((state.quantities[key] ?? 0) + (action.by ?? 1))
      if ((state.quantities[key] ?? 0) === quantity) return state
      return { ...state, quantities: withQuantity(state.quantities, key, quantity) }
    }

    case 'selectVariant': {
      if (state.activeVariants[action.productId] === action.variantId) return state
      return {
        ...state,
        activeVariants: { ...state.activeVariants, [action.productId]: action.variantId },
      }
    }

    /**
     * Radio-like selection used by the plan step: selecting one product clears
     * every sibling in the same step so exactly one stays chosen.
     */
    case 'selectOnly': {
      const step = action.catalog.steps.find((candidate) => candidate.id === action.stepId)
      if (!step) return state
      const siblingIds = new Set(step.products.map((product) => product.id))
      const quantities = { ...state.quantities }
      for (const key of Object.keys(quantities)) {
        if (siblingIds.has(parseLineKey(key).productId)) delete quantities[key]
      }
      quantities[lineKey(action.productId)] = 1
      return { ...state, quantities }
    }

    case 'toggleStep':
      return { ...state, openStepId: state.openStepId === action.stepId ? null : action.stepId }

    case 'openStep':
      if (state.openStepId === action.stepId) return state
      return { ...state, openStepId: action.stepId }

    default: {
      const exhaustive: never = action
      return exhaustive
    }
  }
}

/** Builds the initial state from the catalog's `seed` block. */
export function seedState(catalog: Catalog): BundleState {
  const quantities: Record<string, number> = {}
  for (const line of catalog.seed.lines) {
    const quantity = clampQuantity(line.quantity)
    if (quantity > 0) quantities[lineKey(line.productId, line.variantId)] = quantity
  }
  return {
    quantities,
    activeVariants: { ...catalog.seed.activeVariants },
    openStepId: catalog.seed.openStepId,
  }
}
