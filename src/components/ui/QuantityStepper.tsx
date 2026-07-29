import { MAX_QUANTITY } from '../../state/bundleReducer'
import { MinusIcon, PlusIcon } from './Icon'
import styles from './QuantityStepper.module.css'

interface QuantityStepperProps {
  /** Accessible name of the thing being counted, e.g. "Wyze Cam v4, White". */
  label: string
  quantity: number
  /**
   * Applies a *relative* change. Deliberately not an absolute value: two clicks
   * batched into one React render would both read the same stale quantity and
   * collapse into a single increment.
   */
  onDelta: (delta: number) => void
  /** `card` = builder card (80px, centred). `line` = review row (72px, spread). */
  variant: 'card' | 'line'
  min?: number
  max?: number
  /** Required items: both buttons render in the disabled style from the design. */
  disabled?: boolean
}

export function QuantityStepper({
  label,
  quantity,
  onDelta,
  variant,
  min = 0,
  max = MAX_QUANTITY,
  disabled = false,
}: QuantityStepperProps) {
  const canDecrement = !disabled && quantity > min
  const canIncrement = !disabled && quantity < max

  return (
    <div className={`${styles.stepper} ${styles[variant]}`}>
      <button
        type="button"
        className={`${styles.button} ${styles.decrement}`}
        onClick={() => onDelta(-1)}
        disabled={!canDecrement}
        aria-label={`Remove one ${label}`}
      >
        <MinusIcon />
      </button>
      {/*
        The value is announced through each button's accessible name and the
        panel's live region, so it stays plain text here rather than a spinbutton.
      */}
      <span className={styles.value} aria-hidden="true">
        {quantity}
      </span>
      <span className="srOnly">{`${label}: quantity ${quantity}`}</span>
      <button
        type="button"
        className={`${styles.button} ${styles.increment}`}
        onClick={() => onDelta(1)}
        disabled={!canIncrement}
        aria-label={`Add one ${label}`}
      >
        <PlusIcon />
      </button>
    </div>
  )
}
