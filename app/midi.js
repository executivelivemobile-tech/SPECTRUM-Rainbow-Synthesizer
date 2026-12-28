import { loopEvents, clamp, beatLen } from './music.js'

const members = Array.from({ length: 15 }, (_, i) => i + 1).filter(
  (i) => i !== 9,
)
const byte = (x) => Math.round(clamp(x) * 127)
const range = 48
export function controls(ch, v) {
  const bend = clamp(Math.round(8192 + (8192 * v.b) / (100 * range)), 0, 16383)
  return [
    [224 + ch, bend & 127, bend >> 7],
    [176 + ch, 74, byte(v.m)],
    [176 + ch, 11, byte(v.x)],
    [208 + ch, byte(v.x)],
  ]
}
function setup(ch) {
  return [
    [101, 0],
    [100, 0],
    [6, range],
    [38, 0],
    [101, 127],
    [100, 127],
  ].map((pair) => [176 + ch, ...pair])
}
const expressive = (e) => e.finger != null || e.b || e.auto.some((a) => a.b)
const channel = (ends, t) => members.find((i) => !(ends[i] > t))
export function send(c, e, t, dur) {
  const port = c.output
  if (
    c.song ||
    c.moves?.source === 'demo' ||
    !port ||
    port.state === 'disconnected'
  )
    return () => {}
  const drum = e.patch.engine === 'Bateria',
    poly = !drum && (c.mpe || expressive(e))
  const ch = drum ? 9 : poly ? channel(c.channels, t) : 0
  if (ch == null) return () => {}
  const time = (s) => performance.now() + Math.max(0, s - c.now) * 1000
  const batch = (arr, s) => {
    if (port !== c.output || port.state === 'disconnected') return
    const at = time(s)
    for (const msg of arr) port.send(msg, at)
  }
  if (poly) {
    c.channels[ch] = Infinity
    batch([...setup(ch), ...controls(ch, e)], t)
  }
  const notes = (cmd) =>
    e.notes.map((n) => [
      cmd + ch,
      Math.round(n),
      cmd === 144 ? Math.max(1, byte(e.x)) : 0,
    ])
  batch(notes(144), t)
  const end = (s) => {
    const at = Math.max(t + 0.005, s)
    batch(notes(128), at)
    if (poly) {
      batch([[224 + ch, 0, 64]], at)
      if (port === c.output) c.channels[ch] = at
    }
  }
  if (poly) end.mod = (v, at = c.now) => batch(controls(ch, v), at)
  if (dur) {
    for (const pt of e.auto)
      if (pt.dt < e.dur) end.mod?.(pt, t + pt.dt * beatLen(c.p))
    end(t + dur)
  }
  return end
}
export function midi(p) {
  const ticks = 480,
    us = Math.round(60000000 / p.bpm),
    lastTick = p.bars * 4 * ticks
  const messages = [[0, [255, 81, 3, us >> 16, (us >> 8) & 255, us & 255]]],
    ends = []
  const events = loopEvents(p)
      .filter((e) => e.volume > 0)
      .sort((a, b) => a.start - b.start),
    poly = events.some(expressive)
  for (const e of events) {
    const start = Math.round(e.start * ticks),
      end = Math.min(lastTick, start + Math.max(1, Math.round(e.dur * ticks)))
    if (start >= end) continue
    const drum = e.patch.engine === 'Bateria'
    const ch = drum ? 9 : poly ? channel(ends, start) : e.track
    if (ch == null) throw Error('polyphony')
    if (poly && !drum) {
      if (ends[ch] == null) for (const a of setup(ch)) messages.push([0, a])
      ends[ch] = end
      for (const v of [e, ...e.auto]) {
        const at = start + Math.round((v.dt || 0) * ticks)
        if (at < end) for (const a of controls(ch, v)) messages.push([at, a])
      }
    } else
      for (const pt of [e, ...e.auto]) {
        const at = start + Math.round((pt.dt || 0) * ticks)
        if (at < end)
          messages.push(
            [at, [176 + ch, 74, byte(pt.m)]],
            [at, [176 + ch, 11, byte(pt.x)]],
          )
      }
    for (let n of e.notes) {
      n = Math.round(n)
      messages.push(
        [start, [144 + ch, n, clamp(Math.round(118 * e.x * e.volume), 1, 127)]],
        [end, [128 + ch, n, 0]],
      )
    }
    if (poly && !drum) messages.push([end, [224 + ch, 0, 64]])
  }
  messages.push([lastTick, [255, 47, 0]])
  const bytes = []
  let last = 0
  for (let [t, data] of messages.sort((a, b) => a[0] - b[0])) {
    let v = t - last,
      arr = [v & 127]
    while ((v >>= 7)) arr.unshift((v & 127) | 128)
    bytes.push(...arr, ...data)
    last = t
  }
  const n = bytes.length
  return new Blob(
    [
      new Uint8Array([
        77,
        84,
        104,
        100,
        0,
        0,
        0,
        6,
        0,
        0,
        0,
        1,
        1,
        224,
        77,
        84,
        114,
        107,
        n >>> 24,
        (n >>> 16) & 255,
        (n >>> 8) & 255,
        n & 255,
        ...bytes,
      ]),
    ],
    { type: 'audio/midi' },
  )
}
