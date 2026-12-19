import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseCsv, toCsv } from '../core/csv'
import { generate, samples } from '../core/samples'
const csv = (s: string) =>
  parseCsv('date,open,high,low,close,volume\n2024-03-08,1,2,1,2,0\n' + s, 'XYZ', 'adjusted')
test('data validation', () => {
  for (const r of [
    '',
    '2024-02-31,1,2,1,2,1',
    '2024-03-11,1,2,1,3,0',
    '2024-03-11,1,2,1,1,-1',
    '2024-03-11,1,2,1,1,',
  ])
    assert.throws(() => csv(r))
})
test('last duplicate wins and weekends are excluded', () => {
  const s = csv('2024-03-12,1,1,1,1,1\n2024-03-08,1,2,1,1,7')
  assert.equal(s.gaps, 1)
  assert.equal(s.duplicates, 1)
  assert.equal(s.bars[0].volume, 7)
})
test('deterministic generation and round trip', () => {
  const s = samples[0]
  assert.deepEqual(generate('SPY'), s)
  assert.deepEqual(parseCsv(toCsv(s), 'SPY', 'adjusted').bars, s.bars)
})
