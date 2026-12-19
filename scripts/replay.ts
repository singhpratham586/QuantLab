import { readFileSync, writeFileSync } from 'node:fs'
import { run } from '../core/engine'
import { defaults } from '../core/config'
import { Series } from '../core/data'
import { normalize } from '../core/normalize'
import { samples } from '../core/samples'
import { report } from '../core/report'
import { search } from '../core/search'
import { optimize, aligned } from '../core/portfolio'

try {
  const [source, destination] = process.argv.slice(2)
  const input = JSON.parse(readFileSync(source ?? 0, 'utf8').replace(/^\uFEFF/, ''))
  const data: Series[] = input.datasets?.length
    ? input.datasets.map((s: Series) => normalize(s.symbol, s.source, s.adjustment, s.bars))
    : samples
  let output: unknown
  if (input.task === 'optimize') {
    const { prices } = aligned(data.slice(0, 3))
    output = optimize(prices, input.cap ?? 0.65, input.objective ?? 'Minimum variance')
  } else {
    const primary = data.find((s) => s.symbol === input.c?.symbol) ?? data[0]
    const result = run(
      {
        ...defaults,
        symbol: primary.symbol,
        start: primary.bars[0].date,
        end: primary.bars.at(-1)!.date,
        ...input.c,
      },
      data,
    )
    if (input.id && input.id !== result.id) throw Error('Replay identifier mismatch.')
    output = input.task === 'search' ? search(result, data) : report(result, data)
  }
  const serialized = JSON.stringify(output)
  if (destination) writeFileSync(destination, serialized, { flag: 'wx' })
  else process.stdout.write(serialized)
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Invalid request')
  process.exitCode = 1
}
