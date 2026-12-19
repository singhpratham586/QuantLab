import { Series } from './data'
import { Ledger, Side } from './ledger'
import { execute } from './execution'
import { defaults } from './config'
export type Ticket = { side: Side; qty: number; index: number }
export function paper(s: Series, tickets: Ticket[], now: number) {
  const book = new Ledger(defaults.capital)
  tickets.forEach(({ index, qty, side }, i) => {
    if (index > now || !s.bars[index] || !Number.isSafeInteger(qty) || qty < 1)
      throw Error('Enter a positive whole number of shares.')
    const bar = s.bars[index]
    execute(book, i + 1, s.symbol, bar.date, side, qty, bar.open, defaults)
  })
  return { fills: book.fills, ...book.mark(s.bars[now].close) }
}
