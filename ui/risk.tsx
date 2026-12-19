import { useMemo } from 'react'
import { Workspace } from './session'
import { Panel, fmt, pct, money, Values } from './common'

import { Plot, useWidth, line, blue } from './chart'
import { paths, stress } from '../core/stress'
import { correlation, returns, quantile } from '../core/stats'
import { aligned } from '../core/portfolio'
import { rollingSharpe } from '../core/periods'
import { heat } from './lab'
export function Risk({ w }: { w: Workspace }) {
  const { r } = w,
    { ref, width } = useWidth(),
    p = useMemo(() => paths(r), [r])
  const min = Math.min(...p.flat()),
    range = Math.max(...p.flat()) - min || 1
  const final = p.map((a) => a.at(-1)!)
  const matrix = useMemo(() => {
    const s = w.data.filter((s) => s.adjustment === 'synthetic')
    const x = aligned(s).prices.map(returns)
    return { s, x }
  }, [w.data])
  const rolling = rollingSharpe(r)
  return (
    <>
      <div className="hero">
        <Panel name="Monte Carlo paths" action={<small>63 sessions</small>}>
          <div ref={ref}>
            <svg width="100%" height="220">
              {p.map((row, i) => (
                <path
                  key={i}
                  d={line(
                    row,
                    (j) => (j * width) / 63,
                    (v) => 210 - ((v - min) * 202) / range,
                  )}
                  stroke={i % 3 ? '#fe8940' : blue}
                  strokeWidth=".95"
                  fill="none"
                  opacity=".34"
                />
              ))}
            </svg>
          </div>
          <p>
            80 seeded paths sampled with replacement from daily portfolio returns. Independent draws
            omit serial dependence.
          </p>
          <Values
            rows={[
              [
                'Terminal 5th / 95th',
                money(quantile(final, 0.05)) + ' / ' + money(quantile(final, 0.95)),
              ],
            ]}
          />
        </Panel>
        <Panel name="Downside risk">
          <Values
            rows={[
              ['Historical VaR, 95%', pct(r.m.var95)],
              ['Normal VaR, 95%', pct(r.m.parametric)],
              ['Expected shortfall, 95%', pct(r.m.es95)],
              ['Max drawdown', pct(r.m.maxDrawdown)],
              ['Longest drawdown', r.m.duration + ' bars'],
              ['Current exposure', pct(r.history.at(-1)!.exposure)],
            ]}
          />
          <p>One-day loss convention. The normal estimate can understate extreme moves.</p>
        </Panel>
      </div>
      <div className="split">
        <Panel name="Synthetic correlations">
          <div className="heat matrix" style={{ gridTemplateColumns: 'repeat(7,1fr)' }}>
            <span />
            {matrix.s.map((s) => (
              <small key={s.symbol}>{s.symbol}</small>
            ))}
            {matrix.s.map((s, i) => [
              <small key={s.symbol}>{s.symbol}</small>,
              ...matrix.x.map((y, j) => {
                const c = correlation(matrix.x[i], y)
                return (
                  <code key={i + '-' + j} style={{ background: heat(c ?? 0) }}>
                    {fmt(c)}
                  </code>
                )
              }),
            ])}
          </div>
          <p>Full sample · daily close returns</p>
        </Panel>
        <Panel name="Stress scenarios">
          <Values rows={stress(r).map(([k, v]) => [k, money(v)])} />
          <p>
            First-order effects on current holdings using primary asset volatility. Doubled costs
            refer to the full run.
          </p>
        </Panel>
      </div>
      <Panel name="Rolling Sharpe · 30 sessions">
        {rolling.some((x) => x === null) ? (
          <p>
            Some windows have zero volatility. Undefined observations are excluded from the chart.
          </p>
        ) : null}
        {rolling.length > 1 && !rolling.includes(null) ? (
          <Plot
            values={rolling as number[]}
            dates={r.bars.slice(30).map((b) => b.date)}
            labels={['Sharpe']}
            format={fmt}
          />
        ) : (
          <Values
            rows={[['Latest defined ratio', fmt(rolling.filter((x) => x !== null).at(-1) ?? null)]]}
          />
        )}
      </Panel>
    </>
  )
}
