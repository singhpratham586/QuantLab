import { Series } from './data'
import { covariance, mean, ratio, returns, sum } from './stats'
export const dot = (x: number[], y: number[]) => sum(x.map((v, i) => v * y[i]))
export function aligned(data: Series[]) {
  const rows = data.map((s) => new Map(s.bars.map((b) => [b.date, b.close])))
  const dates = data[0].bars.map((b) => b.date).filter((d) => rows.every((m) => m.has(d)))
  if (dates.length < 4) throw Error('Need at least four common dates.')
  return { dates, prices: rows.map((m) => dates.map((d) => m.get(d)!)) }
}
export const objectives = [
  'Equal weight',
  'Minimum variance',
  'Maximum Sharpe',
  'Mean–variance',
  'Risk parity',
] as const
export function optimize(prices: number[][], cap: number, method: string) {
  if (prices.length !== 3 || cap < 1 / 3 || cap > 1 || !Number.isFinite(cap))
    throw Error('Select three assets and a feasible weight cap.')
  const x = prices.map(returns),
    mu = x.map((a) => mean(a) * 252),
    cov = x.map((a) => x.map((b) => covariance(a, b) * 252))
  function point(w: number[]) {
    const marginal = cov.map((row) => dot(row, w)),
      variance = dot(w, marginal)
    if (!Number.isFinite(variance) || variance < -1e-12) throw Error('Check the covariance sample.')
    const vol = Math.sqrt(Math.max(0, variance)),
      ret = dot(w, mu),
      sharpe = ratio(ret, vol)
    const parity = sum(w.map((v, i) => (v * marginal[i] - variance / 3) ** 2))
    const score = [0, -variance, sharpe ?? -Infinity, ret - 2 * variance, -parity][
      objectives.indexOf(method as (typeof objectives)[number])
    ]
    return { w, vol, ret, sharpe, score }
  }
  const equal = point([1 / 3, 1 / 3, 1 / 3]),
    points = [equal]
  for (let i = 0; i <= 50; i++)
    for (let j = 0; j <= 50 - i; j++) {
      const w = [i, j, 50 - i - j].map((x) => x / 50)
      if (Math.max(...w) <= cap) points.push(point(w))
    }
  const best = points.reduce((a, b) => (b.score > a.score ? b : a))
  if (!Number.isFinite(best.score)) throw Error('Undefined objective. Check for constant prices.')
  const ordered = points.slice().sort((a, b) => a.vol - b.vol || b.ret - a.ret)
  let peak = -Infinity
  const frontier = ordered.filter((p) => {
    if (p.ret <= peak) return false
    peak = p.ret
    return true
  })
  return { best, equal, frontier, points }
}
