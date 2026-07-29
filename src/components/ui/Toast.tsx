import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckIcon } from './Icon'
import styles from './Toast.module.css'

interface ToastItem {
  id: number
  message: string
}

/**
 * Tiny transient-message queue. Used for the save confirmation and the checkout
 * placeholder — enough feedback to prove the action fired without a modal.
 */
export function useToasts() {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(0)
  const timers = useRef<number[]>([])

  const push = useCallback((message: string) => {
    const id = (nextId.current += 1)
    setToasts((current) => [...current, { id, message }])
    const timer = window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, 3200)
    timers.current.push(timer)
  }, [])

  useEffect(() => () => timers.current.forEach(window.clearTimeout), [])

  return { toasts, push }
}

export function ToastViewport({ toasts }: { toasts: ToastItem[] }) {
  return (
    <div className={styles.wrap} role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={styles.toast}>
          <span className={styles.icon}>
            <CheckIcon />
          </span>
          {toast.message}
        </div>
      ))}
    </div>
  )
}
