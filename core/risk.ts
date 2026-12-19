import { mean, quantile, sd } from './stats'
export function drawdowns(values: number[]) {
  let high = values[0],
    streak = 0,
    duration = 0
  const underwater = values.map((v) => {
    high = Math.max(high, v)
    streak = v < high ? streak + 1 : 0
    duration = Math.max(duration, streak)
    return v / high - 1
  })
  return { underwater, duration, maxDrawdown: Math.min(...underwater) }
}
export function risk(r: number[]) {
  const sample = r.length > 1,
    vol = sd(r),
    cut = quantile(r, 0.05)
  return {
    var95: sample ? -cut : null,
    parametric: sample ? 1.64485362695147 * vol - mean(r) : null,
    es95: sample ? -mean(r.filter((x) => x <= cut)) : null,
    volatility: sample ? vol * Math.sqrt(252) : null,
  }
}
