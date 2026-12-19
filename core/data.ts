export type Bar = {
  date: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}
export type Series = {
  symbol: string
  source: string
  adjustment: 'synthetic' | 'adjusted' | 'unadjusted'
  bars: Bar[]
  duplicates: number
  gaps: number
  version: string
}
export const columns = ['date', 'open', 'high', 'low', 'close', 'volume'] as const
export function fingerprint(value: unknown) {
  let id = 2166136261
  const stable = JSON.stringify(value, (_, item) =>
    item && typeof item === 'object' && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : item,
  )
  for (const char of stable) id = Math.imul(id ^ char.charCodeAt(0), 16777619)
  return (id >>> 0).toString(16).padStart(8, '0')
}
export function iso(value: string) {
  if (
    !/^\d{4}-\d\d-\d\d$/.test(value) ||
    !Number.isFinite(Date.parse(value)) ||
    new Date(value).toISOString().slice(0, 10) !== value
  )
    throw Error('Use valid YYYY-MM-DD dates.')
  return value
}
