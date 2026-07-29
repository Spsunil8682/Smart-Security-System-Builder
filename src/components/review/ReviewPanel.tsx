import { useBundle } from '../../state/BundleContext'
import { ReviewLine, StaticReviewLine } from './ReviewLine'
import { SummaryFooter } from './SummaryFooter'
import styles from './ReviewPanel.module.css'

interface ReviewPanelProps {
  onCheckout: () => void
  onSave: () => void
  savedLabel: string | null
}

/**
 * "Your security system" — a live projection of state. It owns no selection
 * data of its own, which is why it can never drift out of sync with the builder.
 */
export function ReviewPanel({ onCheckout, onSave, savedLabel }: ReviewPanelProps) {
  const { catalog, groups, totals } = useBundle()
  const { copy, shipping } = catalog
  const isEmpty = totals.itemCount === 0

  return (
    <aside className={styles.panel} aria-label={copy.reviewTitle}>
      <p className={styles.eyebrow}>{copy.reviewEyebrow}</p>

      <div className={styles.inner}>
        <header className={styles.intro}>
          <h2 className={styles.title}>{copy.reviewTitle}</h2>
          <p className={styles.subtitle}>{copy.reviewSubtitle}</p>
        </header>

        <div className={styles.groups}>
          {isEmpty && <p className={styles.empty}>{copy.emptyReview}</p>}

          {groups.map((group) => (
            <section className={styles.group} key={group.id}>
              <h3 className={styles.groupLabel}>{group.label}</h3>
              <ul className={styles.lines}>
                {group.lines.map((line) => (
                  <ReviewLine key={line.key} line={line} />
                ))}
              </ul>
            </section>
          ))}

          {/* Shipping sits below the item groups, outside the totals maths. */}
          {!isEmpty && (
            <section className={styles.group}>
              <h3 className="srOnly">Shipping</h3>
              <ul className={styles.lines}>
                <StaticReviewLine
                  icon={shipping.icon}
                  name={shipping.name}
                  price={shipping.price}
                  compareAtPrice={shipping.compareAtPrice}
                  freeLabel={copy.freeLabel}
                />
              </ul>
            </section>
          )}
        </div>

        <SummaryFooter onCheckout={onCheckout} onSave={onSave} savedLabel={savedLabel} />
      </div>
    </aside>
  )
}
