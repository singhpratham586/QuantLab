export function random(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return (state + 0.5) / 4294967296
  }
}
export const normal = (u: () => number) =>
  Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u())
