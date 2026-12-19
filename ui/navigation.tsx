import { useEffect, useState } from 'react'
import {
  LayoutDashboard,
  ChartCandlestick,
  FlaskConical,
  History,
  ShieldCheck,
  ChartPie,
  BrainCircuit,
  Wallet,
  Files,
  Settings,
  BookOpen,
  PanelLeft,
  ChevronRight,
  Search,
  Workflow,
  ArrowUpRight,
  ChevronDown,
} from 'lucide-react'
import { Dialog } from './common'
export const nav = [
  {
    label: 'Workspace',
    pages: [
      ['Overview', LayoutDashboard],
      ['Market Explorer', ChartCandlestick],
      ['Strategy Lab', FlaskConical],
      ['Backtests', History],
      ['Pipeline', Workflow],
    ],
  },
  {
    label: 'Analytics',
    pages: [
      ['Risk Intelligence', ShieldCheck],
      ['Optimizer', ChartPie],
      ['ML Research', BrainCircuit],
    ],
  },
  {
    label: 'Simulation',
    pages: [
      ['Paper Trading', Wallet],
      ['Reports', Files],
    ],
  },
] as const
export const pages = nav.flatMap((g) => g.pages.map(([p]) => p))
type Props = {
  page: string
  go: (p: string) => void
  menu: boolean
  toggle: () => void
  open: (p: string) => void
}
export function Sidebar({ page, go, open }: Props) {
  return (
    <aside>
      <button className="brand" onClick={() => go('Overview')}>
        <img src="/icon.svg" alt="" width="32" height="32" />
        QuantLab
      </button>
      <nav>
        {nav.map((g) => (
          <div key={g.label}>
            <small>{g.label}</small>
            {g.pages.map(([p, Icon]) => (
              <button key={p} aria-current={p === page ? 'page' : undefined} onClick={() => go(p)}>
                <Icon />
                {p}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="asideBottom">
        <button onClick={() => open('Guide')}>
          <BookOpen />
          Documentation
          <ArrowUpRight size={14} />
        </button>
        <button onClick={() => open('Settings')}>
          <Settings />
          Settings
        </button>
      </div>
      <button className="profile" onClick={() => open('Settings')}>
        <span className="avatar">QL</span>
        <span>
          Local workspace<small>Simulation only</small>
        </span>
        <ChevronDown size={15} />
      </button>
    </aside>
  )
}
function Clock() {
  const [time, set] = useState('')
  useEffect(() => {
    const tick = () => set(new Date().toISOString().slice(11, 19))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])
  return <span className="clock">{time} UTC</span>
}
export function Topbar({ page, go, toggle, open }: Props) {
  return (
    <div className="topbar">
      <div className="row crumbs">
        <button className="icon" onClick={toggle} aria-label="Toggle sidebar">
          <PanelLeft />
        </button>
        <i />
        <button className="plain" onClick={() => go('Overview')}>
          Workspace
        </button>
        <ChevronRight size={14} />
        <strong>{page}</strong>
      </div>
      <div className="row utilities">
        <button className="search" onClick={() => open('Search')}>
          <Search size={16} />
          <span>Search workspace</span>
          <kbd>Ctrl K</kbd>
        </button>
        <span className="status">
          <b />
          Engine ready
        </span>
        <i />
        <Clock />
      </div>
    </div>
  )
}
export function SearchBox({ go, close }: { go: Props['go']; close: () => void }) {
  const [q, set] = useState('')
  const list = pages.filter((p) => p.toLowerCase().includes(q.toLowerCase()))
  return (
    <Dialog name="Search workspace" close={close}>
      <input
        autoFocus
        aria-label="Search workspace"
        placeholder="Find a tool…"
        value={q}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && list[0]) go(list[0])
        }}
      />
      <div className="results">
        {list.map((p) => (
          <button key={p} onClick={() => go(p)}>
            {p}
            <ArrowUpRight />
          </button>
        ))}
        {!list.length && <p>No matching tools.</p>}
      </div>
    </Dialog>
  )
}
