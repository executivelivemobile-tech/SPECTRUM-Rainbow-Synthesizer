import { beatLen, clamp, degree, grid, harmony, presets } from './music.js'

// Musical time is in quarter notes. Vibe uses 16 slots regardless of free quantization.
const phase = (p, k) =>
  grid({ division: 4, swing: p.swing, groove: p.groove }, k)
const laneFor = (p, f) => p.vibe.lanes[p.vibe.mode === 'shared' ? 10 : f]
export const enabled = (p, f) =>
  p.vibe.lanes[f].on && (p.vibe.solo < 0 || p.vibe.solo === f)
export const lane = (p) => laneFor(p, p.vibe.lane)
export const fingerName = (i) =>
  ['Polegar', 'Indicador', 'Médio', 'Anelar', 'Mínimo'][i % 5] +
  ' · ' +
  (i < 5 ? 'D' : 'E')
export const cell = (x) => clamp(Math.floor(x * 10), 0, 9)
const velocity = (y) => clamp(1 - 0.88 * y)
function pitch(p, x) {
  const u = clamp(x * 10 - 0.5, 0, 9),
    i = Math.floor(u)
  return degree(p, i) + (u - i) * (degree(p, i + 1) - degree(p, i))
}
export function preview(p, f, x, y) {
  const l = laneFor(p, f),
    patch = presets[l.preset] || p.patch
  return {
    patch,
    note:
      patch.engine === 'Bateria'
        ? 36 + cell(x)
        : clamp(degree(p, cell(x)) + l.shift * 12, 12, 120),
    level: velocity(y),
  }
}
export function edit(cells, i, j = i) {
  const value = cells[i] === 1 && i === j ? 0 : 1
  cells[i] = value
  for (let k = i + 1; k <= j; k++) cells[k] = 2
  for (let k = j + 1; cells[k] === 2; k++) cells[k] = 0
}
export function validVibe(v) {
  const bounded = (x, l, h) => Number.isFinite(x) && x >= l && x <= h
  const index = (x, l, h) => Number.isInteger(x) && bounded(x, l, h)
  return (
    !!v &&
    ['free', 'shared', 'fingers'].includes(v.mode) &&
    typeof v.fast === 'boolean' &&
    index(v.lane, 0, 9) &&
    index(v.solo, -1, 9) &&
    bounded(v.magnet, 0, 1) &&
    [0.5, 1, 2].includes(v.speed) &&
    typeof v.reverse === 'boolean' &&
    Array.isArray(v.lanes) &&
    v.lanes.length === 11 &&
    v.lanes.every(
      (l) =>
        l &&
        index(l.preset, -1, presets.length - 1) &&
        index(l.shift, -2, 2) &&
        typeof l.on === 'boolean' &&
        Array.isArray(l.cells) &&
        l.cells.length === 16 &&
        l.cells.every(
          (a, k) => index(a, 0, 2) && (a !== 2 || !!l.cells[k - 1]),
        ),
    ) &&
    Array.isArray(v.take) &&
    v.take.length <= 1024 &&
    v.take.every(
      (row) =>
        Array.isArray(row) &&
        row.length <= 10 &&
        row.every(
          (pt) =>
            Array.isArray(pt) &&
            pt.length === 3 &&
            index(pt[0], 0, 9) &&
            bounded(pt[1], 0, 1) &&
            bounded(pt[2], 0, 1),
        ),
    )
  )
}
// A two-part melody described only by positions. It follows the user's scale and grid.
const example = Array.from({ length: 256 }, (_, i) => {
  const a = [0, 2, 4, 4, 5, 7, 6, 4, 2, 4, 5, 7, 9, 7, 5, 4, 0],
    j = Math.floor(i / 16),
    t = i / 16 - j,
    u = (1 - Math.cos(t * Math.PI)) / 2
  const x =
    (a[j] * (1 - u) + a[j + 1] * u + 0.5 + 0.065 * Math.sin(i * 0.59)) / 10
  const row = [[1, x, 0.34 - 0.16 * Math.cos((i * Math.PI) / 32)]]
  if (j >= 8)
    row.push([6, ([0, 2, 0, 4][Math.floor((j - 8) / 2)] + 0.5) / 10, 0.63])
  return row
})
export function positions(v, src, b) {
  const data = src === 'demo' ? example : v.take,
    n = data.length
  if (!n) return []
  const t = (Math.max(0, b) * 32 * v.speed) % n,
    i = Math.floor(t),
    k = v.reverse ? n - 1 - i : i
  const next = data[k + (v.reverse ? -1 : 1)] || []
  return data[k].map(([f, x, y]) => {
    const pt = next.find((a) => a[0] === f)
    return [
      f,
      pt ? x + (pt[1] - x) * (t - i) : x,
      pt ? y + (pt[2] - y) * (t - i) : y,
    ]
  })
}
const cents = (p, h, x, dt) => {
  const step = degree(p, cell(x)),
    raw = pitch(p, x)
  if (Math.abs(x - h.anchor) > 0.0035) {
    h.anchor = x
    h.moved = dt
  }
  const pull = p.vibe.magnet * clamp((dt - h.moved - 0.09) / 0.16)
  // At onset, land on the scale even when the fingertip is off center.
  const offset =
    (h.first - pitch(p, h.x)) *
    clamp(1 - Math.abs(x - h.x) / 0.055) *
    (1 - pull)
  return clamp(
    (raw + (step - raw) * pull + offset - h.first) * 100,
    -4800,
    4800,
  )
}
export class Moves {
  constructor(clock) {
    this.c = clock
    this.p = clock.p
    this.inputs = new Map()
    this.active = new Map()
    this.previous = new Map()
    this.source = 'live'
    this.reset()
  }
  get demoBeats() {
    return example.length / (32 * this.p.vibe.speed)
  }
  get on() {
    return this.p.vibe.mode !== 'free'
  }
  reset() {
    this.next = 0
    this.step = -1
    this.capture = null
    this.view = []
    this.inputs.clear()
    this.active.clear()
    this.previous.clear()
  }
  // Retain boundary samples for timer callbacks that arrive after a block.
  contact(id, x, y, f) {
    if (!this.on || this.source !== 'live') return
    let a = this.inputs.get(id)
    if (!a) {
      if (f == null) {
        const preferred = this.p.vibe.lane
        f = Array.from({ length: 10 }, (_, i) => (preferred + i) % 10).find(
          (i) => ![...this.inputs.values()].some((v) => v.f === i && v.current),
        )
      }
      if (f == null) return
      this.inputs.set(id, (a = { f, history: [] }))
    }
    const pt = x == null ? null : [a.f, clamp(x), clamp(y)]
    a.current = pt
    a.history.push([this.c.running ? this.c.beat : -Infinity, pt])
    if (a.history.length > 24) a.history.shift()
    if (!this.c.running && !pt) this.inputs.delete(id)
  }
  lift(id) {
    if (this.inputs.has(id)) this.contact(id, null)
  }
  clear(prefix = '') {
    for (const id of this.inputs.keys())
      if (id.startsWith(prefix)) this.inputs.delete(id)
    const fingers = this.points(this.c.beat).map((pt) => pt[0])
    for (const [f] of this.active)
      if (!fingers.includes(f)) this.end(f, this.c.beat)
  }
  hands(slots) {
    const seen = new Set(),
      scale = (v) => (v - 0.5) * this.p.sensitivity + 0.5
    for (const { pts, side, palm } of slots) {
      for (let i = 0; i < 5; i++) {
        const f = i + (side === 'Direita' ? 0 : 5),
          id = 'hand' + f,
          j = 4 + i * 4
        const a = pts[j],
          b = pts[j - 2],
          d = pts[i ? 0 : 9],
          dist = (z) => Math.hypot(z.x - d.x, z.y - d.y)
        const x = scale(a.x),
          y = scale(a.y)
        if (
          x < 0 ||
          x > 1 ||
          y < 0 ||
          y > 1 ||
          dist(a) < dist(b) + palm * (i ? 0.11 : 0.045)
        )
          continue
        seen.add(id)
        this.contact(id, x, y, f)
      }
    }
    for (const [id, a] of this.inputs)
      if (id.startsWith('hand') && a.current && !seen.has(id)) this.lift(id)
  }
  points(b) {
    if (this.source !== 'live') return positions(this.p.vibe, this.source, b)
    const pts = new Map()
    for (const a of this.inputs.values()) {
      const pt = a.history.findLast(([at]) => at <= b)?.[1]
      if (pt) pts.set(a.f, pt)
    }
    return [...pts.values()]
  }
  begin() {
    this.previous.clear()
    this.next = 0
    this.step = -1
    for (const a of this.inputs.values()) a.history = [[-Infinity, a.current]]
  }
  // The compatibility detector shares the main thread with the sequencer.
  // Give a nearby boundary priority before beginning a blocking video inference.
  nextBlockMs() {
    return (phase(this.p, this.next) - this.c.beat) * beatLen(this.p) * 1000
  }
  startCapture() {
    const c = this.c
    c.stop()
    c.checkpoint()
    this.source = 'live'
    this.capture = []
    c.start()
  }
  end(f, b) {
    const h = this.active.get(f)
    if (!h) return
    this.active.delete(f)
    const c = this.c,
      d = Math.max(0.012, Math.min(h.until, b) - h.began),
      t = h.voice.t + d * beatLen(this.p)
    h.voice.release(t)
    h.end(t)
    h.flash.end = t
    c.save(h, d)
  }
  release(b = this.c.beat) {
    for (const f of this.active.keys()) this.end(f, b)
  }
  attack(k, b) {
    const p = this.p,
      c = this.c,
      step = k % 16,
      beat = beatLen(p),
      t = Math.max(c.now, c.origin + b * beat)
    this.step = step
    let measured = false
    for (const [f, x, y] of this.points(b)) {
      const l = laneFor(p, f)
      if (!enabled(p, f) || l.cells[step] !== 1) continue
      this.end(f, b)
      let n = 1
      while (l.cells[step + n] === 2) n++
      const { patch, level } = preview(p, f, x, y),
        i = cell(x),
        dr = patch.engine === 'Bateria'
      const previous = this.previous.get(f)
      const chord = harmony({ ...p, patch }, i, b, previous?.chord)
      const notes = chord.map((a) =>
        dr ? a : clamp(a + l.shift * 12, 12, 120),
      )
      const end = phase(p, k + n),
        until = end - (1 - p.gate) * (end - phase(p, k + n - 1))
      const e = {
        notes,
        x: level,
        m: patch.morph,
        b: 0,
        filter: 0,
        patch: { ...patch },
        auto: [],
        start: b % (4 * p.bars),
        dur: until - b,
        finger: f,
      }
      if (dr) this.previous.delete(f)
      else {
        if (previous && (patch.glide || presets[patch.blend]?.glide))
          e.from = previous.root
        this.previous.set(f, { chord, root: notes[0] })
      }
      if (!measured) {
        c.wait = Math.max(0, c.now - (c.origin + b * beat)) * 1000
        c.timing?.add('attack', c.wait)
        measured = true
      }
      const voice = c.r.play(e, t, 4, e.from),
        flash = { e, t, end: t + (until - b) * beat }
      c.flashes.push(flash)
      const h = {
        e,
        voice,
        flash,
        began: b,
        until,
        first: degree(p, i),
        x,
        anchor: x,
        moved: 0,
        follow: n > 1 && !dr,
        saved: c.rec,
        track: p.track,
        end: c.send(e, t),
        last: 0,
      }
      this.active.set(f, h)
    }
  }
  tick() {
    const c = this.c,
      p = this.p,
      b = c.beat,
      beat = beatLen(p)
    if (!this.on || !c.running || b < 0) return
    if (this.source === 'demo' && b >= this.demoBeats && c.stop) return c.stop()
    if (this.capture) {
      const len = p.bars * 128
      while (this.capture.length < len && this.capture.length / 32 <= b) {
        this.capture.push(
          this.points(this.capture.length / 32).map(([f, x, y]) => [
            f,
            +x.toFixed(4),
            +y.toFixed(4),
          ]),
        )
      }
      if (b >= len / 32) {
        const ok = this.capture.some((row) => row.length)
        if (ok) {
          p.vibe.take = this.capture
          this.source = 'take'
          this.inputs.clear()
          p.vibe.reverse = false
          p.vibe.speed = 1
        }
        this.capture = null
        c.change(ok ? 'captured' : 'empty')
      }
    }
    this.next = Math.max(this.next, Math.floor(b * 4) - 1)
    while (phase(p, this.next) <= b + 1e-8) {
      const k = this.next++,
        at = phase(p, k)
      if ((b - at) * beat < 0.045) this.attack(k, at)
      else {
        this.step = k % 16
        c.timing?.add('late', 1)
      }
    }
    const pts = (this.view = this.points(b))
    for (const [f, h] of this.active) {
      const pt = pts.find((a) => a[0] === f)
      if (!pt || !enabled(p, f) || b >= h.until) {
        this.end(f, b)
        continue
      }
      const dt = b - h.began
      if (!h.follow || (dt - h.last) * beat < (p.vibe.fast ? 0.006 : 0.011))
        continue
      const [, x, y] = pt,
        bend = cents(p, h, x, dt * beat)
      const v = {
        dt,
        x: velocity(y),
        m: clamp(h.e.m + (velocity(y) - h.e.x) * 0.25),
        b: bend,
        filter: 0,
      }
      const last = h.e.auto.at(-1) || h.e
      if (Math.abs(last.x - v.x) < 0.003 && Math.abs(last.b - bend) < 0.7)
        continue
      h.last = dt
      h.e.auto.push(v)
      h.voice.mod(v, c.now)
      h.end.mod?.(v)
    }
    for (const [id, a] of this.inputs)
      if (!a.current && a.history.at(-1)[0] < b - 0.2) this.inputs.delete(id)
  }
}
// Render a trajectory with the same sequencer as the live instrument, without audio I/O.
export function freeze(p, source) {
  if (source === 'live' || p.vibe.mode === 'free') return []
  const out = [],
    c = {
      p,
      now: 0,
      beat: 0,
      origin: 0,
      rec: true,
      running: true,
      flashes: [],
      r: { play: (_, t) => ({ t, release() {}, mod() {} }) },
      send: () => () => {},
      save(h, d) {
        h.e.dur = d
        out.push(h.e)
      },
    }
  const m = new Moves(c)
  m.source = source
  for (let j = 0; j < p.bars * 4 * 128; j++) {
    c.beat = j / 128
    c.now = c.beat * beatLen(p)
    m.tick()
  }
  m.release(p.bars * 4)
  return out
}
