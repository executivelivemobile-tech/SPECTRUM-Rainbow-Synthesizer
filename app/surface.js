import { steps, clamp, noteName, hz, audible } from './music.js'
const palette = [
  '#ff4265',
  '#ff6439',
  '#ffad29',
  '#ffe455',
  '#87f549',
  '#26f8b4',
  '#24dcff',
  '#428cff',
  '#9860ff',
  '#ef53ff',
]
export const color = (i) => palette[i]
const { abs, cos, sin, PI, exp, hypot, min, max } = Math,
  tau = 2 * PI
function rand(i) {
  let n = sin(i * 178.56) * 43257
  return n - Math.floor(n)
}
function dot(g, x, y, r, c) {
  g.fillStyle = c
  g.beginPath()
  g.arc(x, y, r, 0, tau)
  g.fill()
}
function glow(g, x, y, w, h, c, alpha) {
  g.save()
  g.translate(x, y)
  g.scale(w, h)
  g.globalAlpha = alpha
  let f = g.createRadialGradient(0, 0, 0, 0, 0, 1)
  f.addColorStop(0, c)
  f.addColorStop(1, c + '00')
  g.fillStyle = f
  g.fillRect(-1, -1, 2, 2)
  g.restore()
}
export class Surface {
  constructor(canvas, p, clock, ui) {
    this.el = canvas
    this.p = p
    this.clock = clock
    this.ui = ui
    if (canvas.transferControlToOffscreen && window.Worker) {
      this.worker = new Worker(
        window.spectrumFiles?.drawWorker || 'draw-worker.js',
        { type: 'module' },
      )
      const target = canvas.transferControlToOffscreen()
      this.worker.postMessage({ target }, [target])
      this.worker.onmessage = () => (this.busy = false)
    } else this.g = canvas.getContext('2d', { alpha: false })
    this.energy = new Float32Array(10)
    this.data = new Uint8Array(512)
    this.hands = []
    this.sphere = { stretch: 0.5, rotation: 0, squeeze: 0 }
    new ResizeObserver(() => this.size()).observe(canvas)
    this.size()
    requestAnimationFrame((t) => this.frame(t))
  }
  size() {
    let d = min(devicePixelRatio, 1.8)
    this.w = this.el.clientWidth
    this.h = this.el.clientHeight
    if (this.worker) {
      this.worker.postMessage({ size: [this.w, this.h, d] })
      return
    }
    this.el.width = this.w * d
    this.el.height = this.h * d
    this.g.setTransform(d, 0, 0, d, 0, 0)
  }
  point(i) {
    const w = this.w,
      h = this.h,
      x = ((i + 0.5) * w) / 10,
      y = h * 0.49
    switch (this.p.space) {
      case 1:
        return [
          (((i % 5) + 0.5) * w) / 5,
          (0.33 + Math.floor(i / 5) * 0.28) * h,
        ]
      case 2:
        return [
          w / 2 + min(w * 0.39, h * 0.75) * sin((i * tau) / 10),
          y - 0.29 * h * cos((i * tau) / 10),
        ]
      case 4:
        return [x, y + sin(1.68 * i) * 0.21 * h]
      case 5:
        return [
          (i < 5 ? 0.25 : 0.75) * w + 0.175 * w * sin((i * tau) / 5),
          y - 0.24 * h * cos((i * tau) / 5),
        ]
      default:
        return [x, y]
    }
  }
  hit(x, y) {
    if ([0, 3, 6].includes(this.p.space)) return clamp(Math.floor(x * 10), 0, 9)
    let d = Infinity,
      n = 0
    for (let i = 0; i < 10; i++) {
      let [a, b] = this.point(i),
        r = hypot(x * this.w - a, y * this.h - b)
      if (r < d) {
        n = i
        d = r
      }
    }
    return n
  }
  frame(ms) {
    requestAnimationFrame((t) => this.frame(t))
    const { g, w, h, p, clock: c, energy: u } = this
    if (
      !w ||
      !h ||
      ms - this.last < (c.held.size || c.running || this.hands.length ? 15 : 32)
    )
      return
    this.last = ms
    const t = ms / 1000,
      ns = steps(p),
      sp = p.space
    let power = 0,
      morph = p.patch.morph,
      pitch = 0
    if (c.r) {
      c.r.meter.getByteFrequencyData(this.data)
      for (let i = 0; i < 100; i++) power += this.data[i] / 19000
    } else this.data.fill(0)
    const music = c.song?.project || p
    let active = Array(10).fill(0)
    for (let { e, t: at, end, track } of c.flashes) {
      if (at > c.now || (track != null && !audible(music, music.tracks[track])))
        continue
      let k = exp(-max(0, c.now - end) * 6)
      if (k < 0.003) continue
      const pt =
        e.auto.findLast((a) => (a.dt * 60) / music.bpm <= c.now - at) || e
      for (let n of e.notes) {
        n += pt.b / 100
        let j =
          e.patch.engine === 'Bateria'
            ? n - 36
            : ns
                .map((a) => abs(a - n))
                .reduce((a, v, i, r) => (r[a] > v ? i : a), 0)
        active[j] = max(active[j], k * pt.x)
        pitch = hz(n) / 440
        morph = e.m
      }
    }
    for (let i = 0; i < 10; i++) u[i] += (active[i] - u[i]) * 0.32
    if (c.held.size) morph = Array.from(c.held.values()).at(-1).m
    this.ui(u, this.data)
    // Keep the UI at display speed while reducing canvas work during recognition.
    if (this.light && ms - this.lastDraw < 40) return
    this.lastDraw = ms
    if (this.worker) {
      // At most one pending draw. Audio and gestures never wait for a frame.
      if (!this.busy) {
        this.busy = true
        this.worker.postMessage({
          state: {
            p: { space: sp },
            light: this.light,
            hands: this.hands,
            sphere: this.sphere,
            data: this.data,
            energy: u,
          },
          args: [t, ns, power, morph, pitch],
        })
      }
    } else this.draw(t, ns, power, morph, pitch)
  }
  draw(t, ns, power, morph, pitch) {
    const {
      g,
      w,
      h,
      p: { space: sp },
      energy: u,
    } = this
    g.globalAlpha = 1
    g.globalCompositeOperation = 'source-over'
    g.fillStyle = '#07080d'
    g.fillRect(0, 0, w, h)
    const grad = g.createLinearGradient(0, 0, w, 0)
    palette.forEach((v, i) => grad.addColorStop(i / 9, v))
    g.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 10; i++) {
      let x = (w * (i + 0.5)) / 10,
        e = u[i],
        [cx, cy] = this.point(i)
      glow(g, cx, cy, w * 0.19, h * 0.56, color(i), 0.055 + e * 0.23)
      if (e) glow(g, cx, cy, w * 0.068, h * 0.9, color(i), e * 0.26)
      if ([0, 3, 6].includes(sp)) {
        g.globalAlpha = 0.09
        g.fillStyle = '#9da4ba'
        g.fillRect(Math.round((i * w) / 10), 72, 0.8, h - 100)
        if (e) {
          g.globalAlpha = 0.12 * e
          g.fillStyle = color(i)
          g.fillRect((i * w) / 10, 72, w / 10, h - 72)
        }
      }
    }
    g.globalAlpha = 1
    if (sp === 0 || sp === 3)
      this.ribbon(t, w, h, g, grad, power, morph, pitch, sp === 3)
    if (sp === 6) this.orb(t, w, h, g, power, morph)
    if ([1, 2, 4, 5].includes(sp)) {
      g.strokeStyle = grad
      g.lineWidth = 1
      g.globalAlpha = 0.42
      g.beginPath()
      for (let i = 0; i < 10; i++) {
        let [x, y] = this.point(i)
        if (sp === 1) {
          g.roundRect(x - w * 0.095, y - h * 0.13, w * 0.19, h * 0.26, 10)
        } else if (sp === 5 && i === 5) {
          g.closePath()
          g.moveTo(x, y)
        } else g.lineTo(x, y)
      }
      if (sp === 2 || sp === 5) g.closePath()
      g.stroke()
      for (let i = 0; i < 10; i++) {
        let [x, y] = this.point(i),
          r = min(w * 0.036, h * 0.067),
          e = u[i],
          v = color(i)
        glow(g, x, y, r * 3, r * 3, v, 0.18 + e * 0.34)
        g.strokeStyle = v
        g.globalAlpha = 0.6
        for (let j = 0; j < 3; j++) {
          g.beginPath()
          g.arc(
            x,
            y,
            r * (1 + j * 0.19 + e * 0.45 + 0.045 * sin(3 * t + j)),
            0,
            tau,
          )
          g.stroke()
          g.globalAlpha *= 0.49
        }
        dot(g, x, y, r * 0.37 + e * 9, v)
        g.fillStyle = 'white'
        g.textAlign = 'center'
        g.font = '600 13px Space'
        g.globalAlpha = 1
        g.fillText(noteName(ns[i]), x, y + 4)
      }
    }
    for (let i = 0; i < w * (this.light ? 0.19 : 0.53); i++) {
      let x = rand(i + 65) * w,
        k = Math.floor((x / w) * 10),
        y =
          (rand(i + 2021) + t * (0.005 + rand(i + 7) * 0.021 + u[k] * 0.024)) %
          1
      let alpha =
        (1 - abs(y - 0.49) * 1.86) *
        (0.4 + 0.36 * sin(t * 2 + i)) *
        (0.42 + rand(i) * 0.67)
      if (alpha < 0.03) continue
      g.globalAlpha = min(1, alpha)
      let r = 0.35 + rand(i + 738) ** 4 * 1.22
      dot(g, x, y * h, r, color(k))
      if (r > 1.33) glow(g, x, y * h, 6, 6, color(k), alpha * 0.65)
    }
    g.globalAlpha = 1
    g.globalCompositeOperation = 'source-over'
    for (let hand of this.hands) {
      let pts = hand.pts.map((v) => [v.x * w, v.y * h])
      g.strokeStyle = hand.active ? '#dcfff1' : '#e4d6ff'
      g.lineWidth = 1.6
      g.shadowColor = '#af8aff'
      g.shadowBlur = 8
      for (let line of [
        [0, 1, 2, 3, 4],
        [0, 5, 6, 7, 8],
        [5, 9, 10, 11, 12],
        [9, 13, 14, 15, 16],
        [13, 17, 18, 19, 20],
        [0, 17],
      ]) {
        g.beginPath()
        line.forEach((i) => g.lineTo(...pts[i]))
        g.stroke()
      }
      pts.forEach(([x, y], i) => dot(g, x, y, i === 8 ? 7 : 2.6, g.strokeStyle))
      hand.trail.forEach(([x, y], i) =>
        dot(g, x * w, y * h, i * 0.44, '#c6aaff88'),
      )
      g.shadowBlur = 0
    }
  }
  ribbon(t, w, h, g, grad, power, m, pitch, ocean) {
    let u = this.energy,
      q = t * 0.52,
      amp = h * (0.244 + 0.065 * power),
      mid = h * 0.477,
      dx = max(1.8, w / (this.light ? 185 : 380))
    g.strokeStyle = grad
    const values = []
    for (let x = -2; x <= w + dx; x += dx) {
      const f = x / w,
        z = f * tau,
        lane = clamp(f * 10 - 0.5, 0, 9),
        i = Math.floor(lane),
        a = lane - i,
        e = u[i] * (1 - a) + u[min(i + 1, 9)] * a
      const rise =
        sin(z * 2.12 - q * 0.8 + 0.38) * 0.64 +
        sin(z * 3.54 + q * 0.64 - 1.85) * 0.34
      const fall =
        cos(z * 2.34 + q * 0.73 - 0.9) * 0.47 + sin(z * 1.25 - q + 0.2) * 0.43
      const body =
        sin(z * 1.7 + q * 0.64 - 1.44) * 0.64 + cos(z * 3.2 + q * 0.55) * 0.32
      const wave =
        sin(z * 3.74 - q * 0.72 - 0.43) * 0.45 + sin(z * 1.31 + q * 0.36) * 0.36
      const live =
        e * (0.55 * sin(z * 5 + q * 3) + 0.17 * cos(z * 11 - t * 3)) +
        power * 0.08 * sin(z * (6 + pitch) + t * 3)
      values.push([
        x,
        z,
        rise + live,
        fall - live * 0.5,
        body + live * 0.8,
        wave - live,
        live,
      ])
    }
    const path = (s, family) => {
      g.beginPath()
      for (let j = 0; j < values.length; j++) {
        const [x, z, a, b, c, d, live] = values[j]
        let y =
          family === 0
            ? (1 - s) * a +
              s * b +
              sin(s * PI) *
                (0.41 * sin(z * 2.2 + q + s * 2) +
                  0.18 * cos(z * 4.1 - q + s * 3))
            : family === 1
              ? (1 - s) * c +
                s * d +
                sin(s * PI) * (0.37 * cos(z * 2.8 - q + s * 2.8) - 0.19)
              : (1 - s) * a +
                s * c +
                0.4 * sin(s * PI + z * 2 - q) * sin(s * PI)
        if (ocean)
          y = y * 0.55 + sin(z * 2 + q + s * 4) * 0.34 + (s - 0.5) * 1.25
        y +=
          0.07 * sin(z * (4.6 + m * 2.5) - q * 1.5 + s * 2 + family) +
          0.1 * live
        g.lineTo(x, mid - amp * y)
      }
      g.stroke()
    }
    for (let l = 0; l < 2; l++) {
      for (let j = 8; j > 0; j -= this.light ? 3 : 1) {
        g.lineWidth = j * j * 0.82
        g.globalAlpha = 0.007 + (8 - j) * 0.005
        path(0, l)
      }
    }
    for (let l = 0; l < 3; l++) {
      const count = this.light
        ? [24, 16, 10][l]
        : l === 0
          ? 50
          : l === 1
            ? 36
            : 23
      for (let j = 0; j <= count; j++) {
        let s = j / count
        g.lineWidth = j === 0 ? 1.65 : 0.78
        g.globalAlpha =
          (l === 0 ? 0.35 : l === 1 ? 0.28 : 0.135) *
            (0.54 + 0.62 * cos(s * tau)) +
          0.068
        if (j === 0) g.globalAlpha = l === 2 ? 0.23 : 0.92
        path(s, l)
      }
    }
    for (let j = 0; j < values.length; j += 2) {
      const [x, z, a, b] = values[j],
        freq = this.data[Math.floor(1 + (j / values.length) * 110)] / 255
      g.globalAlpha = 0.12 + freq * 0.53
      g.fillStyle = grad
      const height = 1 + freq ** 2 * amp * 0.6
      g.fillRect(x, mid - height, 1, 2 * height)
      if (rand(j) > 0.85) {
        let y = mid - amp * (a + 0.07 * sin(z * (4.6 + m * 2.5) - q * 1.5))
        glow(g, x, y, 14, 9, color(clamp(Math.floor((x / w) * 10), 0, 9)), 0.27)
      }
    }
  }
  orb(t, w, h, g, power, m) {
    let { stretch, rotation, squeeze } = this.sphere,
      R = min(w * 0.25, h * 0.31) * (1 + 0.16 * power)
    glow(g, w / 2, h * 0.48, R * 1.9, R * 1.6, '#685bff', 0.26)
    g.save()
    g.translate(w / 2, h * 0.48)
    g.rotate(rotation)
    g.scale(0.7 + 0.67 * stretch, 1 - squeeze * 0.34)
    for (let j = 0; j < 65; j++) {
      let v = (PI * j) / 64,
        phase = v * 5 + t * 0.6
      g.beginPath()
      g.strokeStyle = 'hsl(' + (180 + j * 2.8 + m * 70) + ' 98% 61%)'
      g.globalAlpha = 0.52
      g.lineWidth = 0.84
      for (let k = 0; k <= 144; k++) {
        const a = (k * tau) / 144,
          r =
            R *
            (1 +
              0.06 * sin(phase + 5 * a) +
              (0.025 + power * 0.08) * cos(8 * a - phase * 2) +
              0.04 * m * sin(a * 12 + t))
        g.lineTo(
          r * sin(v) * cos(a),
          r * (cos(v) * 0.9 + sin(v) * sin(a) * 0.41),
        )
      }
      g.stroke()
    }
    g.restore()
  }
}
