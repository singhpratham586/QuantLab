import { useState, useEffect, useRef, useId } from 'react'
import { fmt, money, shortDate } from './common'
export const orange = '#ff873e',
  blue = '#4ccce8',
  red = '#ff6679',
  green = '#51d6ac'
export function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, set] = useState(650)
  useEffect(() => {
    const observer = new ResizeObserver(([e]) =>
      set(Math.max(180, Math.floor(e.contentRect.width))),
    )
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  return { ref, width }
}
export function line(values: number[], x: (i: number) => number, y: (v: number) => number) {
  return values.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(2) + ' ' + y(v).toFixed(2)).join('')
}
type Options = {
  values: number[]
  compare?: number[]
  dates?: string[]
  color?: string
  height?: number
  labels?: string[]
  format?: (v: number) => string
  markers?: { index: number; buy: boolean }[]
  volume?: number[]
}
export function Plot({
  values,
  compare,
  dates,
  color = orange,
  height = 224,
  labels = ['Portfolio', 'Benchmark'],
  format = money,
  markers,
  volume,
}: Options) {
  const { ref, width: w } = useWidth(),
    [at, set] = useState<number | null>(null),
    id = 'area' + useId().replaceAll(':', '')
  if (values.length < 2) return <p>More observations required.</p>
  const both = [...values, ...(compare ?? [])],
    min = Math.min(...both),
    max = Math.max(...both)
  const span = max - min || Math.abs(max * 0.05) || 1
  const top = max + span * 0.06,
    bottom = min - span * 0.08
  const n = values.length - 1,
    left = 6,
    right = w - (w < 370 ? 49 : 60),
    floor = height - 29
  const x = (i: number) => left + (i * (right - left)) / n,
    y = (v: number) => 10 + ((top - v) * (floor - 10)) / (top - bottom)
  const path = line(values, x, y),
    vmax = volume ? Math.max(1, ...volume) : 1
  const ticks = w < 420 ? 4 : w < 640 ? 6 : 7,
    focus = at === null ? null : Math.min(at, n)
  function dateLabel(i: number) {
    if (!dates) return i + 1
    const d = new Date(dates[i])
    return d
      .toLocaleDateString('en-US', {
        month: 'short',
        ...(n < 120 ? { day: 'numeric' } : { year: '2-digit' }),
        timeZone: 'UTC',
      })
      .replace(' ', n < 120 ? ' ' : ' ’')
  }
  const axis = (v: number) =>
    format === money && Math.abs(v) >= 1e4
      ? '$' + fmt(v / 1000, span < 8000 ? 1 : 0) + 'k'
      : format(v)
  return (
    <div
      ref={ref}
      className="plot"
      tabIndex={0}
      role="figure"
      aria-label={labels.join(' versus ') + '. Use arrow keys to inspect values.'}
      onKeyDown={(e) => {
        if (e.key.startsWith('Arrow')) {
          e.preventDefault()
          set(Math.min(n, Math.max(0, (focus ?? n) + (e.key === 'ArrowLeft' ? -1 : 1))))
        }
      }}
      onBlur={() => set(null)}
      onPointerMove={(e) =>
        set(
          Math.min(
            n,
            Math.max(
              0,
              Math.round(
                ((e.clientX - e.currentTarget.getBoundingClientRect().left - left) * n) /
                  (right - left),
              ),
            ),
          ),
        )
      }
      onPointerLeave={() => set(null)}
    >
      <svg width="100%" height={height} aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop stopColor={color} stopOpacity=".29" />
            <stop offset="1" stopColor={color} stopOpacity=".012" />
          </linearGradient>
        </defs>
        {Array.from({ length: 5 }, (_, j) => {
          const v = top - ((top - bottom) * j) / 4
          return (
            <g key={j}>
              <path className="grid" d={'M' + left + ' ' + y(v) + 'H' + right} />
              <text x={w - 1} y={y(v) + 4} textAnchor="end">
                {axis(v)}
              </text>
            </g>
          )
        })}
        {Array.from({ length: ticks }, (_, j) => {
          const i = Math.round((n * j) / (ticks - 1))
          return (
            <g key={j}>
              <path className="grid faint" d={'M' + x(i) + ' 10V' + floor} />
              <text
                x={x(i)}
                y={height - 5}
                textAnchor={j === 0 ? 'start' : j === ticks - 1 ? 'end' : 'middle'}
              >
                {dateLabel(i)}
              </text>
            </g>
          )
        })}
        <path d={path + 'L' + right + ' ' + floor + 'H' + left + 'Z'} fill={'url(#' + id + ')'} />
        {volume?.map((v, i) => (
          <path
            key={i}
            stroke={color}
            opacity=".16"
            d={'M' + x(i) + ' ' + floor + 'v-' + (v / vmax) * 36}
          />
        ))}
        {compare && (
          <path
            d={line(compare, x, y)}
            stroke={blue}
            opacity=".87"
            fill="none"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        )}
        <path d={path} stroke={color} fill="none" strokeWidth="2" strokeLinejoin="round" />
        {markers?.map(({ index: i, buy }, j) => (
          <circle
            key={j}
            cx={x(i)}
            cy={y(values[i])}
            r="3.8"
            stroke="#121214"
            fill={buy ? green : red}
          />
        ))}
        {focus !== null && (
          <line
            x1={x(focus)}
            y1="0"
            x2={x(focus)}
            y2={floor}
            stroke="#a49b91"
            strokeDasharray="3 4"
          />
        )}
        <circle cx={x(focus ?? n)} cy={y(values[focus ?? n])} fill={color} opacity=".21" r="8" />
        <circle
          cx={x(focus ?? n)}
          cy={y(values[focus ?? n])}
          fill={color}
          r="3.8"
          stroke="#ffcfad"
        />
      </svg>
      {focus !== null && (
        <div
          className="tooltip"
          style={{
            left: Math.max(0, Math.min(w - 176, x(focus) + (x(focus) > w / 2 ? -185 : 12))),
          }}
        >
          <b>{dates ? shortDate(dates[focus]) : 'Step ' + (focus + 1)}</b>
          <div style={{ color }}>
            {labels[0]} {format(values[focus])}
          </div>
          {compare && (
            <div style={{ color: blue }}>
              {labels[1]} {format(compare[focus])}
            </div>
          )}
          {volume && <div>Vol {fmt(volume[focus], 0)}</div>}
        </div>
      )}
    </div>
  )
}
export function Spark({ x, color }: { x: number[]; color: string }) {
  const low = Math.min(...x),
    range = Math.max(...x) - low || 1
  return (
    <svg width="90" height="26" aria-hidden="true">
      <path
        d={line(
          x,
          (i) => (i * 88) / (x.length - 1),
          (v) => 23 - ((v - low) / range) * 20,
        )}
        stroke={color}
        fill="none"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
    </svg>
  )
}
