import { useState, useMemo } from 'react'
import { Workspace } from './session'
import { Panel, Values, fmt, pct, Tabs } from './common'
import { columns } from '../core/ml'
import { model } from '../core/model'
import { Plot } from './chart'
export function ML({ w }: { w: Workspace }) {
  const [type, set] = useState('Logistic'),
    [mask, choose] = useState(columns.map(() => true)),
    is = type === 'Logistic'
  const fitted = useMemo(() => {
    try {
      return model(w.r, w.data, is, mask)
    } catch (e) {
      return (e as Error).message
    }
  }, [w.r, w.data, is, mask])
  return (
    <>
      <Panel
        name={'Prediction · ' + w.r.c.symbol}
        action={<Tabs value={type} items={['Logistic', 'Linear']} onChange={set} />}
      >
        <p>
          Predict the next open-to-open {is ? 'direction' : 'return'} using features at today’s
          close. Train on 75% of eligible rows with a two-row gap. Change the input series by
          opening another backtest.
        </p>
        <div className="steps">
          {columns.map((f, i) => (
            <button
              aria-pressed={mask[i]}
              key={f}
              onClick={() => choose(mask.map((v, j) => (i === j ? !v : v)))}
            >
              {f}
            </button>
          ))}
        </div>
      </Panel>
      {typeof fitted === 'string' ? (
        <p>{fitted}</p>
      ) : (
        <>
          <div className="split">
            <Panel name="Evaluation">
              <Values
                rows={[
                  ['Train / test rows', fitted.n + ' / ' + fitted.test],
                  [is ? 'Accuracy' : 'Return RMSE', pct(fitted.score)],
                  [is ? 'Always up' : 'Zero prediction', pct(fitted.baseline)],
                  ['Strategy return', pct(fitted.result.m.total)],
                  ['Buy & hold', pct(fitted.result.m.base)],
                ]}
              />
            </Panel>
            <Panel name="Standardized coefficients">
              <Values
                rows={columns.map((k, i) => [k, mask[i] ? fmt(fitted.weights[i], 5) : 'Excluded'])}
              />
            </Panel>
          </div>
          <Panel name="Out-of-sample equity">
            <Plot
              values={fitted.result.equity}
              compare={fitted.result.benchmark}
              dates={fitted.result.bars.map((b) => b.date)}
            />
            <p>
              Long or cash at the next open with run costs. Blue shows buy and hold. Predictive
              accuracy alone says nothing about profitability.
            </p>
          </Panel>
        </>
      )}
    </>
  )
}
