import type { CSSProperties } from 'react'
import type { Product, Step } from '../../data/types'
import { useBundle } from '../../state/BundleContext'
import { activeVariantOf, quantityOf, unitCompareAtOf, unitPriceOf } from '../../state/selectors'
import { QuantityStepper } from '../ui/QuantityStepper'
import { Price } from '../ui/Price'
import { CheckIcon } from '../ui/Icon'
import { VariantSelector } from './VariantSelector'
import styles from './ProductCard.module.css'

interface ProductCardProps {
  product: Product
  step: Step
}

/** Splits the name so a highlighted word (e.g. "Unlimited") can be tinted. */
function renderName(product: Product) {
  if (!product.nameHighlight || !product.name.includes(product.nameHighlight)) return product.name
  const [before, ...rest] = product.name.split(product.nameHighlight)
  return (
    <>
      {before}
      <span className={styles.titleHighlight}>{product.nameHighlight}</span>
      {rest.join(product.nameHighlight)}
    </>
  )
}

export function ProductCard({ product, step }: ProductCardProps) {
  const { catalog, state, increment, selectVariant, selectOnly } = useBundle()

  const variants = product.variants ?? []
  const activeVariant = activeVariantOf(product, state)
  const activeVariantId = activeVariant?.id ?? null

  const isSingleSelect = step.selectionMode === 'single'
  const isLocked = product.locked === true

  // The stepper is bound to the *active* variant only — other variants keep their
  // own counts, which is what makes them independent review rows.
  const quantity = isLocked
    ? (product.lockedQuantity ?? 1)
    : quantityOf(state, product.id, activeVariantId)

  const unitPrice = unitPriceOf(product, activeVariant)
  const unitCompareAt = unitCompareAtOf(product, activeVariant)

  const isSelected = quantity > 0
  const variantSuffix = activeVariant ? `, ${activeVariant.label}` : ''

  const mediaStyle = {
    '--media-w': `${product.media.width}px`,
    '--media-h': `${product.media.height}px`,
  } as CSSProperties

  return (
    <article
      className={styles.card}
      data-selected={isSelected}
      data-media={product.media.height === product.media.width ? 'square' : 'portrait'}
      style={mediaStyle}
      aria-label={product.name}
    >
      <div className={styles.media} data-kind={product.media.kind}>
        <img
          className={styles.mediaImage}
          src={product.media.src}
          alt={product.name}
          width={product.media.width}
          height={product.media.height}
          loading="lazy"
          decoding="async"
        />
        {product.badge && <span className={styles.badge}>{product.badge}</span>}
      </div>

      <div className={styles.body}>
        <div className={styles.text}>
          <h3 className={styles.title}>{renderName(product)}</h3>
          <p className={styles.description}>
            {product.description}{' '}
            {product.learnMoreUrl && (
              <a
                className={styles.learnMore}
                href={product.learnMoreUrl}
                onClick={(event) => event.preventDefault()}
              >
                Learn More
              </a>
            )}
          </p>
          {isLocked && product.lockedNote && (
            <span className={styles.lockedNote}>{product.lockedNote}</span>
          )}
        </div>

        {variants.length > 0 && activeVariantId && (
          <VariantSelector
            product={product}
            variants={variants}
            activeVariantId={activeVariantId}
            onSelect={(variantId) => selectVariant(product.id, variantId)}
          />
        )}

        <div className={styles.footer}>
          {isSingleSelect ? (
            <button
              type="button"
              className={styles.selectButton}
              data-selected={isSelected}
              role="radio"
              aria-checked={isSelected}
              onClick={() => selectOnly(step.id, product.id)}
            >
              {isSelected && <CheckIcon />}
              {isSelected ? 'Selected' : 'Select plan'}
            </button>
          ) : (
            <QuantityStepper
              variant="card"
              label={`${product.name}${variantSuffix}`}
              quantity={quantity}
              disabled={isLocked}
              onDelta={(delta) => increment(product.id, activeVariantId, delta)}
            />
          )}
          <div className={styles.footerPrice}>
            <Price
              variant="card"
              price={unitPrice}
              compareAtPrice={unitCompareAt}
              suffix={product.priceSuffix}
              freeLabel={catalog.copy.freeLabel}
            />
          </div>
        </div>
      </div>
    </article>
  )
}
