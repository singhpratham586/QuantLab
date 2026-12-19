import { Run } from './engine'
import { returns, mean, sd, ratio } from './stats'
export function months(run: Run) {
  const data: Record<string, number> = {}
  run.history.forEach((p, i) => {
    const month = p.date.slice(0, 7)
    data[month] = ((1 + (data[month] ?? 0)) * p.equity) / (run.equity[i - 1] ?? p.equity) - 1
  })
  return data
}
export function rollingSharpe(run: Run, n = 30) {
  const x = returns(run.equity)
  return x.slice(n - 1).map((_, i) => {
    const a = x.slice(i, i + n)
    return ratio(mean(a) * Math.sqrt(252), sd(a))
  })
}
export function split(n: number) {
  if (n < 60) throw Error('Use at least 60 sessions for chronological validation.')
  return [Math.floor(n * 0.6), Math.floor(n * 0.8)]
}
