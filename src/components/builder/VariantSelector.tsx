import { useRef, type KeyboardEvent } from 'react'
import type { Product, Variant } from '../../data/types'
import styles from './VariantSelector.module.css'

interface VariantSelectorProps {
  product: Product
  variants: Variant[]
  activeVariantId: string
  onSelect: (variantId: string) => void
}

const NEXT_KEYS = new Set(['ArrowRight', 'ArrowDown'])
const PREVIOUS_KEYS = new Set(['ArrowLeft', 'ArrowUp'])

/**
 * Row of variant chips. Implemented as a real radio group: arrow keys move
 * between options with a roving tab index, so the whole group is one tab stop.
 *
 * Selecting a chip only changes which variant the card's stepper is bound to —
 * quantities of the other variants are untouched and keep their review rows.
 */
export function VariantSelector({
  product,
  variants,
  activeVariantId,
  onSelect,
}: VariantSelectorProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null
    if (NEXT_KEYS.has(event.key)) nextIndex = (index + 1) % variants.length
    else if (PREVIOUS_KEYS.has(event.key)) nextIndex = (index - 1 + variants.length) % variants.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = variants.length - 1
    if (nextIndex === null) return

    event.preventDefault()
    const variant = variants[nextIndex]
    if (!variant) return
    onSelect(variant.id)
    refs.current[nextIndex]?.focus()
  }

  const groupLabel = product.variantKind === 'capacity' ? 'Capacity' : 'Colour'

  return (
    <div
      className={styles.chips}
      data-kind={product.variantKind ?? 'color'}
      role="radiogroup"
      aria-label={`${groupLabel} — ${product.name}`}
    >
      {variants.map((variant, index) => {
        const isActive = variant.id === activeVariantId
        return (
          <button
            key={variant.id}
            ref={(node) => {
              refs.current[index] = node
            }}
            type="button"
            role="radio"
            aria-checked={isActive}
            tabIndex={isActive ? 0 : -1}
            className={styles.chip}
            data-active={isActive}
            onClick={() => onSelect(variant.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {variant.swatch && (
              <img className={styles.swatch} src={variant.swatch} alt="" aria-hidden="true" />
            )}
            <span className={styles.label}>{variant.label}</span>
          </button>
        )
      })}
    </div>
  )
}
