import { Rack } from './audio.js'
import {
  harmony,
  clamp,
  beatLen,
  grid,
  snap,
  loopEvents,
  audible,
} from './music.js'
export function midi(p) {
  const ticks = 480,
    us = Math.round(60000000 / p.bpm)
  const messages = [[0, [255, 81, 3, us >> 16, (us >> 8) & 255, us & 255]]]
  for (let e of loopEvents(p)) {
    let ch = e.patch.engine === 'Bateria' ? 9 : e.track,
      start = Math.round(e.start * ticks)
    for (let n of e.notes) {
      n = Math.round(n)
      messages.push(
        [start, [144 + ch, n, clamp(Math.round(118 * e.x * e.volume), 1, 127)]],
        [start + Math.max(1, Math.round(e.dur * ticks)), [128 + ch, n, 0]],
      )
    }
    for (let pt of [e, ...e.auto]) {
      let at = start + Math.round((pt.dt || 0) * ticks)
      messages.push(
        [at, [176 + ch, 74, Math.round(pt.m * 127)]],
        [at, [176 + ch, 11, Math.round(pt.x * 127)]],
      )
    }
  }
  messages.push([p.bars * 4 * ticks, [255, 47, 0]])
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
export class Clock {
  constructor(p, change, checkpoint) {
    this.p = p
    this.change = change
    this.checkpoint = checkpoint
    this.held = new Map()
    this.flashes = []
    this.prev = []
    this.running = false
    this.rec = false
    this.wait = 0
    this.channels = new Set()
    setInterval(() => this.tick(), 18)
  }
  init() {
    if (!this.c) {
      this.c = new AudioContext({ latencyHint: 'interactive' })
      this.r = new Rack(this.c, this.p.volume)
      this.mix()
      this.origin = this.now
    }
    if (this.c.state !== 'running') this.c.resume()
  }
  get now() {
    return this.c?.currentTime || 0
  }
  get beat() {
    return (this.now - (this.origin || 0)) / beatLen(this.p)
  }
  mix() {
    if (!this.r) return
    this.r.master.gain.setTargetAtTime(this.p.volume, this.now, 0.01)
    this.r.tempo(this.p)
    this.p.tracks.forEach((t, i) =>
      this.r.buses[i].gain.setTargetAtTime(
        audible(this.p, t) ? t.vol : 0,
        this.now,
        0.01,
      ),
    )
  }
  start() {
    this.init()
    if (this.running) return
    this.offAll()
    this.mix()
    this.running = true
    this.origin = this.now + 0.035
    this.cursor = -0.0001
    this.tick()
    this.change()
  }
  record() {
    if (this.rec) {
      this.offAll()
      this.rec = false
    } else {
      this.start()
      this.checkpoint()
      this.rec = true
    }
    this.change()
  }
  stop() {
    this.offAll()
    this.running = this.rec = false
    this.r?.stop()
    this.flashes = []
    this.origin = this.now
    this.output?.clear()
    this.silence()
    this.change()
  }
  silence() {
    if (this.output)
      for (let i = 0; i < 16; i++) this.output.send([176 + i, 123, 0])
    this.channels.clear()
  }
  offAll(prefix = '') {
    for (let k of this.held.keys()) if (k.startsWith(prefix)) this.up(k, true)
  }
  send(e, t, dur) {
    if (!this.output || this.output.state === 'disconnected') return () => {}
    let port = this.output,
      ch = this.mpe
        ? Array.from({ length: 15 }, (_, i) => i + 1).find(
            (i) => !this.channels.has(i),
          ) || 1
        : e.patch.engine === 'Bateria'
          ? 9
          : e.track || 0
    this.channels.add(ch)
    const at = (s) => performance.now() + Math.max(0, s - this.now) * 1000
    e.notes.forEach((n) =>
      port.send(
        [144 + ch, Math.round(n), Math.max(1, Math.round(e.x * 120))],
        at(t),
      ),
    )
    const end = (s) => {
      e.notes.forEach((n) =>
        port.send([128 + ch, Math.round(n), 0], at(Math.max(t + 0.01, s))),
      )
      this.channels.delete(ch)
    }
    end.mod = (v) => {
      if (this.mpe) {
        port.send([176 + ch, 74, Math.round(clamp(v.m) * 127)])
        port.send([208 + ch, Math.round(clamp(v.x) * 127)])
      }
    }
    if (dur) end(t + dur)
    return end
  }
  down(id, i, x = 0.8, m = this.p.patch.morph, custom) {
    this.init()
    this.up(id)
    let p = this.p,
      b = this.beat,
      rep = p.arp !== 'Desligado'
    const notes = custom || harmony(p, i, Math.max(b, 0), this.prev)
    this.prev = notes
    let h = {
      i,
      x,
      m,
      notes,
      rep,
      step: 0,
      next: Math.ceil(b * p.division - 0.001),
      filter: 0,
      b: 0,
    }
    this.held.set(id, h)
    if (!rep) this.trigger(h, p.tempo === 'Estrita' ? snap(p, b, true) : b)
    else {
      if (p.tempo !== 'Estrita') {
        this.trigger(h, b, true)
        h.next = Math.ceil(b * p.division + 0.25)
      }
      this.tick()
    }
  }
  trigger(h, b, rep = false) {
    const p = this.p,
      beat = beatLen(p),
      len = p.bars * 4,
      t = Math.max(this.now, this.origin + b * beat),
      dur = rep ? p.gate / p.division : 0
    let notes = h.notes
    if (rep && p.arp !== 'Repetir') {
      let a =
        notes.length === 1 ? [notes[0], notes[0] + 7, notes[0] + 12] : notes
      if (p.arp === 'Desce') a = a.slice().reverse()
      if (p.arp === 'Pendular') a = a.concat(a.slice(1, -1).reverse())
      notes = [a[h.step++ % a.length]]
    }
    let e = {
      notes,
      x: h.x,
      m: h.m,
      b: h.b,
      filter: h.filter,
      patch: { ...p.patch },
      auto: [],
      dur,
      start: 0,
    }
    h.e = e
    h.voice = this.r.play(e, t, 4, this.lastNote)
    this.lastNote = notes[0]
    h.end = this.send(e, t, dur * beat)
    this.wait = (t - this.now) * 1000
    h.began = b
    h.saved = false
    if (this.rec) {
      let start = p.tempo === 'Só gravação' ? snap(p, b) : b
      e.start = ((Math.max(0, start) % len) + len) % len
      h.track = p.track
      h.saved = true
    }
    h.flash = { e, t, end: rep ? t + dur * beat : Infinity }
    this.flashes.push(h.flash)
    if (rep) {
      h.voice.release(t + dur * beat)
      this.save(h, dur)
    }
  }
  save(h, d) {
    if (!h.saved) return
    const e = h.e,
      t = this.p.tracks[h.track]
    e.dur = clamp(d, 0.04, this.p.bars * 4 - e.start)
    h.saved = false
    if (t.events.length < 2048) {
      t.events.push(e)
      this.change('event')
    } else this.change('full')
  }
  mod(id, v) {
    let h = this.held.get(id)
    if (!h) return
    Object.assign(h, v)
    if (!h.voice) return
    const when = Math.max(h.voice.t, this.now)
    h.voice.mod(h, when)
    h.end?.mod?.(h)
    let dt = this.beat - h.began
    if (
      h.saved &&
      dt >= (h.e.auto.at(-1)?.dt || 0) + 0.045 &&
      dt < this.p.bars * 4 - h.e.start
    )
      h.e.auto.push({ dt, m: h.m, x: h.x, filter: h.filter, b: h.b })
  }
  up(id, fast = false) {
    let h = this.held.get(id)
    if (!h) return
    this.held.delete(id)
    if (!h.rep && h.voice) {
      let t = Math.max(this.now, h.voice.t + 0.055)
      h.voice.release(t, fast)
      h.end(t)
      h.flash.end = t
      this.save(h, (t - h.voice.t) / beatLen(this.p))
    }
  }
  tick() {
    if (!this.c) return
    const p = this.p,
      beat = beatLen(p),
      b = this.beat,
      horizon = b + 0.085 / beat,
      len = p.bars * 4
    // Skip missed steps after a stall instead of replaying a burst of notes.
    this.flashes = this.flashes.filter((a) => a.end + 1.1 >= this.now)
    for (let h of this.held.values())
      if (h.rep) {
        h.next = Math.max(h.next, Math.floor(b * p.division))
        while (grid(p, h.next) < horizon) {
          const at = grid(p, h.next++)
          if (at > b - 0.04)
            this.trigger(
              h,
              at + (p.human * (Math.random() - 0.5) * 0.04) / beat,
              true,
            )
        }
      }
    if (!this.running) return
    let from = Math.max(this.cursor, b - 0.05)
    if (p.metro)
      for (let k = Math.ceil(from); k < horizon; k++)
        this.r.click(Math.max(this.now, this.origin + k * beat), k % 4 === 0)
    for (let e of loopEvents(p)) {
      let at = e.start + Math.ceil((from - e.start) / len) * len
      if (at >= horizon || at < 0) continue
      let t = Math.max(
        this.now,
        this.origin + at * beat + p.human * (Math.random() - 0.5) * 0.04,
      )
      this.r.event(e, t, beat)
      this.send(e, t, e.dur * beat)
      this.flashes.push({ e, t, end: t + e.dur * beat, track: e.track })
    }
    this.cursor = horizon
  }
}
