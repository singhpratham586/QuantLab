import { useState } from 'react'
import { Config, names, validate } from '../core/config'
import { Series } from '../core/data'
import { Dialog, Numeric } from './common'
import { Play } from 'lucide-react'
export const info = {
  'MA Crossover': 'Buy when the fast trailing average exceeds the slow average. Exit on reversal.',
  'RSI Reversal': 'Enter at or below the RSI threshold. Exit at 100 minus that threshold.',
  Momentum: 'Hold while price exceeds the close one fast lookback ago.',
  'Mean Reversion': 'Enter at a slow-window z-score of −1 or lower. Exit at zero.',
  'Bollinger Bands': 'Enter two standard deviations below the slow average. Exit at the average.',
  MACD: 'Enter above the nine-bar EMA of the fast minus slow EMA. Exit below it.',
  'Pairs Rotation':
    'Rotate between two long positions at ±1 standard deviation of their log price ratio. No short leg.',
  'Buy & Hold': 'Buy after the first close and keep the position until the last mark.',
  'Custom Rule':
    'Hold when close exceeds the slow average and fast RSI exceeds or equals 100 minus the threshold.',
}
export function Configure({
  initial,
  data,
  submit,
  close,
  error,
  busy,
}: {
  initial: Config
  data: Series[]
  submit: (c: Config) => void
  close: () => void
  error: string
  busy: boolean
}) {
  const [c, set] = useState(initial),
    [message, warn] = useState('')
  function edit(changes: Partial<Config>) {
    set({ ...c, ...changes })
    warn('')
  }
  const num = (key: keyof Config, label: string) => (
    <Numeric label={label} value={Number(c[key])} set={(v) => edit({ [key]: v })} />
  )
  function ticker(key: 'symbol' | 'pair') {
    return (
      <label>
        {key === 'symbol' ? 'Instrument' : 'Second instrument'}
        <select
          value={c[key]}
          onChange={(e) => {
            const s = data.find((s) => s.symbol === e.target.value)!
            edit(
              key === 'symbol'
                ? {
                    symbol: s.symbol,
                    start: s.bars[0].date,
                    end: s.bars.at(-1)!.date,
                    pair: c.pair === s.symbol ? data.find((v) => v !== s)!.symbol : c.pair,
                  }
                : { pair: s.symbol },
            )
          }}
        >
          {data.map((s) => (
            <option value={s.symbol} key={s.symbol}>
              {s.symbol} · {s.adjustment}
            </option>
          ))}
        </select>
      </label>
    )
  }
  return (
    <Dialog name="New backtest" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          try {
            validate(c)
            submit(c)
          } catch (e) {
            warn((e as Error).message)
          }
        }}
      >
        <div className="fields">
          <label>
            Strategy
            <select
              value={c.strategy}
              onChange={(e) => edit({ strategy: e.target.value as Config['strategy'] })}
            >
              {names.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          {ticker('symbol')}
        </div>
        <p>{info[c.strategy]}</p>
        <div className="fields">
          {c.strategy === 'Pairs Rotation' && ticker('pair')}
          {['MA Crossover', 'MACD', 'Momentum', 'RSI Reversal', 'Custom Rule'].includes(
            c.strategy,
          ) && num('fast', 'Fast period')}
          {!['Buy & Hold', 'Momentum', 'RSI Reversal'].includes(c.strategy) &&
            num('slow', 'Slow period')}
          {['RSI Reversal', 'Custom Rule'].includes(c.strategy) &&
            num('threshold', 'RSI threshold')}
        </div>
        <div className="fields">
          <label>
            Start date
            <input
              type="date"
              required
              value={c.start}
              onChange={(e) => edit({ start: e.target.value })}
            />
          </label>
          <label>
            End date
            <input
              type="date"
              required
              value={c.end}
              onChange={(e) => edit({ end: e.target.value })}
            />
          </label>
          {num('capital', 'Initial capital ($)')}
          {num('size', 'Allocation (%)')}
          {num('fee', 'Commission (bps)')}
          {num('spread', 'Full spread (bps)')}
          {num('slippage', 'Slippage (bps)')}
          {num('delay', 'Delay (bars)')}
        </div>
        {(message || error) && (
          <p className="bad" role="alert">
            {message || error}
          </p>
        )}
        <footer>
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button className="primary" disabled={busy}>
            <Play />
            {busy ? 'Running…' : 'Run backtest'}
          </button>
        </footer>
      </form>
    </Dialog>
  )
}
