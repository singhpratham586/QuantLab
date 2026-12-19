import { test } from 'node:test'
import assert from 'node:assert/strict'
import { samples } from '../core/samples'
import { aligned, optimize, objectives } from '../core/portfolio'
import { sum } from '../core/stats'
import { run } from '../core/engine'
import { defaults } from '../core/config'
import { model } from '../core/model'
import { search } from '../core/search'
import { rebalance } from '../core/rebalance'
test('feasible frontier', () => {
  const { prices } = aligned(samples.slice(0, 3))
  assert.throws(() => optimize(prices, 0.3, objectives[1]))
  for (const m of objectives) {
    const { best, frontier } = optimize(prices, 0.5, m)
    assert.ok(Math.abs(sum(best.w) - 1) < 1e-10 && Math.max(...best.w) <= 0.5)
    assert.ok(frontier.every((p, i) => !i || p.ret > frontier[i - 1].ret))
  }
  assert.ok(rebalance(prices, [1, 0, 0], 10).total < rebalance(prices, [1, 0, 0], 0).total)
})
test('mutating test bars cannot change fit or validation', () => {
  const r = run(defaults, samples)
  const changed = [
    { ...samples[0], bars: r.bars.map((b, i) => (i < 450 ? b : { ...b, close: b.close * 2 })) },
  ]
  const t = run(defaults, changed)
  for (const flag of [false, true]) {
    const mask = [true, true, true, false, false]
    assert.deepEqual(model(r, samples, flag, mask).weights, model(t, changed, flag, mask).weights)
  }
  assert.deepEqual(search(r, samples).validation, search(t, changed).validation)
})
