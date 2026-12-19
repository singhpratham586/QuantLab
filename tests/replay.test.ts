import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defaults } from '../core/config'
import { run } from '../core/engine'
import { normalize } from '../core/normalize'
import { samples } from '../core/samples'
const s = normalize(
  'X',
  'test',
  'adjusted',
  [10, 20, 30, 25, 60].map((open, i) => ({
    date: '2024-01-0' + (i + 1),
    open,
    high: open + 1,
    low: open,
    close: open + 1,
    volume: 10,
  })),
)
const c = { ...defaults, symbol: 'X', capital: 100, size: 100, spread: 0, fee: 0, slippage: 0 }
test('execute signals one open later, never at observed closes', () => {
  const a = run(c, [s], [1, 1, 0, 0, 1])
  assert.deepEqual(a.equity, [100, 105, 155, 125, 125])
  assert.equal(a.m.total, 0.25)
  assert.equal(a.m.count, 1)
  assert.deepEqual(run({ ...c, delay: 2 }, [s], [1, 1, 0, 0, 1]).equity, [100, 100, 103, 88, 190])
})
test('reject unaffordable entries; account for extreme costs', () => {
  const r = run({ ...c, capital: 1 }, [s], [1, 1, 0, 0, 0])
  assert.equal(r.orders[0].status, 'Rejected')
  assert.equal(r.m.sharpe, null)
  const z = run({ ...c, fee: 1000, slippage: 1000, spread: 1000 }, [s], [1, 0, 0, 0, 0])
  assert.ok(z.m.cost > 0)
  assert.ok(z.history.every((x) => x.cash >= 0))
})
test('every result repeats exactly', () =>
  assert.deepEqual(run(defaults, samples), run(defaults, samples)))
