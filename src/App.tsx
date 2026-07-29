import { useCallback, useEffect, useState } from 'react'
import type { Catalog } from './data/types'
import { fetchCatalog } from './data/catalogApi'
import { BundleProvider, useBundle } from './state/BundleContext'
import { BuilderColumn } from './components/builder/BuilderColumn'
import { ReviewPanel } from './components/review/ReviewPanel'
import { ToastViewport, useToasts } from './components/ui/Toast'
import { formatMoney } from './lib/money'
import styles from './App.module.css'

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; catalog: Catalog }
  | { status: 'error'; message: string }

export default function App() {
  const [load, setLoad] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoad({ status: 'loading' })

    fetchCatalog(controller.signal)
      .then((catalog) => setLoad({ status: 'ready', catalog }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setLoad({
          status: 'error',
          message: error instanceof Error ? error.message : 'Something went wrong',
        })
      })

    return () => controller.abort()
  }, [attempt])

  if (load.status === 'loading') {
    return (
      <div className={styles.status} role="status" aria-live="polite">
        <span className={styles.spinner} />
        <p className={styles.statusTitle}>Loading your builder…</p>
      </div>
    )
  }

  if (load.status === 'error') {
    return (
      <div className={styles.status} role="alert">
        <p className={styles.statusTitle}>We couldn’t load the product catalog</p>
        <p className={styles.statusBody}>{load.message}</p>
        <button
          type="button"
          className={styles.retry}
          onClick={() => setAttempt((value) => value + 1)}
        >
          Try again
        </button>
      </div>
    )
  }

  return (
    <BundleProvider catalog={load.catalog}>
      <BundleBuilderPage />
    </BundleProvider>
  )
}

function BundleBuilderPage() {
  const { catalog, totals, save, restoredFromSave, lastSavedAt } = useBundle()
  const { toasts, push, dismiss } = useToasts()

  // Tell a returning shopper why their previous configuration is already here.
  useEffect(() => {
    if (restoredFromSave) push('Welcome back — your saved system has been restored.')
  }, [restoredFromSave, push])

  const handleSave = useCallback(() => {
    if (save()) {
      push('System saved. It’ll be here when you come back.')
    } else {
      push('We couldn’t save your system — storage is unavailable in this browser.')
    }
  }, [save, push])

  // Checkout has nowhere to go in the prototype, so it confirms instead.
  const handleCheckout = useCallback(() => {
    push(`Checkout is a placeholder in this prototype — total ${formatMoney(totals.total)}.`)
  }, [push, totals.total])

  return (
    <div className={styles.page}>
      <h1 className={styles.pageTitle}>{catalog.copy.pageTitle}</h1>

      <main className={styles.layout}>
        <BuilderColumn />
        <ReviewPanel
          onCheckout={handleCheckout}
          onSave={handleSave}
          savedLabel={lastSavedAt ? 'Saved to this device' : null}
        />
      </main>

      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </div>
  )
}
