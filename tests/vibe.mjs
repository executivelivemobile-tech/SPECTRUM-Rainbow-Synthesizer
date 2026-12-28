import assert from 'node:assert/strict'
import { initial, rhythms, presets } from '../app/music.js'
import { Moves, lane, edit, freeze, positions, validVibe } from '../app/vibe.js'
import { midi, send } from '../app/midi.js'
const p = initial(),
  v = p.vibe
assert(validVibe(v))
const bad = structuredClone(v)
bad.lanes[0].cells[0] = 2
assert(!validVibe(bad))
const cells = Array(16).fill(0)
edit(cells, 1, 5)
assert.deepEqual(cells.slice(0, 7), [0, 1, 2, 2, 2, 2, 0])
edit(cells, 1)
assert(cells.every((a) => !a))
const events = []
const c = {
  p,
  now: 0,
  beat: 0,
  origin: 0,
  rec: true,
  running: true,
  flashes: [],
  r: {
    play: (e, t) => {
      events.push(e)
      return { t, release() {}, mod() {} }
    },
  },
  send: () => () => {},
  save() {},
}
const m = new Moves(c),
  tick = (b) => {
    c.beat = b
    c.now = b / 2
    m.tick()
  }
const pattern = (k) => (lane(p).cells = [...rhythms[k]].map(Number))
pattern('Pulso')
m.contact('a', 0.05, 0.85)
tick(0)
tick(0.85)
m.contact('a', 0.35, 0.13)
tick(1)
tick(1.9)
m.contact('b', 0.55, 0.55)
tick(2)
tick(2.85)
m.lift('a')
m.lift('b')
tick(3)
assert.deepEqual(
  events.map((e) => [e.start, e.notes[0]]),
  [
    [0, 48],
    [1, 53],
    [2, 53],
    [2, 57],
  ],
)
assert(events[1].x > events[0].x && events[2].x > events[3].x)
tick(3.95)
m.contact('a', 0.45, 0.6)
c.beat = 4.002
m.contact('a', 0.85, 0.5)
tick(4.004)
assert.equal(events.at(-1).notes[0], 55)
tick(20.16)
assert.equal(events.length, 5)
console.log(
  'OK · posição na fronteira, 2 dedos, intensidade, pausas e salto do relógio',
)
p.bars = 1
v.take = Array.from({ length: 128 }, (_, i) => [
  [1, 0.05, 0.6],
  [6, 0.25 + 0.2 * Math.min(1, i / 60), 0.6 - (0.4 * i) / 128],
])
pattern('Contínuo')
v.magnet = 1
const [a, b] = freeze(p, 'take')
assert.deepEqual([a.notes, b.notes], [[48], [52]])
assert(!a.auto.length)
assert(b.auto.length > 25 && b.auto.at(-1).b === 300)
assert(b.auto.at(-1).x > b.x)
v.reverse = true
assert.equal(freeze(p, 'take')[1].notes[0], 55)
v.reverse = false
v.speed = 0.5
assert(positions(v, 'take', 1)[1][1] < 0.32)
v.speed = 2
assert.equal(positions(v, 'take', 1)[1][1], 0.45)
v.mode = 'fingers'
v.lane = 6
pattern('Pulso')
lane(p).shift = 1
lane(p).preset = 4
v.solo = 6
const isolated = freeze(p, 'take')
assert.equal(isolated.length, 4)
assert.equal(isolated[0].notes[0], 64)
assert.equal(isolated[0].patch.name, presets[4].name)
assert.equal(isolated[0].auto.length, 0)
v.lanes[6].on = false
assert.equal(freeze(p, 'take').length, 0)
v.solo = -1
v.mode = 'shared'
v.lanes[6].on = true
v.take = Array.from({ length: 128 }, (_, k) => [
  [1, (0.5 + Math.max(0, 4 - Math.abs(4 - Math.floor(k / 8)))) / 10, 0.5],
])
for (const [r, ns] of [
  ['1111111110000000', [48, 50, 52, 53, 55, 53, 52, 50, 48]],
  ['1010101010000000', [48, 52, 55, 52, 48]],
  ['1000100010000000', [48, 55, 48]],
]) {
  v.speed = 1
  lane(p).cells = [...r].map(Number)
  assert.deepEqual(
    freeze(p, 'take').map((e) => e.notes[0]),
    ns,
  )
}
console.log(
  'OK · deslize independente, ganho, isolamento, timbre, inversão e três ritmos',
)
p.tracks[0].events = [a, b]
const bytes = new Uint8Array(await midi(p).arrayBuffer())
const messages = []
for (let i = 22; i < bytes.length;) {
  while (bytes[i++] & 128) {}
  const cmd = bytes[i++]
  if (cmd === 255) {
    i++
    const n = bytes[i++]
    i += n
    continue
  }
  const data = [cmd, bytes[i++]]
  if ((cmd & 240) !== 208) data.push(bytes[i++])
  messages.push(data)
}
for (const list of [messages, live()]) {
  const on = list.filter((a) => a[0] >> 4 === 9)
  assert.equal(on.length, 2)
  const [x, y] = on.map((a) => a[0] & 15)
  assert(x !== y && x !== 9 && y !== 9)
  assert(list.some(([cmd, pressure]) => cmd === 208 + y && pressure > 0))
  assert(!list.some(([cmd, l, h]) => cmd === 224 + x && (l !== 0 || h !== 64)))
  assert(list.some(([cmd, l, h]) => cmd === 224 + y && h > 64))
  assert(list.some(([cmd, k, v]) => cmd === 176 + y && k === 6 && v === 48))
  assert.deepEqual(list.filter(([cmd]) => cmd === 224 + y).at(-1), [
    224 + y,
    0,
    64,
  ])
}
function live() {
  const log = [],
    clock = { p, channels: [], now: 0, output: { send: (a) => log.push(a) } }
  send(clock, a, 0, 2)
  send(clock, b, 0, 2)
  return log
}
console.log(
  'OK · MIDI em arquivo e porta simulada, bend, faixa e retorno ao centro',
)

{
  const project = initial()
  project.bars = 1
  project.patch.glide = 0.16
  project.harmony = 'Tríade'
  project.vibe.take = Array.from({ length: 128 }, (_, i) => [
    [1, i < 32 ? 0.05 : 0.45, 0.4],
    [6, i < 32 ? 0.45 : 0.05, 0.4],
  ])
  lane(project).cells = [...rhythms.Pulso].map(Number)
  const fixed = freeze(project, 'take')
  assert.deepEqual(
    fixed.slice(0, 4).map((e) => e.from),
    [undefined, undefined, 48, 55],
  )
  project.lead = true
  const led = freeze(project, 'take')
  assert.deepEqual(led[2].notes, [47, 50, 55])
  assert.deepEqual(led[3].notes, [55, 60, 64])
  assert.notDeepEqual(led[2].notes, fixed[2].notes)
  console.log('OK · inversões e glide independentes para dois dedos')
}
