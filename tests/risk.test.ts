import { test } from 'node:test'
import assert from 'node:assert/strict'
import { metrics } from '../core/metrics'
import { risk } from '../core/risk'
test('benchmark against itself and measure time below peak', () => {
  const x = [100, 120, 90, 100, 120]
  const m = metrics(x, x, [])
  assert.equal(m.duration, 2)
  assert.equal(m.maxDrawdown, -0.25)
  assert.equal(m.beta, 1)
  assert.equal(m.alpha, 0)
  assert.equal(m.profitFactor, null)
  assert.equal(m.winRate, null)
  assert.equal(m.es95, 0.25)
})
test('handle absent variance', () => {
  const m = metrics([1, 1, 1], [2, 2, 2], [])
  assert.equal(m.sharpe, null)
  assert.equal(m.calmar, null)
  assert.equal(m.beta, null)
  assert.equal(risk([0]).volatility, null)
})
