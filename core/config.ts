export const names = [
  'MA Crossover',
  'RSI Reversal',
  'Momentum',
  'Mean Reversion',
  'Bollinger Bands',
  'MACD',
  'Pairs Rotation',
  'Buy & Hold',
  'Custom Rule',
] as const
export type Strategy = (typeof names)[number]
export type Config = {
  strategy: Strategy
  symbol: string
  pair: string
  start: string
  end: string
  capital: number
  size: number
  fee: number
  spread: number
  slippage: number
  delay: number
  fast: number
  slow: number
  threshold: number
}
export const defaults: Config = {
  strategy: 'MA Crossover',
  symbol: 'SPY',
  pair: 'QQQ',
  start: '2024-01-01',
  end: '2025-12-31',
  capital: 100000,
  size: 95,
  fee: 1,
  spread: 2,
  slippage: 2,
  delay: 1,
  fast: 12,
  slow: 36,
  threshold: 30,
}
export function validate(c: Config) {
  if (!names.includes(c.strategy)) throw Error('Choose a strategy.')
  const range = (x: number, a: number, b: number, int = false) =>
    Number.isFinite(x) && x >= a && x <= b && (!int || Number.isInteger(x))
  if (!range(c.capital, 1, 1e9) || !range(c.size, 0.01, 100))
    throw Error('Capital must be $1 to $1B and allocation 0.01–100%.')
  if (
    ![c.fee, c.spread, c.slippage].every((v) => range(v, 0, 1000)) ||
    !range(c.delay, 1, 30, true)
  )
    throw Error('Use costs of 0–1000 bps and a delay of 1–30 bars.')
  if (!range(c.fast, 2, 249, true) || !range(c.slow, 3, 250, true) || c.fast >= c.slow)
    throw Error('Fast must be shorter than slow. Use whole periods from 2 to 250.')
  if (!range(c.threshold, 1, 49)) throw Error('Use an RSI threshold of 1–49.')
  if (c.strategy === 'Pairs Rotation' && c.pair === c.symbol)
    throw Error('Use distinct pair symbols.')
}
