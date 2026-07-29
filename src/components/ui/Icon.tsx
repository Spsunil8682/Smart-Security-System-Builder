/**
 * The four control glyphs from the Figma component set (12/minus, 12/add,
 * 12/carrot-up, 12/carrot-down), inlined so controls never wait on a network
 * request and can inherit `currentColor`.
 */

interface IconProps {
  className?: string
}

export function MinusIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width="8"
      height="2"
      viewBox="0 0 8 2"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M0 0h8v2H0z" fill="currentColor" />
    </svg>
  )
}

export function PlusIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width="8"
      height="8"
      viewBox="0 0 8 8"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3 0h2v3h3v2H5v3H3V5H0V3h3z" fill="currentColor" />
    </svg>
  )
}

export function ChevronIcon({ className, direction }: IconProps & { direction: 'up' | 'down' }) {
  return (
    <svg
      className={className}
      width="12"
      height="12"
      viewBox="0 0 12 12"
      aria-hidden="true"
      focusable="false"
      style={{ transform: direction === 'up' ? 'rotate(180deg)' : undefined }}
    >
      <path
        d="M2.5 4.5 6 8l3.5-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width="12"
      height="12"
      viewBox="0 0 12 12"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M2 6.5 4.6 9 10 3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
