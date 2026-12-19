import { Workspace } from './session'
import { Panel, LinkButton, tone, pct, fmt } from './common'
import { Spark, green, red } from './chart'
import { ChevronRight, ArrowDownUp } from 'lucide-react'
import { useState } from 'react'
export function History({ w, limit = false }: { w: Workspace; limit?: boolean }) {
  const [order, set] = useState(0)
  const rows = w.runs.slice(0, limit ? 4 : 20)
  if (order) rows.sort((a, b) => order * (b.m.total - a.m.total))
  return (
    <Panel
      name={limit ? 'Recent backtests' : 'Run history'}
      cls="history"
      action={
        limit ? (
          <LinkButton onClick={() => w.go('Backtests')}>View all</LinkButton>
        ) : (
          <small>Last {rows.length} runs</small>
        )
      }
    >
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Strategy</th>
              <th>Instrument</th>
              <th>
                <button className="plain" onClick={() => set(order === 1 ? -1 : 1)}>
                  Return <ArrowDownUp size={12} />
                </button>
              </th>
              <th>Sharpe</th>
              <th>Max DD</th>
              <th>Equity curve</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id} onClick={() => w.select(r)}>
                <td>
                  <button className="plain">{r.c.strategy}</button>
                </td>
                <td>
                  <code>
                    {r.c.symbol}
                    {r.c.strategy === 'Pairs Rotation' ? ' / ' + r.c.pair : ''}
                  </code>
                </td>
                <td className={tone(r.m.total)}>{pct(r.m.total, true)}</td>
                <td>{fmt(r.m.sharpe)}</td>
                <td className="bad">{pct(r.m.maxDrawdown)}</td>
                <td>
                  <Spark x={r.equity} color={r.m.total >= 0 ? green : red} />
                </td>
                <td>
                  <span className="done">
                    <b />
                    Completed
                  </span>
                </td>
                <td>
                  <ChevronRight size={15} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}
