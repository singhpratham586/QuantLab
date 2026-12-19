import { Bar } from './data'
import { mean, returns, sd } from './stats'
export const columns = ['Return', '5-bar trend', 'Volatility', 'Volume', 'MA distance']
export function features(bars: Bar[]) {
  const p = bars.map((b) => b.close)
  return bars.slice(20, -2).map((b, i) => {
    const past = p.slice(i, i + 21)
    return {
      at: i + 20,
      x: [
        b.close / p[i + 19] - 1,
        b.close / p[i + 15] - 1,
        sd(returns(past)),
        b.volume / (mean(bars.slice(i, i + 20).map((x) => x.volume)) || 1) - 1,
        b.close / mean(past) - 1,
      ],
      y: bars[i + 22].open / bars[i + 21].open - 1,
    }
  })
}
