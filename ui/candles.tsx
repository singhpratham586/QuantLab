import { useState } from 'react'
import { Bar } from '../core/data'
import { Fill } from '../core/ledger'
import { rolling } from '../core/features'
import { useWidth, line, orange, blue, green, red } from './chart'
import { fmt } from './common'
export function Candles({ bars, fills }: { bars: Bar[]; fills: Fill[] }) {
  const { width: w, ref } = useWidth(),
    [hover, set] = useState<number | null>(null)
  const [period, change] = useState(20)
  const max = Math.max(...bars.map((b) => b.high)),
    min = Math.min(...bars.map((b) => b.low)),
    vol = Math.max(1, ...bars.map((b) => b.volume))
  const step = (w - 60) / bars.length,
    x = (i: number) => step * (i + 0.5),
    y = (v: number) => 18 + (220 * (max - v)) / (max - min || 1)
  const b = bars[hover ?? bars.length - 1] ?? bars.at(-1)!
  const ma = rolling(
    bars.map((b) => b.close),
    period,
  )
  return (
    <div ref={ref}>
      <div className="quote">
        {b.date}　 O {fmt(b.open)}　H {fmt(b.high)}　L {fmt(b.low)}　C {fmt(b.close)}　Vol{' '}
        {fmt(b.volume, 0)}
      </div>
      <svg
        width="100%"
        height="320"
        onPointerLeave={() => set(null)}
        onPointerMove={(e) =>
          set(
            Math.max(
              0,
              Math.min(
                bars.length - 1,
                Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left) / step),
              ),
            ),
          )
        }
      >
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <path className="grid" d={'M0 ' + (18 + 220 * f) + 'H' + (w - 60)} />
            <text x={w - 2} textAnchor="end" y={22 + 220 * f}>
              {fmt(max - (max - min) * f)}
            </text>
          </g>
        ))}
        {bars.map((b, i) => {
          const color = b.close >= b.open ? orange : blue,
            fill = fills.find((f) => f.date === b.date)
          return (
            <g key={b.date} stroke={color}>
              <line x1={x(i)} x2={x(i)} y1={y(b.low)} y2={y(b.high)} />
              <line
                x1={x(i)}
                x2={x(i)}
                y1={y(b.open)}
                y2={y(b.close) + 0.1}
                strokeWidth={Math.max(1, step * 0.68)}
              />
              <line
                x1={x(i)}
                x2={x(i)}
                y1="304"
                y2={304 - (50 * b.volume) / vol}
                strokeWidth={step * 0.65}
                opacity=".5"
              />
              {fill && (
                <circle
                  cx={x(i)}
                  cy={y(b.low) + 7}
                  r="4"
                  fill={fill.side === 'Buy' ? green : red}
                  stroke="none"
                />
              )}
            </g>
          )
        })}
        {period > 0 && (
          <path
            d={line(ma.slice(period - 1), (i) => x(i + period - 1), y)}
            stroke="#d9bcff"
            strokeWidth="1.5"
            fill="none"
          />
        )}
        {hover !== null && (
          <line stroke="#999" strokeDasharray="2 4" x1={x(hover)} x2={x(hover)} y1="0" y2="304" />
        )}
      </svg>
      <div className="row">
        <select
          aria-label="Moving average"
          value={period}
          onChange={(e) => change(+e.target.value)}
        >
          <option value={0}>No overlay</option>
          {[10, 20, 50]
            .filter((n) => n <= bars.length)
            .map((n) => (
              <option key={n} value={n}>
                SMA {n}
              </option>
            ))}
        </select>
        <small>Volume below · Buy / sell dots</small>
      </div>
    </div>
  )
}
