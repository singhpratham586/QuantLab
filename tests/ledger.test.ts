import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Ledger } from '../core/ledger'
import { execute } from '../core/execution'
import { defaults } from '../core/config'
test('cost basis and realized P&L include fees', () => {
  const b = new Ledger(1000),
    c = { ...defaults, fee: 100, slippage: 0, spread: 0 }
  execute(b, 1, 'X', 'd1', 'Buy', 5, 100, c)
  assert.equal(b.cash, 495)
  assert.equal(b.mark(102).unrealized, 5)
  execute(b, 2, 'X', 'd2', 'Sell', 3, 120, c)
  assert.ok(Math.abs(b.realized - 53.4) < 1e-8)
  assert.equal(b.mark(110).equity, 1071.4)
  for (const [id, n] of [
    [2, 1],
    [3, 3],
    [4, 0],
  ])
    assert.throws(() => execute(b, id, 'X', 'd3', 'Sell', n, 120, c))
  assert.throws(() => execute(b, 6, 'X', 'd3', 'Buy', 99, 120, c))
  assert.equal(b.qty, 2)
})
