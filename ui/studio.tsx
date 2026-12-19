import { Workspace } from './session'
import { Equity } from './equity'
import { Panel, Values, money, pct, fmt, Tabs } from './common'
import { Plot, red } from './chart'
import { History } from './history'
import { useState } from 'react'
export function Studio({ w }: { w: Workspace }) {
  const { r } = w,
    { m, c } = r,
    pos = r.history.at(-1)!
  const [view, set] = useState('Orders')
  return (
    <>
      <Panel
        name={
          c.strategy + ' · ' + c.symbol + (c.strategy === 'Pairs Rotation' ? ' / ' + c.pair : '')
        }
        action={<button onClick={() => w.configure(c)}>Edit & rerun</button>}
      >
        <small>
          {c.start} – {c.end} · {money(c.capital)} · {c.size}% size · {c.delay} bar delay · {r.id}
        </small>
      </Panel>
      <div className="hero">
        <Equity r={r} detail />
        <Panel name="Portfolio accounting">
          <Values
            rows={[
              ['Cash', money(pos.cash)],
              ['Shares', fmt(pos.qty, 0) + ' ' + pos.symbol],
              ['Average cost', money(pos.average)],
              ['Realized P&L', money(pos.realized)],
              ['Unrealized P&L', money(pos.unrealized)],
              ['Total costs', money(m.cost)],
              ['Turnover', pct(m.turnover)],
              ['Closed trades', m.count],
              ['Win rate', pct(m.winRate)],
            ]}
          />
        </Panel>
      </div>
      <Panel name="Drawdown">
        <Plot
          dates={r.bars.map((b) => b.date)}
          height={166}
          values={m.underwater}
          format={pct}
          labels={['Drawdown']}
          color={red}
        />
      </Panel>
      <Panel
        name="Activity"
        action={<Tabs value={view} onChange={set} items={['Orders', 'Positions']} />}
      >
        <div className="scroll log">
          <table>
            {view === 'Orders' ? (
              <>
                <thead>
                  <tr>
                    {[
                      'Signal',
                      'Open',
                      'Asset',
                      'Side',
                      'Qty',
                      'Fill price',
                      'Costs',
                      'P&L',
                      'Status',
                    ].map((x) => (
                      <th key={x}>{x}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {r.orders.map((o) => {
                    const f = r.fills.find((f) => f.id === o.id)
                    return (
                      <tr key={o.id}>
                        <td>{o.signal}</td>
                        <td>{o.date}</td>
                        <td>{o.symbol}</td>
                        <td>{o.side}</td>
                        <td>{o.qty}</td>
                        <td>{money(f?.price ?? null)}</td>
                        <td>{money(f?.cost ?? null)}</td>
                        <td>{money(f?.pnl ?? null)}</td>
                        <td>{o.status}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </>
            ) : (
              <>
                <thead>
                  <tr>
                    {['Date', 'Asset', 'Shares', 'Cash', 'Exposure', 'Equity'].map((x) => (
                      <th key={x}>{x}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {r.history
                    .slice()
                    .reverse()
                    .map((p) => (
                      <tr key={p.date}>
                        <td>{p.date}</td>
                        <td>{p.symbol || 'Cash'}</td>
                        <td>{p.qty}</td>
                        <td>{money(p.cash)}</td>
                        <td>{pct(p.exposure)}</td>
                        <td>{money(p.equity)}</td>
                      </tr>
                    ))}
                </tbody>
              </>
            )}
          </table>
        </div>
        {view === 'Orders' && !r.orders.length && (
          <p>No orders in this interval. Check signal warm-up and dates.</p>
        )}
      </Panel>
      <History w={w} />
    </>
  )
}
