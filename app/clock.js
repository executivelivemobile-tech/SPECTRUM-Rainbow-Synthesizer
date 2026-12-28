import { Timing } from './timing.js'
import { Rack } from './audio.js'
import {
  harmony,
  presets,
  clamp,
  beatLen,
  grid,
  snap,
  loopEvents,
  audible,
} from './music.js'
import { Moves } from './vibe.js'
import { send } from './midi.js'
export { midi } from './midi.js'
export class Clock {
  constructor(p, change, checkpoint) {
    this.p = p
    this.change = change
    this.checkpoint = checkpoint
    this.held = new Map()
    this.flashes = []
    this.prev = []
    this.running = false
    this.song = null
    this.layersOn = true
    this.rec = false
    this.timing = new Timing()
    this.wait = 0
    this.channels = []
    this.moves = new Moves(this)
    setInterval(() => {
      if (this.running && !this.song && this.moves.on) this.moves.tick()
    }, 4)
    setInterval(() => this.tick(), 18)
  }
  init() {
    if (!this.c) {
      this.c = new AudioContext({ latencyHint: 'interactive' })
    }
    if (!this.r) {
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
    return (
      (this.now - (this.origin || 0)) / beatLen(this.song?.project || this.p)
    )
  }
  mix() {
    if (!this.r) return
    this.r.master.gain.setTargetAtTime(this.p.volume, this.now, 0.01)
    const music = this.song?.project || this.p
    this.r.tempo(music)
    music.tracks.forEach((t, i) =>
      this.r.bus(
        i,
        (this.song || this.layersOn) && audible(music, t) ? t.vol : 0,
      ),
    )
  }
  listen(name, project) {
    this.stop()
    this.song = { name, project }
    this.start()
  }
  start() {
    this.init()
    if (this.running) return
    this.offAll()
    this.mix()
    this.moves.begin()
    this.running = true
    this.origin = this.now + (this.p.vibe.fast ? 0.012 : 0.035)
    this.cursor = -0.0001
    this.tick()
    this.change()
  }
  record() {
    if (this.rec) {
      this.moves.release()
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
    this.moves.release()
    this.moves.reset()
    this.offAll()
    this.running = this.rec = false
    this.song = null
    this.moves.source = 'live'
    this.r?.stop()
    this.r = null
    this.lastNote = undefined
    this.prev = []
    this.flashes = []
    this.origin = this.now
    this.silence()
    this.change()
  }
  silence() {
    if (this.output && this.output.state !== 'disconnected') {
      this.output.clear?.()
      for (let i = 0; i < 16; i++) {
        this.output.send([176 + i, 123, 0])
        this.output.send([224 + i, 0, 64])
      }
    }
    this.channels = []
  }
  offAll(prefix = '') {
    for (let k of this.held.keys()) if (k.startsWith(prefix)) this.up(k, true)
  }
  send(e, t, dur) {
    return send(this, e, t, dur)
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
      notes = [clamp(a[h.step++ % a.length], 0, 127)]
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
    if (this.lastNote && (p.patch.glide || presets[p.patch.blend]?.glide))
      e.from = this.lastNote
    h.e = e
    h.voice = this.r.play(e, t, 4, e.from)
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
    const p = this.song?.project || this.p,
      beat = beatLen(p),
      b = this.beat,
      horizon = b + 0.085 / beat,
      len = p.bars * 4
    if (!this.running && !this.held.size && !this.flashes.length) return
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
    if (!this.running || this.moves.source === 'demo') return
    if (this.song && b >= len) return this.stop()
    let from = Math.max(this.cursor, b - 0.05)
    if (p.metro)
      for (let k = Math.ceil(from); k < horizon; k++)
        this.r.click(Math.max(this.now, this.origin + k * beat), k % 4 === 0)
    if (!this.song && !this.layersOn) {
      this.cursor = horizon
      return
    }
    for (let e of loopEvents(p).sort((a, b) => a.start - b.start)) {
      let at = e.start + Math.ceil((from - e.start) / len) * len
      if (at >= horizon || at < 0 || (this.song && at >= len)) continue
      let t = Math.max(
        this.now,
        this.origin + at * beat + p.human * (Math.random() - 0.5) * 0.04,
      )
      this.r.event(e, t, beat)
      if (!this.song && e.volume > 0) this.send(e, t, e.dur * beat)
      this.flashes.push({ e, t, end: t + e.dur * beat, track: e.track })
    }
    this.cursor = horizon
  }
}
