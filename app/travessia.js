import { initial, presets } from './music.js'
import { freeze } from './vibe.js'

// A four-bar example. The lead is cut from the editable trajectory by the grid.
export function travessia() {
  const p = initial()
  Object.assign(p, {
    bars: 4,
    bpm: 96,
    root: 6,
    scale: 'Menor',
    volume: 0.93,
    gate: 0.9,
  })
  Object.assign(p.patch, { delay: 0.17, verb: 0.28, cut: 4100 })
  p.vibe.lanes[10].cells = [...'1222101012222010'].map(Number)
  const phrase = [
    [4, 4, 4, 2, 2, 3, 4, 4, 6, 6, 7, 7, 7, 7, 4, 5],
    [5, 5, 5, 4, 4, 2, 2, 2, 0, 0, 0, 2, 2, 2, 3, 3],
    [4, 4, 6, 6, 7, 8, 9, 9, 9, 9, 9, 7, 7, 6, 4, 4],
    [3, 3, 3, 4, 6, 6, 4, 4, 3, 3, 3, 1, 1, 1, 0, 0],
  ].flat()
  p.vibe.take = Array.from({ length: 512 }, (_, i) => {
    const j = i >> 3,
      t = (i % 8) / 8,
      a = phrase[j],
      b = phrase[(j + 1) % 64]
    const u = t * t * (3 - 2 * t)
    const pos =
      a + (b - a) * u + 0.054 * Math.sin((2 * Math.PI * 5.4 * i) / 51.2)
    const y = 0.28 - 0.11 * Math.sin(0.067 * i) - 0.042 * Math.cos(0.17 * i)
    return [[1, +((pos + 0.5) / 10).toFixed(4), +y.toFixed(4)]]
  })
  p.tracks[0].events = freeze(p, 'take')
  const add = (ch, start, dur, notes, idx, x, change = {}) => {
    const patch = { ...presets[idx], ...change }
    p.tracks[ch].events.push({
      start,
      dur,
      notes,
      patch,
      x,
      m: patch.morph,
      b: 0,
      filter: 0,
      auto: [],
    })
  }
  const chords = [
    [49, 52, 57, 68],
    [50, 54, 57, 64],
    [49, 52, 57, 59],
    [47, 52, 56, 66],
  ]
  for (let j = 0; j < 4; j++) {
    const s = 4 * j,
      ns = chords[j],
      root = [30, 26, 33, 28][j]
    add(1, s, 3.86, ns, 1, 0.41, { cut: 1750, delay: 0.11, verb: 0.35 })
    for (const [dt, i] of [
      [0.5, 1],
      [0.75, 3],
      [1.5, 2],
      [2.75, 3],
      [3.5, 1],
    ])
      add(1, s + dt, 0.31, [ns[i] + 12], 0, 0.31, {
        a: 0.009,
        delay: 0.21,
        verb: 0.32,
      })
    for (const [dt, d, n, x] of [
      [0, 1.22, 0, 0.94],
      [1.5, 0.35, 12, 0.58],
      [2.25, 0.56, 0, 0.86],
      [3.5, 0.32, 7, 0.58],
    ])
      add(2, s + dt, d, [root + n], 4, x, { cut: 490 })
    for (const k of [0, 6, 9, ...(j % 2 ? [14] : [])])
      add(3, s + k / 4, 0.45, [36], 10, 0.97)
    for (const k of [4, 12])
      add(3, s + k / 4, 0.3, [37], 10, 0.48, { verb: 0.19 })
    for (let k = 0; k < 16; k += 2)
      add(
        3,
        s + k / 4,
        0.14,
        [k === 14 && j % 2 ? 40 : 38],
        10,
        k % 4 ? 0.34 : 0.17,
      )
  }
  p.tracks.forEach((t, i) => (t.vol = [0.85, 0.66, 1, 0.92][i]))
  return p
}
