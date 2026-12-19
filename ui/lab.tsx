import { useMemo, useState } from 'react'
import { Workspace } from './session'
import { Panel, Values, pct, fmt, tone, Tabs } from './common'
import { run } from '../core/engine'
import { names } from '../core/config'
import { search } from '../core/search'
import { info } from './configure'
export function Lab({ w }: { w: Workspace }) {
  const { r, data } = w,
    [mode, set] = useState('Grid')
  const comparisons = useMemo(
    () =>
      names.map((strategy) => {
        try {
          return run({ ...r.c, strategy }, data)
        } catch {
          return null
        }
      }),
    [r, data],
  )
  const result = useMemo(() => {
    try {
      return search(r, data, mode === 'Random')
    } catch (e) {
      return (e as Error).message
    }
  }, [r, data, mode])
  return (
    <>
      <Panel
        name={'Compare strategies · ' + r.c.symbol}
        action={
          <small>
            {r.c.start} – {r.c.end}
          </small>
        }
      >
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {['Strategy', 'Return', 'Sharpe', 'Max DD', 'Trades', ''].map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparisons.map((s, i) => (
                <tr key={names[i]}>
                  <td title={info[names[i]]}>{names[i]}</td>
                  {s ? (
                    <>
                      <td className={tone(s.m.total)}>{pct(s.m.total, true)}</td>
                      <td>{fmt(s.m.sharpe)}</td>
                      <td>{pct(s.m.maxDrawdown)}</td>
                      <td>{s.m.count}</td>
                    </>
                  ) : (
                    <td colSpan={4}>Requires aligned pair</td>
                  )}
                  <td>
                    <button
                      className="link"
                      onClick={() => w.configure({ ...r.c, strategy: names[i] })}
                    >
                      Configure
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel
        name="MA sensitivity"
        action={<Tabs items={['Grid', 'Random']} value={mode} onChange={set} />}
      >
        {typeof result === 'string' ? (
          <p>{result}</p>
        ) : (
          <>
            <p>
              Training returns for fast × slow windows. Gray cells were skipped. Select a cell to
              run that configuration.
            </p>
            <div className="heat" style={{ gridTemplateColumns: 'repeat(5,1fr)' }}>
              <small>F / S</small>
              {result.b.map((v) => (
                <small key={v}>{v}</small>
              ))}
              {result.a.map((f) => [
                <small key={'f' + f}>{f}</small>,
                ...result.b.map((b) => {
                  const a = result.validation.candidates.find(
                    (x) => x.c.fast === f && x.c.slow === b,
                  )
                  return (
                    <button
                      disabled={!a}
                      key={f + '-' + b}
                      style={{ background: a ? heat(a.total) : undefined }}
                      onClick={() => a && w.configure(a.c)}
                    >
                      {pct(a?.total ?? null)}
                    </button>
                  )
                }),
              ])}
            </div>
            <p>
              Fit by Sharpe on the first 60%, validate on the next 20%, refit on 80% and evaluate
              the final 20%. Each window starts in cash with prior features.
            </p>
            <Values
              rows={[
                ['Validation return', pct(result.validation.total)],
                [
                  'Refit fast / slow',
                  result.holdout.best
                    ? result.holdout.best.c.fast + ' / ' + result.holdout.best.c.slow
                    : 'Undefined',
                ],
                ['Final test return', pct(result.holdout.total)],
              ]}
            />
          </>
        )}
      </Panel>
    </>
  )
}
export const heat = (v: number) =>
  'rgba(' + (v < 0 ? '237,87,106,' : '49,200,159,') + (0.08 + 0.54 * Math.min(1, Math.abs(v))) + ')'
