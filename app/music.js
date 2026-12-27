export const names = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')
export const scales = {
  Maior: [0, 2, 4, 5, 7, 9, 11],
  Menor: [0, 2, 3, 5, 7, 8, 10],
  Pentatônica: [0, 2, 4, 7, 9],
  'Menor pentatônica': [0, 3, 5, 7, 10],
  Dórica: [0, 2, 3, 5, 7, 9, 10],
  Lídia: [0, 2, 4, 6, 7, 9, 11],
  Frígia: [0, 1, 3, 5, 7, 8, 10],
  Blues: [0, 3, 5, 6, 7, 10],
  Cromática: Array.from({ length: 12 }, (_, i) => i),
}
export const clamp = (x, l = 0, h = 1) => Math.max(l, Math.min(h, x))
export const noteName = (n) =>
  names[Math.round(n) % 12] + (Math.floor(Math.round(n) / 12) - 1)
export const hz = (n) => 440 * 2 ** ((n - 69) / 12)
export const keys = 'ASDFGHJKLÇ'
export const presets = [
  [
    'Aurora Keys',
    'Tabela de ondas',
    0.014,
    0.62,
    0.38,
    1.25,
    5100,
    0.32,
    0.24,
    0.18,
    6,
  ],
  ['Nebula Pad', 'Híbrida', 0.3, 0.75, 0.8, 2.6, 2600, 0.45, 0.46, 0.28, 11],
  [
    'Solar Pluck',
    'Subtrativa',
    0.007,
    0.19,
    0.09,
    0.38,
    3000,
    0.23,
    0.2,
    0.14,
    4,
  ],
  ['Lunar Glass', 'FM', 0.005, 0.85, 0.16, 1.4, 7200, 0.56, 0.38, 0.22, 0],
  [
    'Velvet Bass',
    'Subtrativa',
    0.013,
    0.23,
    0.61,
    0.19,
    680,
    0.68,
    0.04,
    0.02,
    5,
  ],
  [
    'Ion Strings',
    'Corda física',
    0.006,
    1.5,
    0.15,
    0.55,
    6400,
    0.42,
    0.19,
    0.12,
    0,
  ],
  ['Prism Choir', 'Aditiva', 0.19, 0.8, 0.69, 1.6, 4300, 0.37, 0.42, 0.12, 8],
  ['Stardust', 'Granular', 0.11, 0.36, 0.62, 1.8, 5400, 0.52, 0.39, 0.28, 0],
  [
    'Halo Bells',
    'Multiamostra',
    0.008,
    1.1,
    0.22,
    0.85,
    8200,
    0.22,
    0.27,
    0.19,
    0,
  ],
  [
    'Eclipse Lead',
    'Híbrida',
    0.03,
    0.26,
    0.73,
    0.42,
    2300,
    0.68,
    0.16,
    0.21,
    9,
  ],
  ['Pulse Kit', 'Bateria', 0.003, 0.15, 0.01, 0.1, 11000, 0.42, 0.1, 0, 0],
  [
    'Luz de Seda',
    'Cordas contínuas',
    0.022,
    0.37,
    0.79,
    0.36,
    4800,
    0.44,
    0.24,
    0.1,
    3,
  ],
].map(([name, engine, a, d, s, r, cut, morph, verb, delay, detune], i) => ({
  name,
  engine,
  a,
  d,
  s,
  r,
  cut,
  morph,
  verb,
  delay,
  detune,
  unison: engine === 'Cordas contínuas' ? 3 : detune ? 2 : 1,
  glide: i === 9 ? 0.12 : 0,
  res: 1.4,
  rate: 3,
  depth: 0,
  target: 'Filtro',
  motion: 'Timbre',
  sync: 0.75,
  blend: -1,
}))
export const modes = [
  'Iniciante',
  'Criativo',
  'Produtor',
  'Ao vivo',
  'Experimental',
]
export const spaces = [
  'Rainbow Ribbon',
  'Quantum Grid',
  'Orbital',
  'Spectral Ocean',
  'Constellation',
  'Dual Universe',
  'Sound Sculpting',
]
export const defaults = {
  preset: 0,
  root: 0,
  scale: 'Maior',
  oct: 3,
  mode: 1,
  space: 0,
  bpm: 120,
  volume: 0.72,
  tempo: 'Só gravação',
  division: 4,
  swing: 0,
  groove: 0,
  human: 0,
  gate: 0.76,
  arp: 'Desligado',
  harmony: 'Nota única',
  lead: false,
  gravity: 0,
  progress: 'Fixa',
  bars: 2,
  metro: false,
  showKeys: true,
  hand: 'Direita',
  sensitivity: 1,
  dead: 0.008,
  pinch: 0.34,
  patch: { ...presets[0] },
}
export const emptyTrack = (i) => ({
  name: 'Camada ' + (i + 1),
  events: [],
  vol: 0.85,
  solo: false,
  mute: false,
})
export const rhythms = {
  Fluxo: '1220101012221010',
  Pulso: '1000100010001000',
  Síncope: '1001001010010010',
  Deslize: '1222222212222222',
  Contínuo: '1222222222222222',
  Todos: '1111111111111111',
  Limpar: '0000000000000000',
}
export const newVibe = (mode = 'shared') => ({
  mode,
  lane: 1,
  fast: mode !== 'free',
  magnet: 0.8,
  solo: -1,
  speed: 1,
  reverse: false,
  take: [],
  lanes: Array.from({ length: 11 }, () => ({
    cells: [...rhythms.Fluxo].map(Number),
    preset: -1,
    shift: 0,
    on: true,
  })),
})
export const initial = () => ({
  ...structuredClone(defaults),
  preset: 11,
  patch: { ...presets[11] },
  vibe: newVibe(),
  tracks: Array.from({ length: 4 }, (_, i) => emptyTrack(i)),
  track: 0,
})
export function degree(p, i) {
  const s = scales[p.scale],
    l = s.length
  return (
    12 * (p.oct + 1) + p.root + s[((i % l) + l) % l] + 12 * Math.floor(i / l)
  )
}
export const steps = (p) =>
  Array.from({ length: keys.length }, (_, i) => degree(p, i))
