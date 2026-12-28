import { clamp, hz, beatLen, loopEvents, presets } from './music.js'
const tau = Math.PI * 2
const impulses = new WeakMap()
function noise(i) {
  const x = Math.sin(i * 72.1414) * 43758.5453
  return x - Math.floor(x) - 0.5
}
export class Rack {
  constructor(c, volume) {
    this.c = c
    this.voices = new Set()
    this.cache = new Map()
    const master = this.gain(volume),
      limit = c.createDynamicsCompressor()
    this.master = master
    this.meter = c.createAnalyser()
    this.meter.fftSize = 1024
    limit.threshold.value = -13
    limit.ratio.value = 9
    limit.attack.value = 0.003
    limit.release.value = 0.16
    // The interactive route avoids the compressor's look-ahead without losing peak protection.
    this.compressor = limit
    this.guard = c.createWaveShaper()
    this.guard.curve = Float32Array.from({ length: 4097 }, (_, i) => {
      const x = i / 2048 - 1,
        a = Math.abs(x)
      return a <= 0.7
        ? x
        : Math.sign(x) * (0.7 + 0.27 * Math.tanh((a - 0.7) / 0.27))
    })
    this.fast = false
    this.output = this.gain(1, c.destination)
    this.meter.connect(this.output)
    master.connect(limit).connect(this.meter)
    this.guard.connect(this.meter)
    this.buses = Array.from({ length: 5 }, () => this.gain(1, master))
    let ir = impulses.get(c)
    if (!ir) {
      ir = c.createBuffer(2, Math.floor(c.sampleRate * 2), c.sampleRate)
      for (let ch = 0; ch < 2; ch++) {
        const data = ir.getChannelData(ch)
        for (let i = 0; i < data.length; i++)
          data[i] = noise(3 * i + ch) * (1 - i / data.length) ** 3
      }
      impulses.set(c, ir)
    }
    this.room = c.createConvolver()
    this.room.buffer = ir
    this.room.connect(master)
    this.echo = c.createDelay(4)
    this.echo.connect(master)
    const damp = c.createBiquadFilter()
    damp.frequency.value = 4200
    this.echo.connect(damp).connect(this.gain(0.32, this.echo))
    // Track faders affect the sends as well as the dry sound.
    this.sends = this.buses.map(() => [
      this.gain(1, this.room),
      this.gain(1, this.echo),
    ])
  }
  bus(i, v) {
    for (const node of [this.buses[i], ...this.sends[i]]) {
      if (this.c instanceof OfflineAudioContext) node.gain.value = v
      else node.gain.setTargetAtTime(v, this.c.currentTime, 0.01)
    }
  }
  gain(x, dest) {
    let g = this.c.createGain()
    g.gain.value = x
    if (dest) g.connect(dest)
    return g
  }
  tempo(p) {
    const fast = !!p.vibe?.fast
    if (this.fast !== fast) {
      this.fast = fast
      this.master.disconnect()
      this.master.connect(fast ? this.guard : this.compressor)
    }
    this.echo.delayTime.setTargetAtTime(
      beatLen(p) * p.patch.sync,
      this.c.currentTime,
      0.018,
    )
  }
  wave(kind, side) {
    const key = kind + side
    if (!this.cache.has(key)) {
      const a = new Float32Array(41)
      for (let k = 1; k < a.length; k++)
        a[k] =
          k === 1
            ? 1
            : side
              ? kind === 'Aditiva'
                ? [2, 4, 7, 9, 13].includes(k)
                  ? 0.48
                  : 0
                : Math.cos(k * 0.95) / k ** 0.76
              : k === 2
                ? 0.18
                : k === 3
                  ? 0.08
                  : 0
      if (kind === 'Cordas contínuas') {
        // Two spectra with a common fundamental and different bow contact positions.
        for (let k = 1; k < a.length; k++) {
          const body =
            1 +
            0.44 * Math.exp(-(((k - 4) / 2) ** 2)) +
            0.25 * Math.sin(1.9 * k)
          a[k] =
            (Math.sin(k * (side ? 0.38 : 0.7)) * body) /
            k ** (side ? 0.91 : 1.48)
        }
      }
      this.cache.set(key, this.c.createPeriodicWave(new Float32Array(41), a))
    }
    return this.cache.get(key)
  }
  sample(kind, n) {
    const c = this.c,
      dr = kind === 'Bateria',
      str = kind === 'Corda física',
      grain = kind === 'Granular'
    const key = kind + (dr || str ? Math.round(n) : Math.round(n / 6) * 6)
    const base = dr || str ? Math.round(n) : Math.round(n / 6) * 6
    if (!this.cache.has(key)) {
      const f = hz(base),
        rate = c.sampleRate,
        len = Math.floor(rate * (dr ? 0.65 : grain ? 1 : 2.4))
      const buf = c.createBuffer(1, len, rate),
        u = buf.getChannelData(0),
        period = Math.round(rate / f)
      let old = 0
      for (let i = 0; i < len; i++) {
        const t = i / rate,
          x = t * tau * f,
          r = noise(i)
        if (dr) {
          const drum = (base - 36) % 5
          u[i] =
            drum === 0
              ? Math.sin(tau * (47 * t + 2.8 * (1 - Math.exp(-42 * t)))) *
                Math.exp(-8 * t)
              : drum === 3
                ? Math.sin(900 * t + 2 * Math.sin(t * 32)) * Math.exp(-11 * t)
                : drum === 1
                  ? (r * 1.6 + 0.26 * Math.sin(1250 * t)) * Math.exp(-14 * t)
                  : (r - old) * Math.exp(-(drum === 2 ? 45 : 9) * t)
        } else if (str)
          u[i] =
            i < period
              ? r * 1.8
              : 0.498 * (u[i - period] + (u[i - period + 1] || 0))
        else if (!grain)
          u[i] =
            0.54 * Math.sin(x) * Math.exp(-1.6 * t) +
            0.26 * Math.sin(x * 2.002) * Math.exp(-2.4 * t) +
            0.17 * Math.sin(x * 4.012) * Math.exp(-5 * t)
        old = r
      }
      if (grain) {
        for (let j = 0; j < 32; j++) {
          let start = Math.floor(len * (j / 32 + noise(j) * 0.012)),
            size = Math.floor(rate * (0.11 + noise(j + 2) * 0.06))
          for (let k = 0; k < size; k++)
            u[(start + k) % len] +=
              0.23 *
              Math.sin(
                ((tau * k) / rate) *
                  f *
                  (1 + noise(j) * 0.014) *
                  (j % 5 ? 1 : 2),
              ) *
              Math.sin((Math.PI * k) / size) ** 2
        }
      }
      if (this.cache.size > 96)
        this.cache.delete(this.cache.keys().next().value)
      this.cache.set(key, buf)
    }
    return { buf: this.cache.get(key), base }
  }
  play(e, start, bus = 4, prev, part = 0) {
    if (part === 0 && presets[e.patch.blend]) {
      const one = this.play(e, start, bus, prev, 1)
      const two = this.play(
        { ...e, patch: presets[e.patch.blend] },
        start,
        bus,
        prev,
        2,
      )
      return {
        t: one.t,
        mod(...values) {
          one.mod(...values)
          two.mod(...values)
        },
        release(...values) {
          one.release(...values)
          two.release(...values)
        },
        kill() {
          one.kill()
          two.kill()
        },
      }
    }
    const c = this.c,
      p = e.patch,
      t = Math.max(start, c.currentTime),
      kind = p.engine
    if (!(c instanceof OfflineAudioContext) && this.voices.size >= 48) {
      const old = this.voices.values().next().value
      old.kill()
      this.voices.delete(old)
    }
    const env = this.gain(0, this.buses[bus]),
      filter = c.createBiquadFilter(),
      level = this.gain(1, env)
    filter.type = 'lowpass'
    filter.Q.value = p.res
    filter.connect(level)
    const send = this.gain(p.verb * 0.88, this.sends[bus][0]),
      echo = this.gain(p.delay, this.sends[bus][1])
    env.connect(send)
    env.connect(echo)
    const sources = [],
      tunes = [],
      blends = []
    const silk = kind === 'Cordas contínuas'
    const amp = (silk ? 0.28 : 0.23) / Math.sqrt(e.notes.length),
      dr = kind === 'Bateria'
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(amp, t + p.a)
    env.gain.exponentialRampToValueAtTime(
      Math.max(0.00001, amp * p.s),
      t + p.a + p.d,
    )
    if (silk) {
      // Gentle transient and warmth tied to the strength of the attack.
      filter.detune.setValueAtTime(180 + 620 * e.x, t)
      filter.detune.setTargetAtTime(-140, t + 0.012, 0.095)
      const body = c.createBiquadFilter()
      body.type = 'peaking'
      body.frequency.value = 515
      body.gain.value = 2.4
      body.Q.value = 0.85
      filter.disconnect()
      filter.connect(body).connect(level)
    }
    function source(o, dest) {
      sources.push(o)
      o.connect(dest)
      o.start(t)
    }
    for (let n of e.notes) {
      const f = hz(n)
      if (
        ['Corda física', 'Granular', 'Multiamostra', 'Bateria'].includes(kind)
      ) {
        const { buf, base } = this.sample(kind, n),
          o = c.createBufferSource()
        o.buffer = buf
        o.loop = kind === 'Granular'
        o.playbackRate.value = 2 ** ((n - base) / 12)
        tunes.push([o.detune, 0])
        source(o, filter)
        continue
      }
      for (let j = 0; j < p.unison; j++) {
        let spread = (j - (p.unison - 1) / 2) * p.detune,
          pan = c.createStereoPanner()
        pan.pan.value = clamp(spread * (silk ? 0.22 : 0.035), -0.7, 0.7)
        pan.connect(filter)
        const gains = [this.gain(0, pan), this.gain(0, pan)]
        // A centered oscillator preserves the fundamental when the sides cancel in mono.
        const weight =
          silk && p.unison === 3 ? (j === 1 ? 0.66 : 0.17) : 1 / p.unison
        blends.push([...gains, weight])
        for (let side = 0; side < 2; side++) {
          const o = c.createOscillator()
          if (kind === 'Subtrativa') o.type = side ? 'sawtooth' : 'triangle'
          else o.setPeriodicWave(this.wave(kind, side))
          if (side && (kind === 'FM' || kind === 'Híbrida')) {
            const mod = c.createOscillator()
            mod.frequency.value = f * (kind === 'FM' ? 2.01 : 1)
            tunes.push([mod.detune, spread])
            const fm = this.gain(f * (kind === 'FM' ? 2.2 : 0.52), o.frequency)
            fm.gain.setTargetAtTime(f * 0.14, t, 0.38)
            source(mod, fm)
          }
          tunes.push([o.detune, spread])
          o.frequency.setValueAtTime(prev && p.glide ? hz(prev) : f, t)
          o.frequency.exponentialRampToValueAtTime(f, t + p.glide + 0.0001)
          source(o, gains[side])
        }
      }
    }
    if (p.depth) {
      let lfo = c.createOscillator()
      lfo.frequency.value = p.rate
      const g = this.gain(
        p.depth *
          (p.target === 'Filtro' ? 1100 : p.target === 'Volume' ? 0.4 : 55),
      )
      if (p.target === 'Filtro') g.connect(filter.detune)
      else if (p.target === 'Volume') g.connect(level.gain)
      else tunes.forEach(([a]) => g.connect(a))
      source(lfo, g)
    }
    const smoothing = this.fast ? 0.005 : 0.018
    function mod(v, when, first = false) {
      const x = clamp(v.x),
        m = clamp(v.m),
        b = v.b || 0
      const set = (a, n) =>
        first
          ? a.setValueAtTime(n, when)
          : a.setTargetAtTime(n, when, smoothing)
      set(
        level.gain,
        (part === 1
          ? Math.cos((m * Math.PI) / 2)
          : part === 2
            ? Math.sin((m * Math.PI) / 2)
            : 1) *
          (0.14 + 0.86 * x) *
          (p.motion === 'Volume' ? 0.35 + m * 0.8 : 1),
      )
      set(
        filter.frequency,
        clamp(
          p.cut *
            (0.3 + x * 0.96) *
            2 **
              ((m - 0.5) * (p.motion === 'Filtro' ? 5 : 2.1) + (v.filter || 0)),
          40,
          19000,
        ),
      )
      tunes.forEach(([a, d]) =>
        set(a, d + b + (p.motion === 'Altura' ? (m - 0.5) * 200 : 0)),
      )
      blends.forEach(([l, r, weight]) => {
        set(l.gain, (1 - m) * weight)
        set(r.gain, m * weight)
      })
    }
    mod(e, t, true)
    function hold(at) {
      if (env.gain.cancelAndHoldAtTime) env.gain.cancelAndHoldAtTime(at)
      else {
        env.gain.cancelScheduledValues(at)
        env.gain.setValueAtTime(env.gain.value, at)
      }
    }
    let end = Infinity
    const voice = {
      t,
      mod,
      release(at, quick = false) {
        if (at >= end) return
        end = Math.max(t + 0.009, at)
        hold(end)
        let len = quick ? 0.024 : p.r
        env.gain.setTargetAtTime(0, end, len / 5)
        sources.forEach((o) => o.stop(end + len + 0.025))
      },
      kill() {
        let at = c.currentTime
        env.gain.cancelScheduledValues(at)
        env.gain.setTargetAtTime(0, at, 0.005)
        sources.forEach((o) => {
          try {
            o.stop(at + 0.025)
          } catch {}
        })
      },
    }
    this.voices.add(voice)
    sources.at(-1).onended = () => {
      this.voices.delete(voice)
      env.disconnect()
      send.disconnect()
      echo.disconnect()
    }
    return voice
  }
  event(e, t, beat) {
    let v = this.play(e, t, e.track, e.from)
    for (const pt of e.auto) v.mod(pt, t + beat * pt.dt)
    v.release(t + beat * e.dur)
    return v
  }
  stop() {
    // Retire this entire graph, including scheduled clicks and the feedback loop.
    // The next playback has a fresh signal path even on an immediate restart.
    const at = this.c.currentTime
    this.output.gain.setValueAtTime(1, at)
    this.output.gain.linearRampToValueAtTime(0, at + 0.006)
    setTimeout(() => {
      this.output.disconnect()
      this.echo.disconnect()
      this.room.disconnect()
      this.master.disconnect()
    }, 40)
    for (const v of this.voices) v.kill()
    this.voices.clear()
  }
  click(t, strong) {
    const o = this.c.createOscillator(),
      g = this.gain(0.26, this.master)
    o.frequency.value = strong ? 1550 : 960
    g.gain.setValueAtTime(0.26, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045)
    o.connect(g)
    o.start(t)
    o.stop(t + 0.05)
  }
}
export async function render(p, bits = 16) {
  const rate = 44100,
    beat = beatLen(p),
    frames = Math.round(beat * p.bars * 4 * rate)
  const c = new OfflineAudioContext(2, frames * 2, rate),
    rack = new Rack(c, p.volume)
  rack.tempo(p)
  p.tracks.forEach((t, i) => rack.bus(i, t.vol))
  for (const e of loopEvents(p))
    for (let k = 0; k < 2; k++)
      rack.event(e, e.start * beat + (k * frames) / rate, beat)
  const data = await c.startRendering(),
    width = bits / 8,
    offset = bits === 32 ? 56 : 44,
    buf = new ArrayBuffer(offset + frames * width * 2),
    view = new DataView(buf)
  const u32 = (at, n) => view.setUint32(at, n, true)
  const u16 = (at, n) => view.setUint16(at, n, true)
  function put(i, str) {
    for (const a of str) view.setUint8(i++, a.charCodeAt(0))
  }
  put(0, 'RIFF')
  u32(4, buf.byteLength - 8)
  put(8, 'WAVEfmt ')
  u32(16, 16)
  u16(20, bits === 32 ? 3 : 1)
  u16(22, 2)
  u32(24, rate)
  u32(28, rate * width * 2)
  u16(32, width * 2)
  u16(34, bits)
  if (bits === 32) {
    put(36, 'fact')
    u32(40, 4)
    u32(44, frames)
  }
  put(offset - 8, 'data')
  u32(offset - 4, frames * width * 2)
  let peak = 0
  for (let ch = 0; ch < 2; ch++) {
    const a = data.getChannelData(ch)
    for (let i = frames; i < 2 * frames; i++)
      peak = Math.max(peak, Math.abs(a[i]))
  }
  if (!Number.isFinite(peak)) throw Error('amplitude')
  const trim = peak > 0.98 ? 0.98 / peak : 1
  for (let ch = 0; ch < 2; ch++) {
    const a = data.getChannelData(ch)
    for (let i = 0; i < frames; i++) {
      const pos = offset + (i * 2 + ch) * width,
        x = a[i + frames]
      if (bits === 32) view.setFloat32(pos, x, true)
      else {
        const n = Math.round(x * trim * (2 ** (bits - 1) - 1))
        u16(pos, n)
        if (bits === 24) view.setUint8(pos + 2, n >> 16)
      }
    }
  }
  return new Blob([buf], { type: 'audio/wav' })
}
