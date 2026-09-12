const ariaryFormatter = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'MGA',
  maximumFractionDigits: 0,
})

export function formatAriary(value: number): string {
  return ariaryFormatter.format(value)
}
