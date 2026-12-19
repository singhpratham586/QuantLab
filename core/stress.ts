import { Run } from './engine'
import { random } from './random'
import { returns, mean, sd } from './stats'
export function paths(r: Run, n = 80, h = 63) {
  const u = random(321),
    x = returns(r.equity)
  return Array.from({ length: n }, () => {
    const a = [r.equity.at(-1)!]
    for (let i = 0; i < h; i++) a.push(a[i] * (1 + x[Math.floor(u() * x.length)]))
    return a
  })
}
export function stress(r: Run) {
  const end = r.history.at(-1)!,
    x = returns(r.bars.map((b) => b.close))
  return [
    ['Market −10%', -end.value * 0.1],
    ['Two negative daily σ', -2 * sd(x) * end.value],
    ['Exit spread +100 bp', -end.value * 0.005],
    ['Double modeled costs', -r.m.cost],
    ['Average daily move', mean(x) * end.value],
  ] as const
}
