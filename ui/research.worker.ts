import { run } from '../core/engine'
self.onmessage = ({ data }) => {
  try {
    self.postMessage({ result: run(data.c, data.series) })
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'Simulation failed.' })
  }
}
