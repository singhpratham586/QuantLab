import { Workspace } from './session'
import { months } from '../core/periods'
import { download, report } from '../core/report'
import { Panel, Values, pct, fmt, money } from './common'
import { heat } from './lab'
import { History } from './history'
import { Download } from 'lucide-react'
export function Reports({ w }: { w: Workspace }) {
  const { r } = w,
    { c, m } = r,
    summary = report(r, w.data)
  return (
    <>
      <Panel
        name={c.strategy + ' · ' + c.symbol}
        action={
          <button
            className="primary"
            onClick={() =>
              download(
                'quantlab-' + r.id + '.json',
                JSON.stringify(summary, null, 2),
                'application/json',
              )
            }
          >
            <Download />
            Export JSON
          </button>
        }
      >
        <p>
          Run {r.id} · {c.start} – {c.end} · Engine {r.engineVersion} · Data {r.versions.join(', ')}
        </p>
        <button onClick={() => print()}>Print report / PDF</button>
      </Panel>
      <div className="split">
        <Panel name="Performance">
          <Values
            rows={[
              ['Return', pct(m.total)],
              ['CAGR (252 sessions)', pct(m.cagr)],
              ['Annual arithmetic return', pct(m.annualMean)],
              ['Benchmark', pct(m.base)],
              ['Excess', pct(m.excess)],
              ['Alpha', pct(m.alpha)],
              ['Beta', fmt(m.beta)],
              ['Correlation', fmt(m.correlation)],
              ['Calmar', fmt(m.calmar)],
            ]}
          />
        </Panel>
        <Panel name="Trade metrics">
          <Values
            rows={[
              ['Trades', m.count],
              ['Win rate', pct(m.winRate)],
              ['Profit factor', fmt(m.profitFactor)],
              ['Mean win', money(m.avgWin)],
              ['Mean loss', money(m.avgLoss)],
              ['Expectancy', money(m.expectancy)],
              ['Fees', money(m.fees)],
              ['Total costs', money(m.cost)],
              ['Turnover', pct(m.turnover)],
            ]}
          />
        </Panel>
      </div>
      <Panel name="Monthly returns">
        <div className="months">
          {Object.entries(months(r)).map(([k, v]) => (
            <code key={k} style={{ background: heat(v * 7) }}>
              <small>{k}</small>
              {pct(v, true)}
            </code>
          ))}
        </div>
      </Panel>
      <Panel name="Assumptions and limitations">
        <p>
          {money(c.capital)} · {c.size}% allocation · {c.delay} bar delay · {c.fee} bps fee ·{' '}
          {c.slippage} bps slippage · {c.spread} bps spread
        </p>
        {summary.assumptions.map((a) => (
          <p key={a}>{a}</p>
        ))}
      </Panel>
      <History w={w} />
    </>
  )
}
