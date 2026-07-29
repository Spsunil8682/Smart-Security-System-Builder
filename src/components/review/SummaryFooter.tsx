import { useBundle } from '../../state/BundleContext'
import { fillAmount, formatMoney, monthlyInstalment } from '../../lib/money'
import styles from './SummaryFooter.module.css'

interface SummaryFooterProps {
  onCheckout: () => void
  onSave: () => void
  savedLabel: string | null
}

/**
 * Guarantee badge, financing line, totals, savings callout, Checkout and
 * "Save my system for later".
 */
export function SummaryFooter({ onCheckout, onSave, savedLabel }: SummaryFooterProps) {
  const { catalog, totals } = useBundle()
  const { copy, guarantee, financing } = catalog

  const monthly = monthlyInstalment(totals.total, financing.months)
  const hasSavings = totals.savings > 0
  const isEmpty = totals.itemCount === 0

  return (
    <div className={styles.footer}>
      <div className={styles.totals}>
        <div className={styles.topRow}>
          <img
            className={styles.badge}
            src={guarantee.image}
            alt={`${guarantee.title}. ${guarantee.body}`}
            width={78}
            height={78}
          />
          <div className={styles.amountsColumn}>
            {!isEmpty && (
              <span className={styles.financing}>{fillAmount(copy.financingLabel, monthly)}</span>
            )}
            <p className={styles.amounts}>
              {hasSavings && (
                <span className={styles.compare}>{formatMoney(totals.compareAtTotal)}</span>
              )}
              <span className={styles.total}>{formatMoney(totals.total)}</span>
            </p>
          </div>
        </div>

        <div className={styles.ctaBlock}>
          {hasSavings && (
            <p className={styles.savings}>{fillAmount(copy.savingsCallout, totals.savings)}</p>
          )}
          <button
            type="button"
            className={styles.checkout}
            onClick={onCheckout}
            disabled={isEmpty}
          >
            {copy.checkoutLabel}
          </button>
        </div>
      </div>

      <button type="button" className={styles.saveLink} onClick={onSave}>
        {copy.saveForLaterLabel}
      </button>
      {savedLabel && <span className={styles.savedNote}>{savedLabel}</span>}

      {/* Announces recalculated totals to screen readers without stealing focus. */}
      <p className="srOnly" aria-live="polite">
        {isEmpty
          ? copy.emptyReview
          : `System total ${formatMoney(totals.total)} for ${totals.itemCount} ${
              totals.itemCount === 1 ? 'item' : 'items'
            }${hasSavings ? `, saving ${formatMoney(totals.savings)}` : ''}.`}
      </p>
    </div>
  )
}
