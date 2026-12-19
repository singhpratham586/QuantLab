import { performance } from 'node:perf_hooks'
import { run } from '../core/engine'
import { samples } from '../core/samples'
import { defaults } from '../core/config'

const n = 100
for (let i = 0; i < 5; i++) run(defaults, samples)
const heap = process.memoryUsage().heapUsed
let count = 0
const start = performance.now()
for (let i = 0; i < n; i++) count += run(defaults, samples).history.length
const elapsed = performance.now() - start
const lookup = performance.now()
let hits = 0
for (let i = 0; i < 100000; i++) if (samples.find((s) => s.symbol === defaults.symbol)) hits++
console.log(
  JSON.stringify(
    {
      node: process.version,
      runs: n,
      bars: count,
      elapsedMs: elapsed,
      barsPerSecond: (count * 1000) / elapsed,
      netHeapBytes: process.memoryUsage().heapUsed - heap,
      lookupMsPerCall: (performance.now() - lookup) / hits,
      peakRssKiB: process.resourceUsage().maxRSS,
    },
    null,
    2,
  ),
)
