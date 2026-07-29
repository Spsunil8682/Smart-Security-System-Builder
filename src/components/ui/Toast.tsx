import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckIcon } from './Icon'
import styles from './Toast.module.css'

const DISMISS_AFTER_MS = 3200

interface ToastItem {
  id: number
  message: string
}

/**
 * Tiny transient-message queue. Used for the save confirmation, the restore
 * notice and the checkout placeholder — enough feedback to prove the action
 * fired without a modal.
 */
export function useToasts() {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(0)

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const push = useCallback((message: string) => {
    // The id is generated outside the updater to keep the updater pure — React
    // may invoke it more than once for the same update.
    const id = (nextId.current += 1)
    setToasts((current) => [
      // Re-announcing a message restarts its countdown instead of stacking a
      // duplicate, so a double-invoked effect can't show the same toast twice.
      ...current.filter((toast) => toast.message !== message),
      { id, message },
    ])
  }, [])

  return { toasts, push, dismiss }
}

interface ToastViewportProps {
  toasts: ToastItem[]
  onDismiss: (id: number) => void
}

export function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  return (
    <div className={styles.wrap} role="status" aria-live="polite">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  )
}

function Toast({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  /*
   * Each toast owns its dismissal timer. Keeping it here — rather than starting
   * it in `push` and clearing every timer from one unmount effect — means that
   * whenever React re-runs effects (StrictMode's double invoke, a remount) the
   * countdown is re-armed rather than cancelled, so a toast can never get stuck
   * on screen with a dead timer.
   */
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(toast.id), DISMISS_AFTER_MS)
    return () => window.clearTimeout(timer)
  }, [toast.id, onDismiss])

  return (
    <div className={styles.toast}>
      <span className={styles.icon}>
        <CheckIcon />
      </span>
      {toast.message}
    </div>
  )
}
