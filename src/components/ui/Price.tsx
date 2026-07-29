import { formatMoney } from '../../lib/money'
import styles from './Price.module.css'

interface PriceProps {
  /** Active price in cents. Zero renders as the free label instead of "$0.00". */
  price: number
  /** Struck-through pre-discount price in cents; omitted when there's no discount. */
  compareAtPrice?: number | null
  suffix?: string
  variant: 'card' | 'line'
  freeLabel: string
}

export function Price({ price, compareAtPrice, suffix, variant, freeLabel }: PriceProps) {
  const isFree = price === 0
  const showCompare = compareAtPrice != null && compareAtPrice > price

  return (
    <div className={`${styles.prices} ${styles[variant]}`}>
      {showCompare && (
        <span className={styles.compare}>
          {formatMoney(compareAtPrice)}
          {suffix}
        </span>
      )}
      <span className={`${styles.active} ${isFree ? styles.free : ''}`}>
        {isFree ? freeLabel : `${formatMoney(price)}${suffix ?? ''}`}
      </span>
      {showCompare && (
        <span className="srOnly">
          {`Was ${formatMoney(compareAtPrice)}${suffix ?? ''}, now ${
            isFree ? freeLabel : `${formatMoney(price)}${suffix ?? ''}`
          }`}
        </span>
      )}
    </div>
  )
}
