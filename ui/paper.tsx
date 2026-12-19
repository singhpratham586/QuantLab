import { useState } from 'react'
import { Workspace } from './session'
import { paper, Ticket } from '../core/paper'
import { Panel, Values, Numeric, money, Tabs } from './common'
import { Candles } from './candles'
export function Paper({ w }: { w: Workspace }) {
  const s = w.data.find((s) => s.symbol === w.r.c.symbol)!
  const first = Math.max(0, s.bars.length - 64)
  const [now, set] = useState(first),
    [qty, amount] = useState(1),
    [side, toggle] = useState('Buy'),
    [tickets, log] = useState<Ticket[]>([]),
    [note, say] = useState('')
  const book = paper(s, tickets, now)
  function order() {
    try {
      const next = [...tickets, { side: side as Ticket['side'], qty, index: now + 1 }]
      paper(s, next, now + 1)
      log(next)
      set(now + 1)
      say('Filled at the next simulated open.')
    } catch (e) {
      say('Rejected · ' + (e as Error).message)
    }
  }
  return (
    <>
      <div className="hero">
        <Panel
          name={s.symbol + ' · ' + s.bars[now].date}
          action={
            <button
              disabled={now === s.bars.length - 1}
              onClick={() => {
                set(now + 1)
                say('')
              }}
            >
              Next session →
            </button>
          }
        >
          <Candles bars={s.bars.slice(Math.max(0, now - 60), now + 1)} fills={book.fills} />
        </Panel>
        <Panel name="Virtual order">
          <p>
            Simulation only · $100,000 starting cash. This account resets when you leave the page.
          </p>
          <Tabs items={['Buy', 'Sell']} value={side} onChange={toggle} />
          <Numeric label="Shares" step="1" value={qty} set={amount} />
          <Values
            rows={[
              ['Shares held', book.qty],
              ['Cash', money(book.cash)],
              ['Equity', money(book.equity)],
              ['P&L', money(book.equity - 100000)],
            ]}
          />
          <footer>
            <button
              onClick={() => {
                log([])
                set(first)
                say('')
              }}
            >
              Reset
            </button>
            <button className="primary" onClick={order} disabled={now === s.bars.length - 1}>
              {side} next open
            </button>
          </footer>
          <p role="status">{note || '1 bp fee · 2 bps spread · 2 bps slippage'}</p>
        </Panel>
      </div>
      <Panel name="Paper fills">
        {book.fills.length ? (
          <Values
            rows={book.fills.map((f) => [
              f.date + ' · ' + f.side + ' ' + f.qty,
              money(f.price) + ' / share · ' + money(f.cost) + ' cost',
            ])}
          />
        ) : (
          <p>No simulated fills yet.</p>
        )}
      </Panel>
    </>
  )
}
