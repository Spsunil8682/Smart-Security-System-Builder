/** Money helpers. Amounts are integer cents everywhere; formatting happens at the edge. */

const formatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** 2798 -> "$27.98" */
export function formatMoney(cents: number): string {
  return formatter.format(cents / 100)
}

/** Replaces the `{amount}` placeholder used by the copy strings in the catalog. */
export function fillAmount(template: string, cents: number): string {
  return template.replace('{amount}', formatMoney(cents))
}

/** Rounds up so the advertised monthly instalment never under-quotes the total. */
export function monthlyInstalment(totalCents: number, months: number): number {
  if (months <= 0) return totalCents
  return Math.ceil(totalCents / months)
}
