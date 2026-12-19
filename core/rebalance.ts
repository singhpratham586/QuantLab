import { sum } from './stats'
export function rebalance(prices: number[][], weights: number[], feeBps: number, interval = 21) {
  const fee = feeBps / 1e4
  let total = 1 / (1 + fee),
    legs = weights.map((w) => w * total),
    cost = total * fee
  const equity = [1]
  for (let t = 1; t < prices[0].length; t++) {
    legs = legs.map((v, i) => (v * prices[i][t]) / prices[i][t - 1])
    total = sum(legs)
    if (t % interval === 0 && t < prices[0].length - 1) {
      const charge = sum(legs.map((v, i) => Math.abs(v - total * weights[i]))) * fee
      total -= charge
      cost += charge
      legs = weights.map((w) => w * total)
    }
    equity.push(total)
  }
  return { cost, equity, total: total - 1 }
}
