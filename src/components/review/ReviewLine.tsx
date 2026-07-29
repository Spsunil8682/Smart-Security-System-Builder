import type { BundleLine } from '../../state/selectors'
import { useBundle } from '../../state/BundleContext'
import { QuantityStepper } from '../ui/QuantityStepper'
import { Price } from '../ui/Price'
import styles from './ReviewLine.module.css'

interface StaticLineProps {
  icon: string
  name: string
  price: number
  compareAtPrice?: number | null
  freeLabel: string
}

/**
 * A non-configurable row — used for the shipping line, which is part of the
 * system summary but has no quantity of its own.
 */
export function StaticReviewLine({
  icon,
  name,
  price,
  compareAtPrice,
  freeLabel,
}: StaticLineProps) {
  return (
    <li className={styles.line} data-layout="item">
      <div className={styles.main}>
        <img className={styles.thumb} data-kind="icon" src={icon} alt="" aria-hidden="true" />
        <div className={styles.names}>
          <span className={styles.name}>{name}</span>
        </div>
      </div>
      <Price
        variant="line"
        price={price}
        compareAtPrice={compareAtPrice}
        freeLabel={freeLabel}
      />
    </li>
  )
}

/** Renders a name with one highlighted word, e.g. "Cam **Unlimited**". */
function renderName(name: string, highlight?: string) {
  if (!highlight || !name.includes(highlight)) return name
  const [before, ...rest] = name.split(highlight)
  return (
    <>
      {before}
      <span className={styles.highlight}>{highlight}</span>
      {rest.join(highlight)}
    </>
  )
}

/**
 * One selected product-variant row. Its stepper writes to the same state as the
 * builder card's, so the two are always in sync — there is no second source of
 * truth to reconcile.
 */
export function ReviewLine({ line }: { line: BundleLine }) {
  const { catalog, increment } = useBundle()
  const { product, variant, quantity } = line

  const isPlan = product.category === 'plan'
  const variantSuffix = variant ? `, ${variant.label}` : ''
  const nameSuffix =
    line.showVariantLabel && variant && product.variantKind === 'capacity'
      ? ` (${variant.label})`
      : ''

  return (
    <li className={styles.line} data-layout={isPlan ? 'plan' : 'item'}>
      <div className={styles.main}>
        {isPlan ? (
          <img className={styles.planIcon} src={product.media.src} alt="" aria-hidden="true" />
        ) : (
          <img
            className={styles.thumb}
            data-kind={product.media.kind}
            src={product.media.src}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
          />
        )}

        <div className={styles.names}>
          <span className={styles.name} data-emphasis={isPlan ? 'plan' : undefined}>
            {renderName(product.name, product.nameHighlight)}
            {nameSuffix}
          </span>
          {/* Colour variants only get a label once the same product has 2+ rows,
              so a single-variant system reads exactly like the design. */}
          {line.showVariantLabel && variant && product.variantKind !== 'capacity' && (
            <span className={styles.variantLabel}>{variant.label}</span>
          )}
        </div>

        {/* Plans are a single choice, so they show no quantity control. */}
        {!isPlan && (
          <QuantityStepper
            variant="line"
            label={`${product.name}${variantSuffix}`}
            quantity={quantity}
            disabled={product.locked === true}
            onDelta={(delta) => increment(product.id, variant?.id ?? null, delta)}
          />
        )}
      </div>

      <Price
        variant="line"
        price={line.lineTotal}
        compareAtPrice={line.unitCompareAtPrice == null ? null : line.lineCompareAtTotal}
        suffix={product.priceSuffix}
        freeLabel={catalog.copy.freeLabel}
      />
    </li>
  )
}
