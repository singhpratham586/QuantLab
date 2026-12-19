import { Bar, Series, iso, fingerprint, columns } from './data'
export function normalize(
  symbol: string,
  source: string,
  adjustment: Series['adjustment'],
  rows: Bar[],
): Series {
  if (!/^[A-Z0-9][A-Z0-9._-]{0,11}$/.test(symbol))
    throw Error('Enter a short ticker using letters or numbers.')
  if (!['synthetic', 'adjusted', 'unadjusted'].includes(adjustment))
    throw Error('Select a price basis.')
  if (rows.length < 2 || rows.length > 10000) throw Error('Provide 2 to 10,000 daily bars.')
  const seen = new Map<string, Bar>()
  rows.forEach((row, i) => {
    const { date, open, high, low, close, volume } = row
    iso(date)
    if (
      ![open, high, low, close, volume].every(Number.isFinite) ||
      low < 0.000001 ||
      high > 1e9 ||
      low > Math.min(open, close) ||
      high < Math.max(open, close) ||
      volume < 0 ||
      volume > 1e16
    )
      throw Error('Invalid OHLCV at row ' + (i + 2))
    seen.set(date, Object.fromEntries(columns.map((k) => [k, row[k]])) as Bar)
  })
  const bars = [...seen.values()].sort((a, b) => a.date.localeCompare(b.date))
  if (bars.length < 2) throw Error('At least two distinct dates are required.')
  let gaps = 0
  for (let i = 1; i < bars.length; i++) {
    const end = Date.parse(bars[i].date)
    const start = Date.parse(bars[i - 1].date)
    if (end - start > 365 * 86400000) throw Error('Dates are separated by more than one year.')
    for (let t = start + 86400000; t < end; t += 86400000)
      if (![0, 6].includes(new Date(t).getUTCDay())) gaps++
  }
  return {
    symbol,
    source,
    adjustment,
    bars,
    gaps,
    duplicates: rows.length - bars.length,
    version: fingerprint([symbol, adjustment, bars]),
  }
}
