// Session-only timing. Never add estimates from different clocks.
export class Timing {
  constructor() {
    this.samples = new Map()
  }
  reset() {
    this.samples.clear()
  }
  add(k, v) {
    if (!Number.isFinite(v) || v < 0) return
    if (!this.samples.has(k)) this.samples.set(k, [])
    const a = this.samples.get(k)
    a.push(v)
    if (a.length > 240) a.shift()
  }
  stats(k) {
    const a = this.samples
      .get(k)
      ?.slice()
      .sort((x, y) => x - y)
    if (!a?.length) return null
    return {
      count: a.length,
      median: a[Math.ceil(a.length * 0.5) - 1],
      p95: a[Math.ceil(a.length * 0.95) - 1],
    }
  }
}
