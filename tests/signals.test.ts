import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rules } from '../core/strategies'
import { defaults, names, validate } from '../core/config'
import { samples } from '../core/samples'
import { ema, rsi, rolling } from '../core/features'
test('indicator values and bounds', () => {
  assert.deepEqual(ema([1, 4], 2), [1, 3])
  assert.deepEqual(rolling([1, 2, 3], 2), [NaN, 1.5, 2.5])
  assert.equal(rsi([1, 2, 3, 2], 3)[3], 200 / 3)
  assert.throws(() => validate({ ...defaults, fast: 36 }))
  assert.throws(() => validate({ ...defaults, delay: 0 }))
})
for (const strategy of names)
  test(strategy + ' never changes prior signals', () => {
    const [x, y] = samples.map((s) => s.bars.map((b) => b.close))
    const rule = rules[strategy]
    assert.deepEqual(
      rule(x, defaults, y).slice(0, 137),
      rule(x.slice(0, 137), defaults, y.slice(0, 137)),
    )
  })
