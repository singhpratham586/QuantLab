import { Run, run } from './engine'
import { Series } from './data'
import { split } from './periods'
import { random } from './random'
export function search(r: Run, data: Series[], sample = false) {
  const a = [4, 8, 12, 16],
    b = [20, 30, 40, 50],
    rng = random(319)
  const [train, test] = split(r.bars.length)
  const configs = a.flatMap((fast) =>
    b.map((slow) => ({ ...r.c, strategy: 'MA Crossover' as const, fast, slow })),
  )
  const grid = configs.filter(() => !sample || rng() > 0.35)
  const evaluate = (start: number, end: number) => {
    if (end - start <= r.c.delay + 1) throw Error('Too few bars for this execution delay.')
    const candidates = grid.map((c) => {
      const fit = run({ ...c, end: r.bars[start - 1].date }, data)
      return { c, total: fit.m.total, score: fit.m.sharpe }
    })
    const best = candidates.filter((x) => x.score !== null).sort((x, y) => y.score! - x.score!)[0]
    if (!best) return { candidates, best: null, total: null }
    const full = run({ ...best.c, end: r.bars[end - 1].date }, data)
    const targets = full.history.slice(start - 1).map((p) => p.target)
    const result = run(
      { ...best.c, start: r.bars[start - 1].date, end: r.bars[end - 1].date },
      data,
      targets,
    )
    return { candidates, best, total: result.m.total }
  }
  return { a, b, validation: evaluate(train, test), holdout: evaluate(test, r.bars.length) }
}
