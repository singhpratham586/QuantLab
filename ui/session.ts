import { Series } from '../core/data'
import { Config, defaults } from '../core/config'
import { Run, run } from '../core/engine'
import { normalize } from '../core/normalize'
import { samples } from '../core/samples'
export const demos: Config[] = [
  { ...defaults, symbol: 'GLD', strategy: 'Pairs Rotation' },
  { ...defaults, symbol: 'SPY', strategy: 'MA Crossover' },
  { ...defaults, symbol: 'AAPL', strategy: 'Momentum' },
  { ...defaults, symbol: 'NVDA', strategy: 'RSI Reversal' },
  { ...defaults, symbol: 'MSFT', strategy: 'MACD' },
]
export const key = 'quantlab.workspace.1'
export function restore() {
  const raw = localStorage.getItem(key)
  if (!raw) return null
  const state = JSON.parse(raw) as { configs: Config[]; imports: Series[] }
  const data = [
    ...samples,
    ...state.imports.map((s) => normalize(s.symbol, 'Local CSV', s.adjustment, s.bars)),
  ]
  const runs = state.configs.slice(0, 20).map((c) => run(c, data))
  if (!runs.length) throw Error('Empty workspace.')
  return { data, runs }
}
export function persist(data: Series[], runs: Run[]) {
  localStorage.setItem(
    key,
    JSON.stringify({ configs: runs.map((r) => r.c), imports: data.slice(samples.length) }),
  )
}
export type Workspace = {
  r: Run
  runs: Run[]
  data: Series[]
  go: (page: string) => void
  configure: (c: Config) => void
  select: (r: Run) => void
  add: (s: Series) => void
  notify: (s: string) => void
}
