import { Fill } from './ledger'
import { returns, ratio, mean, sd, sum, covariance, correlation } from './stats'
import { drawdowns, risk } from './risk'
export function metrics(values: number[], benchmark: number[], fills: Fill[]) {
  const r = returns(values),
    b = returns(benchmark),
    draw = drawdowns(values),
    annual = 252
  const total = values.at(-1)! / values[0] - 1,
    base = benchmark.at(-1)! / benchmark[0] - 1
  const result = (1 + total) ** (annual / r.length) - 1
  const cagr = Number.isFinite(result) ? result : null
  const beta = ratio(covariance(r, b), covariance(b, b))
  const trades = fills.map((f) => f.pnl).filter((x): x is number => x !== null)
  const wins = trades.filter((x) => x > 0),
    losses = trades.filter((x) => x < 0)
  return {
    ...draw,
    ...risk(r),
    total,
    base,
    excess: total - base,
    cagr,
    annualMean: mean(r) * annual,
    sharpe: ratio(mean(r) * Math.sqrt(annual), sd(r)),
    sortino: ratio(mean(r) * Math.sqrt(annual), Math.sqrt(mean(r.map((x) => Math.min(0, x) ** 2)))),
    calmar: cagr === null ? null : ratio(cagr, -draw.maxDrawdown),
    beta,
    alpha: beta === null ? null : annual * (mean(r) - beta * mean(b)),
    correlation: correlation(r, b),
    count: trades.length,
    winRate: ratio(wins.length, trades.length),
    profitFactor: ratio(sum(wins), -sum(losses)),
    avgWin: wins.length ? mean(wins) : null,
    avgLoss: losses.length ? mean(losses) : null,
    expectancy: trades.length ? mean(trades) : null,
    cost: sum(fills.map((f) => f.cost)),
    fees: sum(fills.map((f) => f.fee)),
    turnover: sum(fills.map((f) => f.qty * f.price)) / mean(values),
  }
}
