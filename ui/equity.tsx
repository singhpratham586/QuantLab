import { useState } from 'react'
import { Maximize2, TrendingUp, TrendingDown } from 'lucide-react'
import { Plot } from './chart'
import { Run } from '../core/engine'
import { Panel, Dialog, Tabs, money, pct, tone } from './common'
export function Equity({ r, detail = false }: { r: Run; detail?: boolean }) {
  const [period, change] = useState('All'),
    [expand, set] = useState(false),
    [show, toggle] = useState(true)
  const n = (
    { '1M': 22, '3M': 64, '6M': 127, '1Y': 253, All: r.bars.length } as Record<string, number>
  )[period]
  const values = r.equity.slice(-n),
    dates = r.bars.slice(-n).map((b) => b.date),
    end = values.at(-1)!,
    delta = end - values[0]
  const Icon = delta < 0 ? TrendingDown : TrendingUp
  const plot = (height: number) => (
    <Plot
      {...{ values, dates, height }}
      compare={show ? r.benchmark.slice(-n) : undefined}
      markers={
        detail
          ? r.fills
              .map((f) => ({ index: dates.indexOf(f.date), buy: f.side === 'Buy' }))
              .filter((m) => m.index >= 0)
          : undefined
      }
    />
  )
  const legend = (
    <div className="legend">
      <span>
        <i />
        Portfolio
      </span>
      <button className={!show ? 'off' : ''} aria-pressed={show} onClick={() => toggle(!show)}>
        <i />
        Benchmark · {r.c.symbol}
      </button>
    </div>
  )
  return (
    <Panel
      name="Portfolio equity"
      cls="equity"
      action={
        <div className="row">
          <Tabs value={period} items={['1M', '3M', '6M', '1Y', 'All']} onChange={change} />
          <button className="icon" aria-label="Expand chart" onClick={() => set(true)}>
            <Maximize2 />
          </button>
        </div>
      }
    >
      <div className="balance">
        <strong>{money(end)}</strong>
        <span className={tone(delta)}>
          <Icon size={16} />
          {pct(delta / values[0], true)}
        </span>
        <em>{(delta > 0 ? '+' : '') + money(delta)}</em>
      </div>
      {legend}
      {plot(detail ? 275 : 218)}
      {expand && (
        <Dialog name="Portfolio equity" wide close={() => set(false)}>
          {legend}
          {plot(390)}
        </Dialog>
      )}
    </Panel>
  )
}
