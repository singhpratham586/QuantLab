import { Bar } from './data'
import { Config } from './config'
import { Ledger, Side } from './ledger'
import { execute, priceFor } from './execution'
export type Order = {
  id: number
  signal: string
  date: string
  symbol: string
  side: Side
  qty: number
  status: 'Rejected' | 'Filled'
}
export function replay(c: Config, bars: Bar[], peer: Bar[], targets: number[]) {
  const book = new Ledger(c.capital)
  const orders: Order[] = []
  let last = 0
  const history = bars.map((bar, i) => {
    const index = i - c.delay,
      target = targets[index] ?? 0
    if (target !== last) {
      const trade = (symbol: string, side: Side, reference: number, qty: number) => {
        const id = orders.length + 1
        const order: Order = {
          id,
          symbol,
          side,
          date: bar.date,
          qty,
          signal: bars[index].date,
          status: 'Rejected',
        }
        orders.push(order)
        if (qty > 0) {
          execute(book, id, symbol, bar.date, side, qty, reference, c)
          order.status = 'Filled'
        }
      }
      if (book.qty)
        trade(book.symbol, 'Sell', book.symbol === c.symbol ? bar.open : peer[i].open, book.qty)
      if (target) {
        const open = target === 1 ? bar.open : peer[i].open
        const unit = priceFor(open, 'Buy', c) * (1 + c.fee / 10000)
        let qty = Math.floor((book.cash * (c.size / 100)) / unit)
        const gross = qty * priceFor(open, 'Buy', c)
        if (gross + (gross * c.fee) / 10000 > book.cash) qty--
        trade(target === 1 ? c.symbol : c.pair, 'Buy', open, qty)
      }
      last = target
    }
    return {
      date: bar.date,
      target: targets[i],
      ...book.mark(book.symbol && book.symbol !== c.symbol ? peer[i].close : bar.close),
    }
  })
  return { history, orders, fills: book.fills }
}
