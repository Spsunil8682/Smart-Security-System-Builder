import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from 'react'
import type { Catalog, ProductId, StepId, VariantId } from '../data/types'
import { bundleReducer, seedState, type BundleState } from './bundleReducer'
import {
  computeTotals,
  reviewGroups,
  selectedLines,
  type BundleLine,
  type ReviewGroup,
  type Totals,
} from './selectors'
import { loadSavedSystem, saveSystem } from './persistence'

interface BundleContextValue {
  catalog: Catalog
  state: BundleState
  /** Selected product-variant lines, in catalog order. */
  lines: BundleLine[]
  /** The same lines bucketed under the review panel's category subheadings. */
  groups: ReviewGroup[]
  totals: Totals
  /** True when this session started from a previously saved configuration. */
  restoredFromSave: boolean
  lastSavedAt: string | null
  increment: (productId: ProductId, variantId: VariantId | null, by: number) => void
  selectVariant: (productId: ProductId, variantId: VariantId) => void
  selectOnly: (stepId: StepId, productId: ProductId) => void
  toggleStep: (stepId: StepId) => void
  openStep: (stepId: StepId) => void
  save: () => boolean
}

const BundleContext = createContext<BundleContextValue | null>(null)

interface BundleProviderProps {
  catalog: Catalog
  children: ReactNode
}

export function BundleProvider({ catalog, children }: BundleProviderProps) {
  // Resolved once per mount: a saved system wins over the catalog seed, so a
  // returning shopper lands on exactly the configuration they left behind.
  const [initial] = useState(() => {
    const saved = loadSavedSystem(catalog)
    return saved
      ? { state: saved.state, restored: true, savedAt: saved.savedAt }
      : { state: seedState(catalog), restored: false, savedAt: null as string | null }
  })

  const [state, dispatch] = useReducer(bundleReducer, initial.state)
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(initial.savedAt)

  const lines = useMemo(() => selectedLines(catalog, state), [catalog, state])
  const groups = useMemo(() => reviewGroups(catalog, lines), [catalog, lines])
  const totals = useMemo(() => computeTotals(lines), [lines])

  const increment = useCallback<BundleContextValue['increment']>(
    (productId, variantId, by) => dispatch({ type: 'increment', productId, variantId, by }),
    [],
  )
  const selectVariant = useCallback<BundleContextValue['selectVariant']>(
    (productId, variantId) => dispatch({ type: 'selectVariant', productId, variantId }),
    [],
  )
  const selectOnly = useCallback<BundleContextValue['selectOnly']>(
    (stepId, productId) => dispatch({ type: 'selectOnly', stepId, productId, catalog }),
    [catalog],
  )
  const toggleStep = useCallback<BundleContextValue['toggleStep']>(
    (stepId) => dispatch({ type: 'toggleStep', stepId }),
    [],
  )
  const openStep = useCallback<BundleContextValue['openStep']>(
    (stepId) => dispatch({ type: 'openStep', stepId }),
    [],
  )

  const save = useCallback(() => {
    const payload = saveSystem(catalog, state)
    if (!payload) return false
    setLastSavedAt(payload.savedAt)
    return true
  }, [catalog, state])

  const value = useMemo<BundleContextValue>(
    () => ({
      catalog,
      state,
      lines,
      groups,
      totals,
      restoredFromSave: initial.restored,
      lastSavedAt,
      increment,
      selectVariant,
      selectOnly,
      toggleStep,
      openStep,
      save,
    }),
    [
      catalog,
      state,
      lines,
      groups,
      totals,
      initial.restored,
      lastSavedAt,
      increment,
      selectVariant,
      selectOnly,
      toggleStep,
      openStep,
      save,
    ],
  )

  return <BundleContext.Provider value={value}>{children}</BundleContext.Provider>
}

export function useBundle(): BundleContextValue {
  const value = useContext(BundleContext)
  if (!value) throw new Error('useBundle must be used inside a <BundleProvider>')
  return value
}
