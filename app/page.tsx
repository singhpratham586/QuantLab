'use client'
import { useEffect, useState, useRef } from 'react'
import { Plus, Database, CalendarDays, ChevronDown, Trash2 } from 'lucide-react'
import { Topbar, Sidebar, pages, SearchBox } from '../ui/navigation'
import { Workspace, demos, restore, persist, key } from '../ui/session'
import { Run, run } from '../core/engine'
import { samples } from '../core/samples'
import { Config, defaults } from '../core/config'
import { Dialog, shortDate, Values } from '../ui/common'
import { Equity } from '../ui/equity'
import { RiskCard } from '../ui/gauge'
import { History } from '../ui/history'
import { Pipeline } from '../ui/pipeline'
import { Configure } from '../ui/configure'
import { Studio } from '../ui/studio'
import { Market } from '../ui/market'
import { Lab } from '../ui/lab'
import { Risk } from '../ui/risk'
import { Optimizer } from '../ui/optimizer'
import { ML } from '../ui/ml'
import { Paper } from '../ui/paper'
import { Reports } from '../ui/reports'
const slug = (s: string) => s.toLowerCase().replaceAll(' ', '-')
const initial = demos.map((c) => run(c, samples))
export default function Terminal() {
  const [page, route] = useState('Overview'),
    [menu, flip] = useState(false),
    [modal, open] = useState(''),
    [runs, save] = useState(initial),
    [data, load] = useState(samples),
    [config, set] = useState(defaults),
    [error, warn] = useState(''),
    [busy, wait] = useState(false),
    [note, notify] = useState('')
  const worker = useRef<Worker | null>(null)
  const r = runs[0],
    source = data.find((d) => d.symbol === r.c.symbol)!
  function close() {
    worker.current?.terminate()
    wait(false)
    open('')
    warn('')
  }
  function go(p: string) {
    close()
    if (innerWidth < 991) flip(false)
    route(p)
    location.hash = slug(p)
    scrollTo(0, 0)
  }
  function update(list: Run[], series = data) {
    save(list)
    load(series)
    try {
      persist(series, list)
    } catch {
      notify('Browser storage unavailable or full. Changes remain in memory only.')
    }
  }
  function select(result: Run) {
    update([result, ...runs.filter((s) => s.id !== result.id)].slice(0, 20))
    go('Backtests')
  }
  function configure(c: Config) {
    set(c)
    open('Run')
  }
  function submit(c: Config) {
    wait(true)
    warn('')
    try {
      const workerInstance = new Worker(new URL('../ui/research.worker.ts', import.meta.url))
      worker.current = workerInstance
      workerInstance.onmessage = (e) => {
        wait(false)
        workerInstance.terminate()
        if (e.data.error) warn(e.data.error)
        else select(e.data.result)
      }
      workerInstance.onerror = () => {
        wait(false)
        warn('Worker unavailable. Reload and retry.')
      }
      workerInstance.postMessage({ c, series: data })
    } catch {
      wait(false)
      warn('Cannot start the research worker.')
    }
  }
  useEffect(() => {
    try {
      const state = restore()
      if (state) {
        load(state.data)
        save(state.runs)
      }
    } catch {
      notify('Could not load saved data. Showing the demo workspace.')
    }
    const sync = () => {
      close()
      route(pages.find((s) => slug(s) === location.hash.slice(1)) ?? 'Overview')
      scrollTo(0, 0)
    }
    const keyboard = (e: KeyboardEvent) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === 'k' &&
        !document.querySelector('dialog')
      ) {
        e.preventDefault()
        open('Search')
      }
      if (e.key === 'Escape' && innerWidth < 991) flip(false)
    }
    sync()
    window.addEventListener('hashchange', sync)
    window.addEventListener('keydown', keyboard)
    return () => {
      worker.current?.terminate()
      window.removeEventListener('hashchange', sync)
      window.removeEventListener('keydown', keyboard)
    }
  }, [])
  useEffect(() => {
    if (note) {
      const id = setTimeout(() => notify(''), 5500)
      return () => clearTimeout(id)
    }
  }, [note])
  const props = { page, menu, toggle: () => flip(!menu), go, open }
  const w: Workspace = {
    r,
    runs,
    data,
    go,
    configure,
    select,
    add: (s) => update(runs, [...data, s]),
    notify,
  }
  const views: Record<string, React.ReactNode> = {
    Overview: (
      <>
        <div className="hero">
          <Equity r={r} />
          <RiskCard r={r} onClick={() => go('Risk Intelligence')} />
        </div>
        <Pipeline w={w} />
        <History w={w} limit />
      </>
    ),
    'Market Explorer': <Market w={w} />,
    Backtests: <Studio w={w} />,
    Pipeline: <Pipeline w={w} full />,
    'Strategy Lab': <Lab w={w} />,
    'Risk Intelligence': <Risk w={w} />,
    Optimizer: <Optimizer w={w} />,
    'ML Research': <ML w={w} />,
    'Paper Trading': <Paper w={w} />,
    Reports: <Reports w={w} />,
  }
  return (
    <div className={menu ? 'app toggled' : 'app'}>
      <Sidebar {...props} />
      {menu && <button className="scrim" aria-label="Hide sidebar" onClick={props.toggle} />}
      <div className="workspace">
        <Topbar {...props} />
        <main>
          <div className="heading">
            <div className="row">
              <h1>{page}</h1>
              <button className="badge" onClick={() => go('Market Explorer')}>
                <Database size={13} />
                {source.adjustment === 'synthetic' ? 'Synthetic data' : 'Local CSV'}
              </button>
            </div>
            <div className="row">
              <button
                className="date"
                title="Change backtest period"
                onClick={() => configure(r.c)}
              >
                <CalendarDays />
                {shortDate(r.c.start)} – {shortDate(r.c.end)}
                <ChevronDown />
              </button>
              <button className="primary" onClick={() => configure(defaults)}>
                <Plus />
                New backtest
              </button>
            </div>
          </div>
          {views[page]}
        </main>
      </div>
      {modal === 'Search' && <SearchBox go={go} close={close} />}
      {modal === 'Run' && <Configure initial={config} {...{ data, error, close, submit, busy }} />}
      {modal === 'Settings' && (
        <Dialog name="Workspace settings" close={close}>
          <Values
            rows={[
              ['Saved runs', runs.length],
              ['Local datasets', data.length - samples.length],
              ['Storage', 'This browser'],
              ['Currency', 'USD'],
              ['Engine', r.engineVersion],
            ]}
          />
          <p>
            Reset removes imported data and saved runs from this browser. The five demo runs will be
            restored.
          </p>
          <button onClick={() => open('Reset')}>
            <Trash2 />
            Reset workspace
          </button>
        </Dialog>
      )}
      {modal === 'Reset' && (
        <Dialog name="Remove local runs and imports?" close={close}>
          <footer>
            <button onClick={close}>Cancel</button>
            <button
              className="primary"
              onClick={() => {
                try {
                  localStorage.removeItem(key)
                } catch {
                  notify('Storage unavailable. Reset applies in memory only.')
                }
                load(samples)
                save(initial)
                go('Overview')
              }}
            >
              Reset workspace
            </button>
          </footer>
        </Dialog>
      )}
      {modal === 'Guide' && (
        <Dialog name="QuantLab guide" close={close}>
          <h3>Research. Simulate. Validate.</h3>
          <p>
            Start with a demo or import daily OHLCV prices in Market Explorer. The five demo runs
            use invented prices for illustration.
          </p>
          <p>
            Choose New backtest to set a strategy, costs and period. Open a saved run to make it the
            active portfolio. The orange line tracks your portfolio and the cyan line holds the
            primary instrument.
          </p>
          <p>
            Use Pipeline to inspect each stage and Reports to export a complete replay. A dash
            indicates an undefined statistic. All research stays in this browser.
          </p>
          <button className="primary" onClick={() => go('Pipeline')}>
            Explore pipeline
          </button>
        </Dialog>
      )}
      {note && (
        <div role="status" className="notice">
          {note}
        </div>
      )}
    </div>
  )
}
