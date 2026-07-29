import { describe, expect, it, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import type { Catalog } from '../data/types'
import { bundleReducer, seedState, MAX_QUANTITY, type BundleState } from './bundleReducer'
import {
  computeTotals,
  reviewGroups,
  selectedCountForStep,
  selectedLines,
  productQuantity,
  quantityOf,
} from './selectors'
import { lineKey } from './lineKey'
import { sanitizeState, loadSavedSystem, saveSystem, STORAGE_KEY } from './persistence'
import { formatMoney, monthlyInstalment } from '../lib/money'

/** Tests run against the catalog that actually ships, not a fixture copy. */
const here = dirname(fileURLToPath(import.meta.url))
const catalog: Catalog = JSON.parse(
  readFileSync(join(here, '..', '..', 'public', 'data', 'catalog.json'), 'utf8'),
) as Catalog

function apply(state: BundleState, ...actions: Parameters<typeof bundleReducer>[1][]) {
  return actions.reduce(bundleReducer, state)
}

describe('seeded state', () => {
  it('reproduces the mockup’s totals to the cent', () => {
    const totals = computeTotals(selectedLines(catalog, seedState(catalog)))
    expect(formatMoney(totals.total)).toBe('$209.87')
    expect(formatMoney(totals.compareAtTotal)).toBe('$260.79')
    // The savings callout in the design reads "$50.92".
    expect(formatMoney(totals.savings)).toBe('$50.92')
  })

  it('counts distinct products per step like the design’s "N selected"', () => {
    const state = seedState(catalog)
    expect(selectedCountForStep(catalog, state, 'cameras')).toBe(2)
    expect(selectedCountForStep(catalog, state, 'plan')).toBe(1)
    expect(selectedCountForStep(catalog, state, 'sensors')).toBe(2)
    expect(selectedCountForStep(catalog, state, 'protection')).toBe(1)
  })

  it('opens step 1 and groups the review panel in category order', () => {
    const state = seedState(catalog)
    expect(state.openStepId).toBe('cameras')
    const groups = reviewGroups(catalog, selectedLines(catalog, state))
    expect(groups.map((group) => group.id)).toEqual(['cameras', 'sensors', 'accessories', 'plan'])
  })

  it('prices review rows as quantity x unit', () => {
    const lines = selectedLines(catalog, seedState(catalog))
    const pan = lines.find((line) => line.product.id === 'cam-pan-v3')
    expect(pan?.quantity).toBe(2)
    expect(pan?.unitPrice).toBe(3498)
    expect(pan?.lineTotal).toBe(6996)
    expect(pan?.lineCompareAtTotal).toBe(7996)
  })
})

describe('variant quantities are independent', () => {
  it('keeps a per-variant count and leaves the others untouched', () => {
    let state = seedState(catalog)
    expect(quantityOf(state, 'cam-v4', 'white')).toBe(1)

    // Switch the card to Black and add two of it.
    state = apply(
      state,
      { type: 'selectVariant', productId: 'cam-v4', variantId: 'black' },
      { type: 'increment', productId: 'cam-v4', variantId: 'black' },
      { type: 'increment', productId: 'cam-v4', variantId: 'black' },
    )

    expect(state.activeVariants['cam-v4']).toBe('black')
    expect(quantityOf(state, 'cam-v4', 'black')).toBe(2)
    // The White ones are still there.
    expect(quantityOf(state, 'cam-v4', 'white')).toBe(1)
    expect(productQuantity(state, 'cam-v4')).toBe(3)
  })

  it('shows every variant above zero as its own review row, with a label', () => {
    let state = seedState(catalog)
    state = apply(state, { type: 'increment', productId: 'cam-v4', variantId: 'black', by: 2 })

    const rows = selectedLines(catalog, state).filter((line) => line.product.id === 'cam-v4')
    expect(rows).toHaveLength(2)
    expect(rows.map((row) => [row.variant?.id, row.quantity])).toEqual([
      ['white', 1],
      ['black', 2],
    ])
    // Two rows for one product, so each is disambiguated by its colour.
    expect(rows.every((row) => row.showVariantLabel)).toBe(true)
  })

  it('reports a single variant without a label, as in the design', () => {
    const rows = selectedLines(catalog, seedState(catalog)).filter(
      (line) => line.product.id === 'cam-v4',
    )
    expect(rows).toHaveLength(1)
    expect(rows[0]?.showVariantLabel).toBe(false)
  })

  it('prices variant overrides independently of the product price', () => {
    let state = seedState(catalog)
    state = apply(state, { type: 'setQuantity', productId: 'microsd-card', variantId: '32gb', quantity: 1 })
    const rows = selectedLines(catalog, state).filter((line) => line.product.id === 'microsd-card')
    const small = rows.find((row) => row.variant?.id === '32gb')
    expect(small?.unitPrice).toBe(698)
    // A cheaper capacity must not inherit the 256GB compare-at price.
    expect(small?.unitCompareAtPrice).toBeNull()
  })
})

describe('quantity editing', () => {
  it('is the same operation from a card or a review row', () => {
    const fromCard = apply(seedState(catalog), {
      type: 'setQuantity',
      productId: 'cam-v4',
      variantId: 'white',
      quantity: 4,
    })
    const fromReview = apply(seedState(catalog), {
      type: 'setQuantity',
      productId: 'cam-v4',
      variantId: 'white',
      quantity: 4,
    })
    expect(fromCard.quantities).toEqual(fromReview.quantities)
    expect(fromCard.quantities[lineKey('cam-v4', 'white')]).toBe(4)
  })

  it('drops the row entirely at zero', () => {
    const state = apply(seedState(catalog), {
      type: 'setQuantity',
      productId: 'cam-v4',
      variantId: 'white',
      quantity: 0,
    })
    expect(state.quantities[lineKey('cam-v4', 'white')]).toBeUndefined()
    expect(selectedLines(catalog, state).some((line) => line.product.id === 'cam-v4')).toBe(false)
  })

  it('never goes below zero or above the cap', () => {
    let state = seedState(catalog)
    state = apply(state, { type: 'increment', productId: 'duo-cam-doorbell', by: -5 })
    expect(quantityOf(state, 'duo-cam-doorbell', null)).toBe(0)

    state = apply(state, { type: 'setQuantity', productId: 'duo-cam-doorbell', quantity: 500 })
    expect(quantityOf(state, 'duo-cam-doorbell', null)).toBe(MAX_QUANTITY)
  })

  it('recalculates the total as quantities change', () => {
    const before = computeTotals(selectedLines(catalog, seedState(catalog)))
    const state = apply(seedState(catalog), {
      type: 'increment',
      productId: 'cam-v4',
      variantId: 'white',
    })
    const after = computeTotals(selectedLines(catalog, state))
    expect(after.total - before.total).toBe(2798)
    expect(after.compareAtTotal - before.compareAtTotal).toBe(3598)
  })
})

describe('single-select steps', () => {
  it('replaces the chosen plan instead of stacking plans', () => {
    let state = seedState(catalog)
    expect(quantityOf(state, 'plan-cam-unlimited', null)).toBe(1)

    state = apply(state, {
      type: 'selectOnly',
      stepId: 'plan',
      productId: 'plan-cam-plus',
      catalog,
    })

    expect(quantityOf(state, 'plan-cam-unlimited', null)).toBe(0)
    expect(quantityOf(state, 'plan-cam-plus', null)).toBe(1)
    expect(selectedCountForStep(catalog, state, 'plan')).toBe(1)
  })
})

describe('accordion', () => {
  it('collapses on a second click and opens one step at a time', () => {
    let state = seedState(catalog)
    state = apply(state, { type: 'toggleStep', stepId: 'cameras' })
    expect(state.openStepId).toBeNull()
    state = apply(state, { type: 'toggleStep', stepId: 'sensors' })
    expect(state.openStepId).toBe('sensors')
    state = apply(state, { type: 'openStep', stepId: 'plan' })
    expect(state.openStepId).toBe('plan')
  })
})

describe('persistence', () => {
  // Minimal localStorage stand-in; the module only ever touches window.localStorage.
  beforeEach(() => {
    const store = new Map<string, string>()
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        localStorage: {
          getItem: (key: string) => store.get(key) ?? null,
          setItem: (key: string, value: string) => void store.set(key, value),
          removeItem: (key: string) => void store.delete(key),
        },
      },
    })
  })

  it('restores a saved system exactly as it was left', () => {
    const configured = apply(
      seedState(catalog),
      { type: 'selectVariant', productId: 'cam-v4', variantId: 'black' },
      { type: 'increment', productId: 'cam-v4', variantId: 'black', by: 2 },
      { type: 'openStep', stepId: 'sensors' },
    )

    expect(saveSystem(catalog, configured)).not.toBeNull()

    const restored = loadSavedSystem(catalog)
    expect(restored?.state).toEqual(configured)
    expect(computeTotals(selectedLines(catalog, restored!.state)).total).toBe(
      computeTotals(selectedLines(catalog, configured)).total,
    )
  })

  it('ignores a payload written by an older schema', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ schemaVersion: 0, state: seedState(catalog) }),
    )
    expect(loadSavedSystem(catalog)).toBeNull()
  })

  it('drops products and variants that no longer exist', () => {
    const cleaned = sanitizeState(catalog, {
      quantities: {
        [lineKey('cam-v4', 'white')]: 2,
        [lineKey('discontinued-cam', 'white')]: 3,
        [lineKey('cam-v4', 'tangerine')]: 1,
        [lineKey('duo-cam-doorbell', 'white')]: 1, // has no variants
        [lineKey('motion-sensor')]: -4,
      },
      activeVariants: { 'cam-v4': 'chartreuse', 'cam-pan-v3': 'black' },
      openStepId: 'no-such-step',
    })

    expect(cleaned?.quantities).toEqual({ [lineKey('cam-v4', 'white')]: 2 })
    expect(cleaned?.activeVariants).toEqual({ 'cam-pan-v3': 'black' })
    expect(cleaned?.openStepId).toBeNull()
  })

  it('pins required items to their fixed quantity', () => {
    const cleaned = sanitizeState(catalog, {
      quantities: { [lineKey('sense-hub')]: 9 },
    })
    expect(cleaned?.quantities[lineKey('sense-hub')]).toBe(1)
  })

  it('survives corrupt storage without throwing', () => {
    window.localStorage.setItem(STORAGE_KEY, '{not json')
    expect(loadSavedSystem(catalog)).toBeNull()
    expect(sanitizeState(catalog, 'nonsense')).toBeNull()
  })
})

describe('money', () => {
  it('formats cents without float drift', () => {
    expect(formatMoney(20987)).toBe('$209.87')
    expect(formatMoney(0)).toBe('$0.00')
    expect(formatMoney(10 + 20)).toBe('$0.30')
  })

  it('rounds instalments up so they never under-quote', () => {
    expect(monthlyInstalment(20987, 12)).toBe(1749)
    expect(monthlyInstalment(100, 0)).toBe(100)
  })
})
