export const sum = (x: number[]) => x.reduce((a, b) => a + b, 0)
export const mean = (x: number[]) => sum(x) / x.length
export function covariance(x: number[], y: number[]) {
  if (x.length !== y.length || x.length < 2) return NaN
  const a = mean(x),
    b = mean(y)
  return sum(x.map((v, i) => (v - a) * (y[i] - b))) / (x.length - 1)
}
export const sd = (x: number[]) => Math.sqrt(covariance(x, x))
export const ratio = (x: number, y: number) =>
  Number.isFinite(x / y) && Math.abs(y) > 1e-12 ? x / y : null
export const correlation = (x: number[], y: number[]) => ratio(covariance(x, y), sd(x) * sd(y))
export const returns = (x: number[]) => x.slice(1).map((v, i) => v / x[i] - 1)
export function quantile(x: number[], p: number) {
  if (!x.length || p < 0 || p > 1) throw Error('Invalid quantile sample')
  const sorted = x.slice().sort((a, b) => a - b),
    h = (sorted.length - 1) * p,
    i = Math.floor(h)
  return sorted[i] + (h - i) * ((sorted[i + 1] ?? sorted[i]) - sorted[i])
}
