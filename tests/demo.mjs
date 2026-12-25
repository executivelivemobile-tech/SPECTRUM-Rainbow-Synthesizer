import { initial, presets } from '../app/music.js'
import { writeFileSync } from 'node:fs'
const p = initial()
p.bpm = 102
p.bars = 4
p.scale = 'Menor'
p.root = 2
const add = (i, j, start, dur, notes, x, m, auto = []) =>
  p.tracks[i].events.push({
    notes,
    x,
    m,
    patch: { ...presets[j] },
    start,
    dur,
    b: 0,
    filter: 0,
    auto,
  })
const chords = [
  [53, 57, 60, 64],
  [50, 53, 57, 60],
  [48, 52, 55, 62],
  [52, 55, 59, 62],
]
const melody = [
  [69, 72, 76, 74, 72],
  [65, 69, 72, 69, 67],
  [64, 67, 72, 74, 76],
  [71, 74, 79, 76, 74],
]
for (let k = 0; k < 4; k++) {
  let off = k * 4
  add(0, 1, off, 3.84, chords[k], 0.52, 0.25, [
    { x: 0.75, m: 0.57, dt: 1.35, b: 0, filter: 0.6 },
    { x: 0.5, m: 0.31, dt: 3.2, b: 0, filter: 0 },
  ])
  let bass = [41, 38, 36, 40][k]
  for (let [a, b] of [
    [0, 0.86],
    [1.5, 0.34],
    [2.5, 0.65],
    [3.25, 0.45],
  ])
    add(1, 4, off + a, b, [bass + (a === 2.5 ? 12 : 0)], 0.85, 0.26)
  for (let j = 0; j < 5; j++)
    add(
      2,
      0,
      off + [0, 0.75, 1.5, 2.75, 3.5][j],
      [0.51, 0.39, 0.86, 0.52, 0.38][j],
      [melody[k][j]],
      j === 2 ? 0.82 : 0.65,
      0.37,
    )
  for (let n of [0, 6, 10]) add(3, 10, off + n * 0.25, 0.46, [36], 0.94, 0.25)
  for (let n of [4, 12]) add(3, 10, off + n * 0.25, 0.36, [37], 0.74, 0.25)
  for (let n = 0; n < 16; n += 2)
    add(3, 10, off + n * 0.25, 0.17, [38], n % 4 ? 0.57 : 0.31, 0.25)
}
p.tracks.forEach((t, i) => (t.vol = [0.82, 0.74, 0.76, 0.88][i]))
for (const path of ['../Horizonte.json', '../app/Horizonte.json'])
  writeFileSync(
    new URL(path, import.meta.url),
    JSON.stringify({ version: 1, project: p, scenes: [null, null, null] }),
  )
