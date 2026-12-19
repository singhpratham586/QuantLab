import { Series, fingerprint, iso } from './data'
import { Config, validate } from './config'
import { rules } from './strategies'
import { replay } from './replay'
import { metrics } from './metrics'
export const engineVersion = '1.0.0'
export function run(c: Config, series: Series[], override?: number[]) {
  validate(c)
  const source = series.find((s) => s.symbol === c.symbol)
  if (!source) throw Error('Select an available instrument.')
  if (iso(c.start) >= iso(c.end)) throw Error('End date must follow start date.')
  const bars = source.bars.filter((b) => b.date >= c.start && b.date <= c.end)
  if (bars.length < c.delay + 2) throw Error('Select more sessions or reduce the delay.')
  const other =
    c.strategy === 'Pairs Rotation' ? series.find((s) => s.symbol === c.pair) : undefined
  const peer = other?.bars.filter((b) => b.date >= c.start && b.date <= c.end) ?? []
  if (
    c.strategy === 'Pairs Rotation' &&
    (peer.length !== bars.length || bars.some((b, i) => b.date !== peer[i].date))
  )
    throw Error('Pairs require identical sessions.')
  const targets =
    override ??
    rules[c.strategy](
      bars.map((b) => b.close),
      c,
      peer.map((b) => b.close),
    )
  if (
    targets.length !== bars.length ||
    targets.some((t) => ![0, 1, ...(other ? [2] : [])].includes(t))
  )
    throw Error('Invalid targets.')
  const book = replay(c, bars, peer, targets)
  const benchmark = replay(
    c,
    bars,
    [],
    bars.map(() => 1),
  ).history.map((x) => x.equity)
  const equity = book.history.map((x) => x.equity)
  const versions = [source.version, ...(other ? [other.version] : [])]
  return {
    ...book,
    id: fingerprint([engineVersion, c, versions, override]),
    versions,
    engineVersion,
    c,
    bars,
    benchmark,
    equity,
    m: metrics(equity, benchmark, book.fills),
  }
}
export type Run = ReturnType<typeof run>
