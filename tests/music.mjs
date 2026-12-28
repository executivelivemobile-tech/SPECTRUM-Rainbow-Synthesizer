import assert from 'node:assert/strict'
import {
  initial,
  steps,
  harmony,
  snap,
  grid,
  beatLen,
  loopEvents,
  presets,
} from '../app/music.js'
import { midi } from '../app/clock.js'
import { readFileSync } from 'node:fs'
const p = initial()
assert.deepEqual(steps(p), [48, 50, 52, 53, 55, 57, 59, 60, 62, 64])
assert.equal(snap(p, 0.02, true) * beatLen(p), 0.125)
assert.equal(snap(p, 0.02), 0)
for (let d of [1, 2, 3, 4, 6, 8]) {
  p.division = d
  for (let sw of [0, 0.34, 0.65]) {
    p.swing = sw
    p.groove = 1
    for (let i = 0; i < 100; i++) {
      const x = grid(p, i),
        y = grid(p, i + 1)
      assert(x < y)
      assert.equal(snap(p, x + 0.0002, true), y)
      assert.equal(snap(p, x + 0.001), x)
    }
  }
}
p.harmony = 'Nona'
assert.deepEqual(harmony(p, 0, 0), [48, 52, 55, 59, 62])
p.harmony = 'Tríade'
p.progress = 'I · V · vi · IV'
assert.deepEqual(harmony(p, 0, 4), [55, 59, 62])
p.lead = true
assert.deepEqual(harmony(p, 0, 4, [48, 52, 55]), [47, 50, 55])
const project = JSON.parse(
  readFileSync(new URL('../Horizonte.json', import.meta.url)),
).project
assert.equal(loopEvents(project).length, 92)
project.tracks[0].solo = true
assert.equal(loopEvents(project).length, 4)
project.tracks[0].mute = true
assert.equal(loopEvents(project).length, 0)
assert.equal(midi(project).type, 'audio/midi')
assert.equal(presets.length, 12)
console.log('OK · grade, acordes, condução de vozes, mixer e MIDI')

const quiet = midi(project)
project.tracks[0].mute = false
project.tracks[0].vol = 0
assert.deepEqual(await midi(project).arrayBuffer(), await quiet.arrayBuffer())
console.log('OK · fader em zero não envia notas no MIDI')
