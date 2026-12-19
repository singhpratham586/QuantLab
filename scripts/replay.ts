import { readFileSync } from 'node:fs'
import { run } from '../core/engine'
import { defaults } from '../core/config'
import { Series } from '../core/data'
import { normalize } from '../core/normalize'
import { samples } from '../core/samples'
import { report } from '../core/report'
import { search } from '../core/search'
import { optimize, aligned } from '../core/portfolio'

try {
  const input = JSON.parse(readFileSync(0, 'utf8'))
  const data: Series[] = input.datasets?.length
    ? input.datasets.map((s: Series) => normalize(s.symbol, s.source, s.adjustment, s.bars))
    : samples
  const result = run({ ...defaults, symbol: data[0].symbol, ...input.c }, data)
  if (input.id && input.id !== result.id) throw Error('Replay identifier mismatch.')
  let output: unknown = report(result, data)
  if (input.task === 'search') output = search(result, data)
  if (input.task === 'optimize') {
    const { prices } = aligned(data.slice(0, 3))
    output = optimize(prices, input.cap ?? 0.65, input.objective ?? 'Minimum variance')
  }
  process.stdout.write(JSON.stringify(output))
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Invalid request')
  process.exitCode = 1
}
