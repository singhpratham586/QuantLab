export type Side = 'Buy' | 'Sell'
export type Fill = {
  id: number
  date: string
  symbol: string
  side: Side
  qty: number
  price: number
  fee: number
  cost: number
  pnl: number | null
}
export class Ledger {
  cash: number
  basis = 0
  qty = 0
  realized = 0
  symbol = ''
  fills: Fill[] = []
  private seen = new Set<number>()
  constructor(readonly initial: number) {
    this.cash = initial
  }
  fill(order: Omit<Fill, 'pnl'>) {
    const { qty, fee, price, side, id, symbol } = order
    if (this.seen.has(id)) throw Error('Duplicate fill.')
    if (
      !Number.isSafeInteger(qty) ||
      qty <= 0 ||
      !Number.isFinite(price * qty + fee) ||
      price <= 0 ||
      fee < 0
    )
      throw Error('Invalid order.')
    if (this.qty && this.symbol !== symbol) throw Error('Close the current position first.')
    let pnl = null
    if (side === 'Buy') {
      const paid = qty * price + fee
      if (paid > this.cash) throw Error('Insufficient cash.')
      this.basis += paid
      this.cash -= paid
      this.qty += qty
      this.symbol = symbol
    } else {
      if (qty > this.qty) throw Error('Insufficient holdings.')
      const proceeds = price * qty - fee,
        basis = this.basis * (qty / this.qty)
      pnl = proceeds - basis
      this.cash += proceeds
      this.realized += pnl
      this.basis -= basis
      this.qty -= qty
      if (!this.qty) this.symbol = ''
    }
    this.seen.add(id)
    this.fills.push({ ...order, pnl })
    this.mark(price)
  }
  mark(price: number) {
    const value = price * this.qty,
      equity = this.cash + value,
      unrealized = value - this.basis
    if (
      this.cash < 0 ||
      !Number.isFinite(equity) ||
      Math.abs(this.initial + this.realized + unrealized - equity) > 1e-7 * Math.max(1, equity)
    )
      throw Error('Ledger failed reconciliation.')
    return {
      equity,
      cash: this.cash,
      value,
      qty: this.qty,
      symbol: this.symbol,
      average: this.qty ? this.basis / this.qty : 0,
      realized: this.realized,
      unrealized,
      exposure: value / equity,
    }
  }
}
