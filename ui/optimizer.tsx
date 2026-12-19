import { useState, useMemo } from 'react'
import { Workspace } from './session'
import { Panel, Values, fmt, pct } from './common'
import { aligned, objectives, optimize } from '../core/portfolio'
import { rebalance } from '../core/rebalance'
import { line, orange, blue, useWidth } from './chart'
export function Optimizer({ w }: { w: Workspace }) {
  const [method, change] = useState<string>(objectives[1]),
    [cap, set] = useState(65),
    [symbols, pick] = useState(['SPY', 'MSFT', 'GLD']),
    [interval, reb] = useState(21)
  const { ref, width } = useWidth()
  const result = useMemo(() => {
    try {
      const { prices, dates } = aligned(symbols.map((s) => w.data.find((d) => d.symbol === s)!))
      const cutoff = Math.floor(dates.length * 0.7)
      if (cutoff < 4) throw Error('Select a longer history.')
      const o = optimize(
        prices.map((x) => x.slice(0, cutoff)),
        cap / 100,
        method,
      )
      const fee = w.r.c.fee + w.r.c.spread / 2 + w.r.c.slippage
      const test = prices.map((x) => x.slice(cutoff))
      return {
        ...o,
        fee,
        start: dates[cutoff],
        out: rebalance(test, o.best.w, fee, interval),
        baseline: rebalance(test, o.equal.w, fee, interval),
      }
    } catch (e) {
      return (e as Error).message
    }
  }, [w.data, w.r, cap, method, symbols, interval])
  function chart(o: Exclude<typeof result, string>) {
    const xs = o.points.map((p) => p.vol),
      ys = o.points.map((p) => p.ret),
      minX = Math.min(...xs),
      minY = Math.min(...ys),
      dx = Math.max(...xs) - minX || 1,
      dy = Math.max(...ys) - minY || 1
    const x = (v: number) => 15 + ((width - 36) * (v - minX)) / dx,
      y = (v: number) => 244 - (222 * (v - minY)) / dy
    return (
      <>
        <svg width="100%" height="266">
          {o.points.map((p, i) => (
            <circle key={i} cx={x(p.vol)} cy={y(p.ret)} fill={blue} opacity=".53" r="2">
              <title>
                {pct(p.ret)} return · {pct(p.vol)} volatility
              </title>
            </circle>
          ))}
          <path
            d={line(
              o.frontier.map((p) => p.ret),
              (i) => x(o.frontier[i].vol),
              y,
            )}
            fill="none"
            stroke={orange}
            strokeWidth="2"
          />
          <circle cx={x(o.best.vol)} cy={y(o.best.ret)} r="6" fill={orange} stroke="white" />
        </svg>
        <small>
          Volatility → {pct(minX)} to {pct(Math.max(...xs))} · Return ↑ {pct(minY)} to{' '}
          {pct(Math.max(...ys))}
        </small>
      </>
    )
  }
  return (
    <>
      <Panel name="Allocation settings">
        <div className="fields three">
          {symbols.map((s, i) => (
            <label key={i}>
              Asset {i + 1}
              <select
                value={s}
                onChange={(e) => pick(symbols.map((a, j) => (j === i ? e.target.value : a)))}
              >
                {w.data.map((d) => (
                  <option key={d.symbol} disabled={d.symbol !== s && symbols.includes(d.symbol)}>
                    {d.symbol}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <label>
            Objective
            <select value={method} onChange={(e) => change(e.target.value)}>
              {objectives.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
          <label>
            Rebalance
            <select value={interval} onChange={(e) => reb(+e.target.value)}>
              {[5, 21, 63, 252].map((i) => (
                <option key={i} value={i}>
                  {i} sessions
                </option>
              ))}
            </select>
          </label>
          <label>
            Weight cap · {cap}%
            <input
              type="range"
              min={34}
              max={100}
              value={cap}
              onChange={(e) => set(+e.target.value)}
            />
          </label>
        </div>
      </Panel>
      <div className="hero">
        <Panel name="Efficient frontier">
          <div ref={ref}>{typeof result === 'string' ? <p>{result}</p> : chart(result)}</div>
          <p>
            Fit on the first 70% of common dates. Each point represents a feasible allocation. The
            orange dot marks the selected objective.
          </p>
        </Panel>
        {typeof result !== 'string' && (
          <Panel name="Allocation">
            <Values rows={symbols.map((s, i) => [s, pct(result.best.w[i])])} />
            <Values
              rows={[
                ['Training Sharpe', fmt(result.best.sharpe)],
                ['Test from', result.start],
                ['Net test return', pct(result.out.total)],
                ['Equal weight', pct(result.baseline.total)],
                ['Cost / capital', pct(result.out.cost)],
              ]}
            />
            <p>Fractional units · {fmt(result.fee)} bps per side</p>
          </Panel>
        )}
      </div>
    </>
  )
}