export function harmony(p, i, beat, prev = []) {
  if (p.patch.engine === 'Bateria') return [36 + i]
  const seq = {
    'I · V · vi · IV': [0, 4, 5, 3],
    'vi · IV · I · V': [5, 3, 0, 4],
    'ii · V · I · I': [1, 4, 0, 0],
  }[p.progress]
  const off = seq ? seq[Math.floor(beat / 4) % 4] : 0
  const base = Math.floor(i),
    fraction = i - base
  let root =
    degree(p, base) + fraction * (degree(p, base + 1) - degree(p, base))
  if (p.gravity && fraction)
    root += (degree(p, Math.round(i)) - root) * p.gravity
  const ints = {
    'Nota única': [0],
    Terça: [0, 2],
    Tríade: [0, 2, 4],
    Sétima: [0, 2, 4, 6],
    Nona: [0, 2, 4, 6, 8],
    Oitavas: [0, scales[p.scale].length],
  }[p.harmony]
  let ns = ints.map((k) => degree(p, base + off + k) + root - degree(p, base))
  if (p.lead && prev.length === ns.length && ns.length > 1) {
    let best = Infinity,
      selected = ns
    for (let j = -ns.length; j <= ns.length; j++) {
      const alt = ns.map(
        (_, k) =>
          ns[(k + j + ns.length) % ns.length] +
          12 * Math.floor((k + j) / ns.length),
      )
      const cost = alt.reduce((v, n, k) => v + Math.abs(n - prev[k]), 0)
      if (cost < best && alt[0] >= 28 && alt.at(-1) <= 108) {
        best = cost
        selected = alt
      }
    }
    ns = selected
  }
  return ns.map((n) => clamp(n, 12, 120))
}
export const beatLen = (p) => 60 / p.bpm
export function grid(p, k) {
  const d = p.division
  return (
    (k +
      (k % 2 ? p.swing : 0) +
      [0, 0.08, -0.05, 0.04][((k % 4) + 4) % 4] * p.groove) /
    d
  )
}
export function snap(p, b, next = false) {
  let k = Math.floor(b * p.division)
  const opts = [k - 1, k, k + 1, k + 2].map((j) => grid(p, j))
  return next
    ? opts.find((t) => t >= b - 0.0001)
    : opts.sort((x, y) => Math.abs(x - b) - Math.abs(y - b))[0]
}
export const audible = (p, t) =>
  !t.mute && (!p.tracks.some((x) => x.solo) || t.solo)
export const loopEvents = (p) =>
  p.tracks.flatMap((t, i) =>
    audible(p, t)
      ? t.events.map((e) => ({ ...e, track: i, volume: t.vol }))
      : [],
  )
