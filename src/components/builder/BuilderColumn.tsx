import { useCallback, useRef } from 'react'
import { useBundle } from '../../state/BundleContext'
import { StepSection } from './StepSection'
import styles from './BuilderColumn.module.css'

/** The 4-step accordion. Exactly one step is expanded at a time. */
export function BuilderColumn() {
  const { catalog, openStep } = useBundle()
  const containerRef = useRef<HTMLDivElement>(null)

  // Advancing scrolls the newly opened step into view: on a tall page the next
  // header would otherwise open below the fold.
  const handleAdvance = useCallback(
    (nextStepId: string) => {
      openStep(nextStepId)
      requestAnimationFrame(() => {
        const target = containerRef.current?.querySelector(`[data-step="${nextStepId}"]`)
        if (!(target instanceof HTMLElement)) return
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        target.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start',
        })
      })
    },
    [openStep],
  )

  return (
    <div className={styles.column} ref={containerRef}>
      {catalog.steps.map((step, index) => (
        <StepSection
          key={step.id}
          step={step}
          index={index}
          total={catalog.steps.length}
          nextStepId={catalog.steps[index + 1]?.id ?? null}
          onAdvance={handleAdvance}
        />
      ))}
    </div>
  )
}
