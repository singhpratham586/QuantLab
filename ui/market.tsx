import { Workspace } from './session'
import { useState } from 'react'
import { Panel, Dialog, Tabs, Values, money } from './common'
import { Candles } from './candles'
import { download } from '../core/report'
import { parseCsv, toCsv } from '../core/csv'
import { Upload, Download } from 'lucide-react'
export function Market({ w }: { w: Workspace }) {
  const [symbol, select] = useState(w.r.c.symbol),
    [q, filter] = useState(''),
    [period, set] = useState('3M'),
    [open, toggle] = useState(false),
    [error, warn] = useState('')
  const s = w.data.find((d) => d.symbol === symbol)!
  const bars = s.bars.slice(
    -({ '1M': 22, '3M': 64, '6M': 127, '1Y': 253 } as Record<string, number>)[period],
  )
  return (
    <div className="columns">
      <Panel
        name="Instruments"
        action={
          <button className="link" onClick={() => toggle(true)}>
            <Upload />
            Import CSV
          </button>
        }
      >
        <input
          placeholder="Search symbol"
          aria-label="Search symbol"
          value={q}
          onChange={(e) => filter(e.target.value)}
        />
        <div className="results">
          {w.data
            .filter((d) => d.symbol.includes(q.toUpperCase()))
            .map((d) => (
              <button
                key={d.symbol}
                aria-pressed={symbol === d.symbol}
                onClick={() => select(d.symbol)}
              >
                {d.symbol}
                <code>{money(d.bars.at(-1)!.close)}</code>
              </button>
            ))}
        </div>
      </Panel>
      <Panel
        name={symbol + ' · 1D'}
        action={<Tabs value={period} items={['1M', '3M', '6M', '1Y']} onChange={set} />}
      >
        <Candles bars={bars} fills={w.r.fills.filter((f) => f.symbol === symbol)} />
        <Values
          rows={[
            ['Source', s.source],
            ['Price basis', s.adjustment],
            ['Date range', s.bars[0].date + ' – ' + s.bars.at(-1)!.date],
            ['Weekday gaps / duplicates', s.gaps + ' / ' + s.duplicates],
          ]}
        />
        <footer>
          <button onClick={() => download(s.symbol + '.csv', toCsv(s), 'text/csv')}>
            <Download />
            CSV
          </button>
          <button
            className="primary"
            onClick={() =>
              w.configure({
                ...w.r.c,
                strategy: 'MA Crossover',
                symbol,
                start: s.bars[0].date,
                end: s.bars.at(-1)!.date,
              })
            }
          >
            Backtest {symbol}
          </button>
        </footer>
      </Panel>
      {open && (
        <Dialog name="Import daily bars" close={() => toggle(false)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const form = new FormData(e.currentTarget)
              try {
                const file = form.get('csv') as File
                if (file.size > 2000000) throw Error('File exceeds 2 MB.')
                const series = parseCsv(
                  await file.text(),
                  String(form.get('symbol')),
                  form.get('basis') as 'adjusted' | 'unadjusted',
                )
                if (w.data.some((d) => d.symbol === series.symbol))
                  throw Error('This symbol already exists. Use a unique name.')
                w.add(series)
                select(series.symbol)
                filter('')
                toggle(false)
              } catch (e) {
                warn((e as Error).message)
              }
            }}
          >
            <p>
              Use YYYY-MM-DD dates and a header with date, open, high, low, close, volume. Up to
              10,000 bars. Data stays in this browser.
            </p>
            <div className="fields">
              <label>
                Symbol
                <input name="symbol" required maxLength={12} />
              </label>
              <label>
                Price basis
                <select name="basis">
                  <option>adjusted</option>
                  <option>unadjusted</option>
                </select>
              </label>
            </div>
            <input required aria-label="CSV file" type="file" name="csv" accept=".csv" />
            {error && <p className="bad">{error}</p>}
            <footer>
              <button className="primary">Validate & import</button>
            </footer>
          </form>
        </Dialog>
      )}
    </div>
  )
}
