import { Config } from './config'
import { Ledger, Side } from './ledger'
type Costs = Pick<Config, 'spread' | 'fee' | 'slippage'>
export function priceFor(reference: number, side: Side, c: Costs) {
  return reference * (1 + ((side === 'Buy' ? 1 : -1) * (c.spread / 2 + c.slippage)) / 10000)
}
export function execute(
  book: Ledger,
  id: number,
  symbol: string,
  date: string,
  side: Side,
  qty: number,
  reference: number,
  c: Costs,
) {
  const price = priceFor(reference, side, c),
    fee = (price * qty * c.fee) / 10000
  const cost = fee + Math.abs(price - reference) * qty
  book.fill({ id, date, symbol, side, qty, price, fee, cost })
}
