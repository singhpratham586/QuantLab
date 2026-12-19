import {
  Database,
  SlidersHorizontal,
  ChartNoAxesCombined,
  FlaskConical,
  ShieldCheck,
  FileChartColumn,
  Workflow,
  Check,
  ChevronRight,
} from 'lucide-react'
import { Workspace } from './session'
import { Panel, LinkButton, fmt, money, pct, Values } from './common'
import { useState } from 'react'
import { engineVersion } from '../core/engine'
export function Pipeline({ w, full = false }: { w: Workspace; full?: boolean }) {
  const { r, go, data } = w,
    s = data.find((a) => a.symbol === r.c.symbol)!
  const [index, set] = useState(0)
  const stages = [
    {
      name: 'Market data',
      Icon: Database,
      color: '#57c9eb',
      value: fmt(r.bars.length, 0) + ' bars',
      page: 'Market Explorer',
      steps: ['Data source', 'Ingestion', 'Validation & normalization', 'Historical storage'],
      detail:
        s.source +
        ' · ' +
        s.symbol +
        ' · ' +
        s.adjustment +
        '. ' +
        s.duplicates +
        ' duplicates replaced. ' +
        s.gaps +
        ' weekday gaps in the full dataset. Version ' +
        s.version +
        '.',
    },
    {
      name: 'Features',
      Icon: SlidersHorizontal,
      color: '#ad90ff',
      value: 'Daily · 1D',
      page: 'Strategy Lab',
      steps: ['Feature engineering'],
      detail:
        'Trailing observations only. ' +
        r.c.fast +
        ' / ' +
        r.c.slow +
        ' bar lookbacks where applicable. Indicators warm up inside the date range.',
    },
    {
      name: 'Strategy',
      Icon: FlaskConical,
      color: '#ff9a4c',
      value: r.c.strategy,
      page: 'Strategy Lab',
      steps: ['Strategy engine', 'Signal generation'],
      detail:
        r.c.strategy +
        ' generated ' +
        r.history.filter((x) => x.target).length +
        ' invested targets. Maximum entry allocation ' +
        r.c.size +
        '%.',
    },
    {
      name: 'Backtest',
      Icon: ChartNoAxesCombined,
      color: '#5cdaba',
      value: r.fills.length + ' fills',
      page: 'Backtests',
      steps: ['Execution', 'Portfolio accounting'],
      detail:
        'Signals wait ' +
        r.c.delay +
        ' bar(s) before trading at the open. ' +
        money(r.m.cost) +
        ' modeled costs including spread, commission and slippage.',
    },
    {
      name: 'Risk analysis',
      Icon: ShieldCheck,
      color: '#ff778e',
      value: fmt(r.m.sharpe) + ' Sharpe',
      page: 'Risk Intelligence',
      steps: ['Risk engine', 'Performance analytics'],
      detail:
        'Peak-to-trough drawdown ' +
        pct(r.m.maxDrawdown) +
        '. Historical one-day 95% expected shortfall ' +
        pct(r.m.es95) +
        '.',
    },
    {
      name: 'Report',
      Icon: FileChartColumn,
      color: '#75adff',
      value: 'Ready',
      page: 'Reports',
      steps: ['Research report', 'Interactive frontend'],
      detail:
        'Export run ' +
        r.id +
        ' with bars, orders, fills, positions and assumptions. Engine ' +
        engineVersion +
        '.',
    },
  ]
  const current = stages[index]
  return (
    <>
      <Panel
        name={
          <>
            <Workflow size={18} className="accent" />
            Research pipeline
          </>
        }
        cls="pipeline"
        action={
          full ? (
            <span className="status">
              <b />
              Completed
            </span>
          ) : (
            <LinkButton onClick={() => go('Pipeline')}>View pipeline</LinkButton>
          )
        }
      >
        <div className="nodes">
          {stages.map(({ Icon, name, value, color, page }, i) => (
            <div key={name} style={{ '--node': color } as React.CSSProperties}>
              <button
                onClick={() => (full ? set(i) : go(page))}
                aria-pressed={full ? i === index : undefined}
              >
                <span>
                  <Icon />
                  <i>
                    <Check size={9} />
                  </i>
                </span>
                <strong>{name}</strong>
                <small>{value}</small>
              </button>
              {i < 5 && (
                <div className="connector">
                  <i style={{ animationDelay: -i * 0.4 + 's' }} />
                  <ChevronRight size={14} />
                </div>
              )}
            </div>
          ))}
        </div>
      </Panel>
      {full && (
        <Panel
          name={current.name}
          action={<LinkButton onClick={() => go(current.page)}>Open {current.page}</LinkButton>}
        >
          <div className="steps">
            {current.steps.map((s, i) => (
              <span key={s}>
                <Check size={14} />
                {s}
              </span>
            ))}
          </div>
          <p>{current.detail}</p>
          <Values
            rows={[
              ['Run ID', r.id],
              ['Period', r.c.start + ' – ' + r.c.end],
              ['Ending equity', money(r.equity.at(-1)!)],
            ]}
          />
        </Panel>
      )}
    </>
  )
}
