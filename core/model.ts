import { Run, run } from './engine'
import { features } from './ml'
import { Series } from './data'
import { mean, sd } from './stats'
import { dot } from './portfolio'
export function model(r: Run, data: Series[], logistic: boolean, mask: boolean[]) {
  if (r.bars.length < 100 || !mask.some(Boolean))
    throw Error('Choose a feature and at least 100 sessions.')
  const rows = features(r.bars),
    cut = Math.floor(rows.length * 0.75)
  const train = rows.slice(0, cut - 2),
    test = rows.slice(cut)
  const centers = mask.map((_, k) => mean(train.map((a) => a.x[k])))
  const scales = mask.map((_, k) => sd(train.map((a) => a.x[k])) || 1)
  const transform = (x: number[]) => [
    1,
    ...x.map((v, k) => (mask[k] ? (v - centers[k]) / scales[k] : 0)),
  ]
  const X = train.map((a) => transform(a.x)),
    w = X[0].map(() => 0)
  function pred(x: number[]) {
    const z = dot(w, x)
    return logistic ? 1 / (1 + Math.exp(-z)) : z
  }
  for (let i = 0; i < 120; i++) {
    const g = w.map(() => 0)
    X.forEach((x, j) => {
      const y = train[j].y
      const e = pred(x) - (logistic ? +(y > 0) : y)
      x.forEach((v, k) => (g[k] += v * e))
    })
    w.forEach((v, j) => (w[j] -= 0.08 * (g[j] / train.length + 0.001 * v)))
  }
  const predictions = test.map((a) => pred(transform(a.x))),
    targets = predictions.map((v) => +(v > (logistic ? 0.5 : 0)))
  const start = test[0].at
  const result = run(
    { ...r.c, strategy: 'Buy & Hold', start: r.bars[start].date, delay: 1 },
    data,
    [...targets, 0, 0],
  )
  const actual = test.map((a) => a.y)
  const score = (p: number[]) =>
    logistic
      ? mean(p.map((v, i) => +(v > 0.5 === actual[i] > 0)))
      : Math.sqrt(mean(p.map((v, i) => (v - actual[i]) ** 2)))
  return {
    result,
    weights: w.slice(1),
    score: score(predictions),
    baseline: score(test.map(() => (logistic ? 1 : 0))),
    n: train.length,
    test: test.length,
    cut,
    centers,
  }
}
