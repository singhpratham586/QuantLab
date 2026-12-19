import { columns, Series } from './data'
import { normalize } from './normalize'
export function parseCsv(raw: string, ticker: string, adjustment: Series['adjustment']) {
  const [header, ...lines] = raw.trim().split(/\r?\n/)
  const cells = (line: string) => line.split(',').map((x) => x.trim().replace(/^"([^"]*)"$/, '$1'))
  const keys = cells(header.toLowerCase())
  if (columns.some((k) => !keys.includes(k)) || new Set(keys).size !== keys.length)
    throw Error('Expected unique date, open, high, low, close and volume columns.')
  return normalize(
    ticker.trim().toUpperCase(),
    'Local CSV',
    adjustment,
    lines.map((line, i) => {
      const row = cells(line)
      const [date, ...nums] = columns.map((k) => row[keys.indexOf(k)])
      if (
        row.length !== keys.length ||
        nums.some((x) => !x || !/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(x))
      )
        throw Error('Missing or invalid field at row ' + (i + 2))
      const [open, high, low, close, volume] = nums.map(Number)
      return { date, open, high, low, close, volume }
    }),
  )
}
export const toCsv = (s: Series) =>
  [columns.join(','), ...s.bars.map((b) => columns.map((k) => b[k]).join(','))].join('\n')
