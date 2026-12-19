import { useRef, useEffect, ReactNode } from 'react'
import { X, ArrowUpRight } from 'lucide-react'
export const fmt = (v: number | null, k = 2) =>
  v === null || !Number.isFinite(v)
    ? '—'
    : v.toLocaleString('en-US', { maximumFractionDigits: k, minimumFractionDigits: k })
export const pct = (v: number | null, signed = false) =>
  v === null || !Number.isFinite(v) ? '—' : (signed && v > 0 ? '+' : '') + fmt(v * 100) + '%'
export const money = (v: number | null) =>
  v === null ? '—' : (v < 0 ? '−' : '') + '$' + fmt(Math.abs(v))
export const tone = (v: number) => (v > 0 ? 'good' : v < 0 ? 'bad' : '')
export const shortDate = (d: string) =>
  new Date(d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
export function Panel({
  name,
  children,
  action,
  cls = '',
}: {
  name: ReactNode
  children: ReactNode
  action?: ReactNode
  cls?: string
}) {
  return (
    <section className={'panel ' + cls}>
      <header>
        <h2>{name}</h2>
        {action}
      </header>
      {children}
    </section>
  )
}
export function LinkButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button className="link" onClick={onClick}>
      {children} <ArrowUpRight size={14} />
    </button>
  )
}
export function Values({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl>
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}
export function Dialog({
  name,
  close,
  children,
  wide = false,
}: {
  name: string
  close: () => void
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      className={wide ? 'wide' : ''}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div>
        <header>
          <h2>{name}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
export function Numeric({
  label,
  value,
  set,
  step = 'any',
}: {
  label: string
  value: number
  set: (n: number) => void
  step?: string
}) {
  return (
    <label>
      {label}
      <input
        type="number"
        step={step}
        value={Number.isFinite(value) ? value : ''}
        onChange={(e) => set(e.target.valueAsNumber)}
      />
    </label>
  )
}
export function Tabs({
  items,
  value,
  onChange,
}: {
  items: readonly string[]
  value: string
  onChange: (s: string) => void
}) {
  return (
    <div className="tabs">
      {items.map((t) => (
        <button key={t} aria-pressed={t === value} onClick={() => onChange(t)}>
          {t}
        </button>
      ))}
    </div>
  )
}
