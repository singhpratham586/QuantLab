import { Run } from './engine'
import { Series } from './data'
export function report(r: Run, data: Series[]) {
  return {
    purpose: 'Simulation only. No live execution.',
    assumptions: [
      'Daily closes trigger orders at later opens. No borrowing. Annualization uses 252 sessions and zero cash yield.',
      'Full fills, fixed costs, no liquidity constraint or terminal liquidation. Unadjusted bars omit dividends and splits.',
      'Sample assets were selected for illustration. No point-in-time universe. Repeated testing can overfit.',
      'Synthetic data are not historical prices. Missing weekdays may include holidays.',
    ],
    datasets: data.filter((s) => r.versions.includes(s.version)),
    ...r,
  }
}
export function download(filename: string, text: string, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.download = filename
  a.href = url
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
