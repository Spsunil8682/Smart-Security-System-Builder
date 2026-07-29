import { useId } from 'react'
import type { Step } from '../../data/types'
import { useBundle } from '../../state/BundleContext'
import { selectedCountForStep } from '../../state/selectors'
import { ChevronIcon } from '../ui/Icon'
import { ProductCard } from './ProductCard'
import styles from './StepSection.module.css'

interface StepSectionProps {
  step: Step
  index: number
  total: number
  onAdvance: (nextStepId: string) => void
  nextStepId: string | null
}

export function StepSection({ step, index, total, onAdvance, nextStepId }: StepSectionProps) {
  const { catalog, state, toggleStep } = useBundle()
  const baseId = useId()
  const triggerId = `${baseId}-trigger`
  const panelId = `${baseId}-panel`

  const isOpen = state.openStepId === step.id
  const selectedCount = selectedCountForStep(catalog, state, step.id)

  return (
    <section className={styles.step} data-open={isOpen} data-step={step.id}>
      <p className={styles.eyebrow}>{`Step ${index + 1} of ${total}`}</p>

      <div className={styles.inner}>
        {/* Heading-wrapped button: the ARIA accordion pattern. */}
        <h2 className={styles.heading}>
          <button
            id={triggerId}
            type="button"
            className={styles.trigger}
            aria-expanded={isOpen}
            aria-controls={panelId}
            onClick={() => toggleStep(step.id)}
          >
            <span className={styles.titleGroup}>
              <img className={styles.stepIcon} src={step.icon} alt="" aria-hidden="true" />
              <span className={styles.title}>{step.title}</span>
            </span>
            <span className={styles.state} data-open={isOpen}>
              {isOpen && (
                <span className={styles.count}>
                  {selectedCount} selected
                  <span className="srOnly"> in this step</span>
                </span>
              )}
              <ChevronIcon direction={isOpen ? 'up' : 'down'} />
            </span>
          </button>
        </h2>

        {isOpen && (
          <div className={styles.body} id={panelId} role="region" aria-labelledby={triggerId}>
            {/* A single-choice step is a radio group: one option is always selected. */}
            <div
              className={styles.grid}
              role={step.selectionMode === 'single' ? 'radiogroup' : undefined}
              aria-label={step.selectionMode === 'single' ? step.title : undefined}
            >
              {step.products.map((product) => (
                <ProductCard key={product.id} product={product} step={step} />
              ))}
            </div>
            {step.nextLabel && nextStepId && (
              <button
                type="button"
                className={styles.next}
                onClick={() => onAdvance(nextStepId)}
              >
                {step.nextLabel}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Collapsed steps keep their panel id resolvable for aria-controls. */}
      {!isOpen && <div id={panelId} hidden />}
    </section>
  )
}
