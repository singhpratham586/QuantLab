import { mean, sd } from './stats'
export const rolling = (x: number[], n: number, fn: (a: number[]) => number = mean) =>
  x.map((_, i) => (i + 1 < n ? NaN : fn(x.slice(i + 1 - n, i + 1))))
export function ema(x: number[], n: number) {
  let m = x[0]
  return x.map((v) => (m += ((v - m) * 2) / (n + 1)))
}
export function rsi(x: number[], n: number) {
  return rolling(x, n + 1, (a) => {
    let g = 0,
      l = 0
    for (let j = 1; j < a.length; j++) {
      const d = a[j] - a[j - 1]
      if (d > 0) g += d
      else l -= d
    }
    return g + l > 0 ? (100 * g) / (g + l) : 50
  })
}
export function zscore(x: number[], n: number) {
  const mid = rolling(x, n),
    vol = rolling(x, n, sd)
  return x.map((v, i) => (vol[i] === 0 ? 0 : (v - mid[i]) / vol[i]))
}
