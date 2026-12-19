import { Config, Strategy } from './config'
import { ema, rolling, rsi, zscore } from './features'
type Rule = (prices: number[], c: Config, peer: number[]) => number[]
const state = (x: number[], enter: number, exit: number) => {
  let held = 0
  return x.map((v) => (held = v <= enter ? 1 : v >= exit ? 0 : held))
}
export const rules: Record<Strategy, Rule> = {
  'Buy & Hold': (x) => x.map(() => 1),
  'MA Crossover': (x, c) => {
    const f = rolling(x, c.fast)
    return rolling(x, c.slow).map((v, i) => +(f[i] > v))
  },
  Momentum: (x, c) => x.map((v, i) => +(v > x[i - c.fast])),
  'RSI Reversal': (x, c) => state(rsi(x, c.fast), c.threshold, 100 - c.threshold),
  'Mean Reversion': (x, c) => state(zscore(x, c.slow), -1, 0),
  'Bollinger Bands': (x, c) => state(zscore(x, c.slow), -2, 0),
  MACD: (x, c) => {
    const slow = ema(x, c.slow),
      line = ema(x, c.fast).map((v, i) => v - slow[i])
    return ema(line, 9).map((v, i) => +(i >= c.slow + 7 && line[i] > v))
  },
  'Custom Rule': (x, c) => {
    const strength = rsi(x, c.fast)
    return rolling(x, c.slow).map((m, i) => +(x[i] > m && strength[i] >= 100 - c.threshold))
  },
  'Pairs Rotation': (x, c, y) => {
    const z = zscore(
      x.map((v, i) => Math.log(v / y[i])),
      c.slow,
    )
    let target = 0
    return z.map((v) => (target = v <= -1 ? 1 : v >= 1 ? 2 : target))
  },
}
