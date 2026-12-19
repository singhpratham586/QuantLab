import { Run } from '../core/engine'
import { Panel, Values, fmt, pct, LinkButton } from './common'

export function Gauge({ vol }: { vol: number | null }) {
  const v = Math.min(1, (vol ?? 0) / 0.4)
  const p = (t: number, d: number) => [
    130 - d * Math.cos(t * Math.PI),
    118 - d * Math.sin(t * Math.PI),
  ]
  const point = (t: number, d: number) => p(t, d).join(' ')
  return (
    <svg
      className="gauge"
      viewBox="0 0 260 146"
      role="img"
      aria-label={'Annualized volatility ' + pct(vol)}
    >
      {Array.from({ length: 58 }, (_, j) => {
        const f = j / 57
        return (
          <path
            key={j}
            d={'M' + point(f, 87) + 'L' + point(f, 107)}
            strokeWidth={3.3}
            stroke={'hsl(' + (f < 0.52 ? 166 - 235 * f : 44 - 106 * (f - 0.52)) + ',78%,62%)'}
            opacity={f < v ? 0.97 : 0.46}
          />
        )
      })}
      {vol !== null && (
        <path
          d={'M' + point(v - 0.012, 116) + 'L' + point(v + 0.012, 116) + 'L' + point(v, 102) + 'Z'}
          fill="white"
        />
      )}
      <text x="130" y="97" textAnchor="middle">
        {pct(vol)}
      </text>
      <text x="130" y="116" textAnchor="middle">
        Annualized volatility
      </text>
      <text x="23" y="138" textAnchor="middle">
        0%
      </text>
      <text x="237" y="138" textAnchor="middle">
        40%+
      </text>
    </svg>
  )
}
export function RiskCard({ r, onClick }: { r: Run; onClick: () => void }) {
  return (
    <Panel
      cls="riskCard"
      name="Risk snapshot"
      action={<LinkButton onClick={onClick}>Details</LinkButton>}
    >
      <Gauge vol={r.m.volatility} />
      <Values
        rows={[
          ['Sharpe ratio', fmt(r.m.sharpe)],
          [
            'Max drawdown',
            <span className="bad" key="dd">
              {pct(r.m.maxDrawdown)}
            </span>,
          ],
          ['Value at risk (95%)', pct(r.m.var95)],
          ['Sortino ratio', fmt(r.m.sortino)],
        ]}
      />
    </Panel>
  )
}
