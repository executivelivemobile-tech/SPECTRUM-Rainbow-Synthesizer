import { icon as I } from './icons.js'
import {
  clamp,
  initial,
  newVibe,
  steps,
  scales,
  names,
  keys,
  spaces,
  modes,
  presets,
  noteName,
  emptyTrack,
  loopEvents,
  beatLen,
} from './music.js'
import { travessia } from './travessia.js'
import { Clock, midi } from './clock.js'
import { render } from './audio.js'
import { Surface, color } from './surface.js'
import { validVibe, freeze } from './vibe.js'
import { moveUI } from './moves-ui.js'
import { Camera } from './camera.js'
const $ = (id) => document.getElementById(id),
  all = (s) => [...document.querySelectorAll(s)]
const modal = document.querySelector('dialog'),
  p = initial(),
  history = [],
  redo = [],
  scenes = [null, null, null]
let timer,
  saveTimer,
  muted = 0.72,
  page = '',
  tab = 0,
  eventIndex = 0,
  learn = false,
  midiAccess,
  inputPort,
  mapping,
  changed = false,
  songRequest = 0
const c = new Clock(p, refresh, checkpoint)
const s = new Surface($('field'), p, c, visual)
const cam = new Camera(p, c, s, notify, refresh)
const moves = moveUI(c, refresh, notify, openPage, modal)
const esc = (v) =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
function notify(msg) {
  const n = $('toast')
  ;(modal.open ? modal : document.body).append(n)
  n.textContent = msg
  n.classList.add('show')
  clearTimeout(timer)
  timer = setTimeout(() => n.classList.remove('show'), 3700)
}
function checkpoint() {
  history.push(structuredClone(p))
  if (history.length > 24) history.shift()
  redo.length = 0
}
function restore(data) {
  c.stop()
  cam.reset()
  c.moves.source = 'live'
  c.timing.reset()
  Object.assign(p, structuredClone(data))
  s.light = cam.on && p.vibe.fast
  c.mix()
  refresh()
}
function saveLocal() {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(
        'spectrum.v1',
        JSON.stringify({ ...project(), layersOn: c.layersOn }),
      )
    } catch {
      if (!changed) notify('Sem espaço local. Baixe o projeto em JSON.')
      changed = true
    }
  }, 350)
}
function project() {
  return { version: 1, project: p, scenes, mapping }
}
function btn(action, icon, label, cls = 'ico', txt = '', id = '') {
  return `<button type="button" data-a="${action}" class="${cls}" title="${label}" aria-label="${label}" ${id ? 'id="' + id + '"' : ''}>${icon ? I(icon) : ''}${txt}</button>`
}
const options = (vals, v) =>
  Object.entries(vals)
    .map(
      ([key, label]) =>
        `<option value="${esc(key)}" ${String(v) === key ? 'selected' : ''}>${esc(label)}</option>`,
    )
    .join('')
const dict = (arr) => Object.fromEntries(arr.map((a) => [a, a]))
function choose(k, title, vals, obj = p, cls = '', id = '') {
  let control = `<select aria-label="${title}" data-k="${k}">${options(vals, obj[k])}</select>`
  if (cls === 'field') return `<label class="field">${title}${control}</label>`
  return `<div class="cell" id="${id}"><div><span class="caption">${title}</span><span class="value">${esc(vals[obj[k]])}${I('chevron-down', 15)}</span></div>${control}</div>`
}
function pill(k, title, vals, icon) {
  return `<div class="pill"><span class="rain">${I(icon, 17)}</span>${vals[p[k]]}<span class="down">${I('chevron-down', 14)}</span><select class="overlay" aria-label="${title}" data-k="${k}">${options(vals, p[k])}</select></div>`
}
function range(id, val, low, high, step, title, attr = '') {
  return `<input id="${id}" type="range" aria-label="${title}" min="${low}" max="${high}" step="${step}" value="${val}" style="--v:${(100 * (val - low)) / (high - low)}%" ${attr}>`
}
const sep = '<div class="sep"></div>'
$('nav').innerHTML =
  btn('home', 'audio-waveform', 'Instrumento', 'active', 'Instrumento') +
  btn('synth', 'sliders-horizontal', 'Sintetizador', '', 'Sintetizador') +
  btn('loops', 'layers', 'Loop Station', '', 'Loop Station')
$('tools').innerHTML =
  btn('projects', 'folder-open', 'Projetos e exportação') +
  btn('save', 'save', 'Baixar projeto') +
  sep +
  btn('settings', 'settings', 'Configurações') +
  btn('help', 'circle-help', 'Guia rápido')
function thumb() {
  return (
    '<div id="thumb"><svg viewBox="0 0 60 52">' +
    Array.from(
      { length: 14 },
      (_, i) =>
        '<path fill="none" stroke="hsl(' +
        (250 + i * 3) +
        ' 98% 76%)" stroke-width=".72" d="' +
        Array.from(
          { length: 61 },
          (_, j) =>
            (j ? 'L' : 'M') +
            j +
            ' ' +
            (
              26 +
              Math.sin(j * (0.14 + 0.003 * p.preset) + 0.23 * i) *
                Math.sin(j * 0.052) *
                14 +
              (i - 7) * 0.8
            ).toFixed(2),
        ).join('') +
        '"/>',
    ).join('') +
    '</svg></div>'
  )
}
const divisions = {
  1: '1/4',
  2: '1/8',
  3: '1/8 T',
  4: '1/16',
  6: '1/16 T',
  8: '1/32',
}
function chrome() {
  $('strip').innerHTML = `<div class="area" id="preset">${thumb()}${choose(
    'preset',
    'Timbre',
    presets.map((x) => x.name),
  )}<div class="group">${btn('prev', 'chevron-left', 'Timbre anterior', 'arrow')}${btn('next', 'chevron-right', 'Próximo timbre', 'arrow')}</div></div>${sep}${choose('root', c.moves.on ? 'Pitch' : 'Tom', names)}${sep}${choose('scale', 'Escala', dict(Object.keys(scales)), p, '', 'scale')}${sep}<div class="group" id="oct">${btn('lower', 'minus', 'Diminuir oitava', 'arrow')}<div style="text-align:center"><span class="caption">Oitava</span><strong>${p.oct}</strong></div>${btn('higher', 'plus', 'Aumentar oitava', 'arrow')}</div>${sep}${btn('cam', cam.on ? 'video-off' : 'video', 'Alternar câmera', cam.on ? 'ghost active' : 'primary', cam.on ? 'Desligar câmera' : cam.busy ? 'Cancelar' : 'Ativar câmera', 'camera')}`
  $('stageTop').innerHTML =
    pill(
      'space',
      'Superfície',
      spaces,
      [
        'waves',
        'grid-3x3',
        'orbit',
        'audio-waveform',
        'sparkles',
        'combine',
        'aperture',
      ][p.space],
    ) +
    `<div class="group">${btn('guide', 'hand', 'Como tocar', 'ghost', '<span>Como tocar</span>')}${btn('keys', 'keyboard', 'Mostrar ou ocultar teclas', 'ico' + (p.showKeys ? ' active' : ''))}${btn('full', $('stage').classList.contains('full') ? 'minimize' : 'maximize', 'Tela cheia')}</div>`
  const layout = [0, 3, 6].includes(p.space)
  $('notes').innerHTML = steps(p)
    .map(
      (n, i) =>
        `<div class="note" style="--c:${color(i)}">${layout ? '<i></i>' + (p.patch.engine === 'Bateria' ? ['Kick', 'Snare', 'Hat', 'Tom', 'Open'][i % 5] : noteName(n)) : ''}${p.showKeys ? '<kbd>' + keys[i] + '</kbd>' : ''}</div>`,
    )
    .join('')
  $('foot').innerHTML =
    `<div class="status"><span class="light"></span><span id="status"></span></div><div class="group">${pill('mode', 'Modo de experiência', modes, 'sparkles')}${btn('assist', 'wand-sparkles', 'Assistência musical', 'assistButton', '<span class="desktop">Assistência musical</span>')}</div>`
  $('gesture').textContent = ''
}
function transport() {
  moves.bar()
  $('transport').innerHTML =
    `<div class="group" id="controls">${btn('play', c.running ? 'square' : 'play', c.running ? 'Parar' : 'Reproduzir', 'round', '', 'play')}${btn('record', '', c.rec ? 'Finalizar gravação' : 'Gravar camada ' + (p.track + 1), 'round' + (c.rec ? ' recording' : ''), '<span></span>', 'record')}${btn('metro', 'metronome', 'Metrônomo', 'ico' + (p.metro ? ' active' : ''))}</div>${sep}
 <label class="group tempo"><input aria-label="BPM" type="number" id="bpm" value="${p.bpm}" min="40" max="240"><span class="caption">BPM</span></label>
 <div id="steps" aria-label="Sequenciador"></div>${sep}
 ${c.moves.on ? moves.pattern() : choose('division', 'Quantização', divisions)}${sep}
 <div id="volume" class="group">${btn('mute', p.volume ? 'volume-2' : 'volume-x', 'Silenciar ou restaurar volume')}${range('vol', p.volume, 0, 1, 0.01, 'Volume')}<div id="meter">${'<i></i>'.repeat(11)}</div></div>`
  paintSteps()
}
function paintSteps() {
  if (c.moves.on) return moves.steps()
  const t = p.tracks[p.track],
    base = c.running ? (Math.floor(Math.max(0, c.beat) / 4) % p.bars) * 4 : 0
  $('steps').innerHTML = Array.from({ length: 16 }, (_, i) =>
    btn(
      'step-' + i,
      '',
      'Passo ' + (i + 1) + ' · alternar nota ' + noteName(steps(p)[0]),
      t.events.some((e) => Math.floor((e.start - base) * 4) === i)
        ? 'filled'
        : '',
    ),
  ).join('')
  $('steps').dataset.base = base
}
let beatStep = -1,
  lastStatus = '',
  lastInfo = 0
function visual(u, data) {
  moves.draw()
  const t = c.running ? Math.max(0, c.beat) : 0,
    k = Math.floor(t * 4) % 16
  if (
    !c.moves.on &&
    $('steps') &&
    Number($('steps').dataset.base) !== (Math.floor(t / 4) % p.bars) * 4
  )
    paintSteps()
  Array.from($('steps').children).forEach((v, i) =>
    v.classList.toggle(
      'beat',
      c.moves.on ? c.running && c.moves.step === i : k === i,
    ),
  )
  if (k !== beatStep) {
    all('.pad').forEach((el) =>
      Array.from(el.children).forEach((v, i) =>
        v.classList.toggle('beat', k === i && c.running),
      ),
    )
    beatStep = k
  }
  Array.from($('notes').children).forEach((v, i) =>
    v.classList.toggle('lit', u[i] > 0.09),
  )
  Array.from($('meter').children).forEach(
    (v, i) => (v.style.height = 3 + data[i * 3] * 0.085 + 'px'),
  )
  if (modal.open)
    all('.roll i').forEach(
      (v) => (v.style.left = ((t % (p.bars * 4)) * 25) / p.bars + '%'),
    )
  const progress = $('songProgress')
  if (progress && c.song)
    progress.value = Math.max(0, Math.min(1, t / (c.song.project.bars * 4)))
  const status = c.song
    ? 'Exemplo · ' + c.song.name
    : c.moves.source === 'demo'
      ? 'Exemplo · uma volta'
      : c.moves.source === 'take'
        ? 'Trajetória em repetição'
        : c.rec
          ? 'Gravando · Camada ' + (p.track + 1)
          : cam.on
            ? 'Câmera local · ' + s.hands.length + ' mão(s)'
            : c.running
              ? 'Compasso ' +
                ((Math.floor(t / 4) % p.bars) + 1) +
                ' / ' +
                p.bars
              : c.c
                ? 'Áudio · ' + c.c.sampleRate / 1000 + ' kHz'
                : 'Pronto para tocar'
  if (status !== lastStatus || !$('status').textContent) {
    $('status').textContent = status
    lastStatus = status
  }
  if ($('perf') && performance.now() - lastInfo > 250) {
    lastInfo = performance.now()
    const ms = (n) =>
      Number.isFinite(n) ? n.toFixed(1) + ' ms' : 'indisponível'
    const stat = (k, label) => {
      const r = c.timing.stats(k)
      return r
        ? label +
            ' · ' +
            ms(r.median) +
            ' / ' +
            ms(r.p95) +
            ' (' +
            r.count +
            ')'
        : label + ' · sem dados'
    }
    $('perf').innerHTML = [
      '<strong>Mediana / P95 (amostras)</strong>',
      ...(cam.on
        ? [
            'Câmera · ' +
              (cam.fps ? Math.round(cam.fps) + ' fps' : 'taxa indisponível') +
              (cam.reader ? ' · direta' : ' · vídeo'),
            stat('frame', 'Intervalo entre quadros'),
            stat('capture', 'Captura até quadro'),
            stat('detect', 'Reconhecimento'),
            stat('pipeline', 'Quadro até resultado'),
          ]
        : ['Câmera desligada']),
      c.moves.on
        ? stat('attack', 'Atraso ao disparar bloco')
        : 'Espera agendada · ' + ms(c.c ? c.wait : null),
      'Passos atrasados ignorados · ' + (c.timing.stats('late')?.count || 0),
      'Base do áudio · ' + ms(c.c?.baseLatency * 1000),
      'Saída estimada · ' +
        ms(c.c?.outputLatency > 0 ? c.c.outputLatency * 1000 : null),
      'Vozes em processamento · ' + (c.r?.voices.size || 0),
    ].join('<br>')
  }
}
function refresh(why) {
  if (why === 'captured') notify('Trajetória pronta. Experimente outro ritmo.')
  if (why === 'empty')
    notify('Nenhum movimento capturado. Toque ou mostre a mão durante a volta.')
  if (why === 'event' && c.moves.on) {
    saveLocal()
    if (page === 'loops' && modal.open) drawDialog()
    return
  }
  if (why === 'full') return notify('Limite de 2.048 eventos nesta camada.')
  if (why !== 'event') {
    chrome()
    transport()
  } else paintSteps()
  if (modal.open && !(page === 'event' && why === 'event')) drawDialog()
  saveLocal()
}
function setPreset(i) {
  p.preset = i
  p.patch = { ...presets[i] }
  c.mix()
}
function setupMode(i) {
  Object.assign(
    p,
    [
      {
        tempo: 'Só gravação',
        scale: 'Pentatônica',
        gravity: 1,
        harmony: 'Tríade',
        lead: true,
        arp: 'Desligado',
        space: 0,
      },
      {
        tempo: 'Só gravação',
        scale: 'Maior',
        gravity: 0,
        harmony: 'Nota única',
        lead: false,
        arp: 'Desligado',
        space: 0,
      },
      {
        tempo: 'Estrita',
        scale: 'Menor',
        gravity: 0.8,
        harmony: 'Sétima',
        lead: true,
        arp: 'Sobe',
        space: 1,
      },
      {
        tempo: 'Livre',
        scale: 'Maior',
        gravity: 0,
        harmony: 'Nota única',
        lead: false,
        arp: 'Desligado',
        space: 0,
      },
      {
        tempo: 'Livre',
        scale: 'Cromática',
        gravity: 0,
        harmony: 'Nota única',
        lead: false,
        arp: 'Desligado',
        space: 6,
      },
    ][i],
    { progress: 'Fixa' },
  )
}
function perform(id, x, y, first) {
  if (c.moves.on) return c.moves.contact(id, x, y)
  let i = s.hit(x, y),
    h = c.held.get(id),
    sculpt = p.space === 6
  let m = sculpt ? x : clamp(p.patch.morph + (x * 10 - i - 0.5) * 0.44),
    level = clamp(1 - y * 0.8, 0.18, 1)
  if (first || !h || (!sculpt && p.mode !== 4 && h.i !== i)) {
    c.down(id, p.mode === 4 ? clamp(x * 10 - 0.5, 0, 9) : i, level, m)
    h = c.held.get(id)
    h.initial = x
  }
  if (sculpt) s.sphere = { stretch: x, rotation: (x - 0.5) * 4, squeeze: y }
  c.mod(id, {
    x: level,
    m,
    filter: sculpt ? (1 - y * 2) * 2 : 0,
    b: p.mode === 4 ? 1550 * (x - h.initial) : 0,
  })
}
let field = $('field')
function pointer(e) {
  let r = field.getBoundingClientRect(),
    id = 'ptr' + e.pointerId
  if (e.type === 'pointerdown') {
    if (e.button !== 0) return
    takeControl()
    field.setPointerCapture(e.pointerId)
  } else if (!field.hasPointerCapture(e.pointerId)) return
  perform(
    id,
    clamp((e.clientX - r.left) / r.width),
    clamp((e.clientY - r.top) / r.height),
    e.type === 'pointerdown',
  )
}
field.onpointerdown = field.onpointermove = pointer
field.onlostpointercapture =
  field.onpointercancel =
  field.onpointerup =
    (e) => {
      c.moves.lift('ptr' + e.pointerId)
      c.up('ptr' + e.pointerId)
    }
const codes = [
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyF',
  'KeyG',
  'KeyH',
  'KeyJ',
  'KeyK',
  'KeyL',
  'Semicolon',
]
function takeControl() {
  if (c.moves.source !== 'live') {
    c.stop()
    c.start()
  }
}
window.onkeydown = (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
  if (e.key === 'Escape') {
    ++songRequest
    if (cam.on || cam.busy) cam.stop()
    if (!modal.open) $('stage').classList.remove('full')
    c.stop()
    return
  }
  if (
    ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName) &&
    e.target.type !== 'range'
  )
    return
  if (e.code === 'Space') {
    e.preventDefault()
    return toggle()
  }
  let i = codes.indexOf(e.code)
  if (i >= 0) {
    if (c.song || (modal.open && page === 'projects')) return
    e.preventDefault()
    takeControl()
    if (c.moves.on) return c.moves.contact('key' + e.code, (i + 0.5) / 10, 0.25)
    c.down('key' + e.code, i)
  }
}
window.onkeyup = (e) => {
  c.moves.lift('key' + e.code)
  c.up('key' + e.code)
}
window.onblur = () => {
  if (c.song || c.moves.source === 'demo') c.stop()
  c.moves.clear()
  c.offAll()
  cam.reset()
}
document.onvisibilitychange = () => {
  if (document.hidden) {
    ++songRequest
    c.stop()
    cam.stop()
  }
}
window.onpagehide = () => {
  cam.stop()
  c.stop()
  try {
    localStorage.setItem(
      'spectrum.v1',
      JSON.stringify({ ...project(), layersOn: c.layersOn }),
    )
  } catch {}
}
function toggle() {
  ++songRequest
  if (c.running) return c.stop()
  if (modal.open && page === 'projects') return
  c.start()
  if (!c.moves.on && !p.metro && !loopEvents(p).length)
    notify('Loop vazio. Toque uma nota ou abra Horizonte no menu de projetos.')
}
function download(blob, name) {
  let a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'Spectrum-' + name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}

function slider(k, title, min = 0, max = 1, step = 0.01, obj = p) {
  return `<label class="field"><span>${title}<output>${obj[k]}</output></span>${range('v-' + k, obj[k], min, max, step, title, 'data-range="' + k + '"')}</label>`
}
const pick = (k, title, vals, obj = p) =>
  choose(k, title, Array.isArray(vals) ? dict(vals) : vals, obj, 'field')
const grid = (html) => '<div class="grid">' + html + '</div>'
const hint = (str) => '<p>' + str + '</p>'
const action = (k, icon, title, cls = '') =>
  btn(k, icon, title, 'ghost ' + cls, title)
const tabs = (arr) =>
  '<div class="tabbar">' +
  arr
    .map((x, i) => btn('tab-' + i, '', x, i === tab ? 'active' : '', x))
    .join('') +
  '</div>'
function synth() {
  const o = p.patch,
    sl = (...args) => slider(...args, o)
  return (
    tabs(['Oscilador', 'Envelope', 'Modulação', 'Efeitos']) +
    choose(
      'preset',
      'Timbre de partida',
      presets.map((x) => x.name),
      p,
      'field',
    ) +
    [
      grid(
        pick(
          'engine',
          'Síntese',
          Array.from(new Set(presets.map((a) => a.engine))),
          o,
        ) +
          sl('morph', 'Timbre', 0, 1, 0.01) +
          sl('unison', 'Uníssono · osciladores', 1, 4, 1) +
          sl('detune', 'Desafinação · cents', 0, 32, 1) +
          sl('glide', 'Glide · s', 0, 0.5, 0.01) +
          sl('cut', 'Filtro · Hz', 80, 16000, 10),
      ) +
        hint(
          'Uníssono, glide e mistura de ondas atuam nos osciladores. Corda, kit, grãos e multiamostras usam fontes próprias.',
        ),
      grid(
        sl('a', 'Ataque · s', 0.003, 2, 0.001) +
          sl('d', 'Decaimento · s', 0.01, 3, 0.01) +
          sl('s', 'Sustentação', 0, 1, 0.01) +
          sl('r', 'Liberação · s', 0.03, 4, 0.01) +
          sl('res', 'Ressonância · Q', 0.1, 12, 0.1) +
          sl('cut', 'Filtro · Hz', 80, 16000, 10),
      ),
      grid(
        pick('target', 'LFO → destino', ['Filtro', 'Volume', 'Altura'], o) +
          pick(
            'motion',
            'Gesto → destino',
            ['Timbre', 'Filtro', 'Volume', 'Altura'],
            o,
          ) +
          sl('rate', 'Frequência · Hz', 0.1, 16, 0.1) +
          sl('depth', 'Profundidade', 0, 1, 0.01) +
          pick(
            'blend',
            'Misturar com outro timbre',
            {
              '-1': 'Desligado',
              ...Object.fromEntries(
                presets.flatMap((t, i) => (i === 10 ? [] : [[i, t.name]])),
              ),
            },
            o,
          ),
      ) +
        hint(
          'A segunda mão e o controle Timbre misturam as duas vozes. O extremo esquerdo mantém o timbre de partida e o direito seleciona a segunda voz.',
        ),
      grid(
        sl('verb', 'Reverberação', 0, 0.85, 0.01) +
          sl('delay', 'Eco', 0, 0.82, 0.01) +
          pick(
            'sync',
            'Tempo do eco',
            { 0.25: '1/16', 0.5: '1/8', 0.75: '1/8 pontuada', 1: '1/4' },
            o,
          ),
      ),
    ][tab] +
    '<div class="row">' +
    action('audition', 'play', 'Ouvir timbre') +
    action('resetpatch', 'rotate-ccw', 'Restaurar timbre') +
    '</div>' +
    hint(
      'Toque A–Ç para ouvir cada ajuste nas próximas notas. Cada nota gravada conserva o timbre que você usou.',
    )
  )
}
function assist() {
  return (
    tabs(['Harmonia', 'Ritmo']) +
    (tab === 0
      ? grid(
          pick('harmony', 'Harmonização', [
            'Nota única',
            'Terça',
            'Tríade',
            'Sétima',
            'Nona',
            'Oitavas',
          ]) +
            pick('progress', 'Progressão por compasso', [
              'Fixa',
              'I · V · vi · IV',
              'vi · IV · I · V',
              'ii · V · I · I',
            ]) +
            pick('lead', 'Inversões automáticas', {
              true: 'Condução de vozes',
              false: 'Posição fundamental',
            }) +
            slider('gravity', 'Atração melódica'),
        ) +
        hint(
          'A escala restringe as notas. No modo Experimental, a atração aproxima alturas contínuas do grau mais próximo. A progressão transpõe os graus tocados. Para ouvir quatro compassos, escolha 4 em Loop Station.',
        )
      : grid(
          pick('tempo', 'Quantizar', ['Livre', 'Só gravação', 'Estrita']) +
            pick('division', 'Divisão · T = tercina', divisions) +
            pick('arp', 'Repetição e arpejo', [
              'Desligado',
              'Repetir',
              'Sobe',
              'Desce',
              'Pendular',
            ]) +
            slider('gate', 'Gate', 0.1, 1, 0.01) +
            slider('swing', 'Swing', 0, 0.65, 0.01) +
            slider('groove', 'Groove') +
            slider('human', 'Humanização'),
        ) +
        hint(
          c.moves.on
            ? 'Em Vibe Moves, os blocos controlam ataques e o gate controla o fim. Swing e groove deslocam os blocos. Quantização e arpejo são do modo Livre.'
            : 'Só gravação mantém a resposta imediata. Estrita espera a próxima divisão. Humanização desloca o arpejo e a reprodução ao vivo em até 20 ms.',
        ))
  )
}
function settings() {
  return (
    tabs(['Câmera', 'MIDI', 'Latência']) +
    [
      grid(
        pick('hand', 'Mão dominante', ['Direita', 'Esquerda']) +
          slider('sensitivity', 'Sensibilidade', 0.5, 2, 0.05) +
          slider('pinch', 'Limiar de pinça', 0.16, 0.7, 0.01) +
          slider('dead', 'Zona morta', 0, 0.04, 0.001),
      ) +
        '<div class="row">' +
        action(
          'cam',
          'video',
          cam.on ? 'Desligar câmera' : cam.busy ? 'Cancelar' : 'Ativar câmera',
        ) +
        action('cal', 'crosshair', 'Calibrar pinça') +
        '</div>' +
        (cam.devices.length
          ? '<label class="field">Câmera<select id="camDevice">' +
            options(
              {
                '': 'Automática',
                ...Object.fromEntries(
                  cam.devices.map((d, i) => [
                    d.deviceId,
                    d.label || 'Câmera ' + (i + 1),
                  ]),
                ),
              },
              cam.device,
            ) +
            '</select></label>'
          : '') +
        hint(
          'A câmera roda localmente. Para calibrar, mostre só a mão dominante, feche a pinça e mantenha-a parada. Procure boa iluminação.',
        ),
      midiAccess
        ? grid(
            '<label class="field">Entrada<select id="mIn">' +
              options(
                {
                  '': 'Desconectada',
                  ...Object.fromEntries(
                    [...midiAccess.inputs].map(([k, v]) => [k, esc(v.name)]),
                  ),
                },
                inputPort?.id || '',
              ) +
              '</select></label><label class="field">Saída<select id="mOut">' +
              options(
                {
                  '': 'Desconectada',
                  ...Object.fromEntries(
                    [...midiAccess.outputs].map(([k, v]) => [k, esc(v.name)]),
                  ),
                },
                c.output?.id || '',
              ) +
              '</select></label>',
          ) +
          '<div class="row">' +
          action(
            'mpe',
            'cable',
            c.mpe ? 'Expressão ligada' : 'Ativar expressão por canal',
            c.mpe ? 'active' : '',
          ) +
          action(
            'learn',
            'radio',
            learn ? 'Mova um controle…' : 'Aprender CC de timbre',
          ) +
          '</div>' +
          hint(
            'CC aprendido · ' +
              (mapping ?? 'nenhum') +
              '. Use uma porta virtual do sistema para chegar à DAW. Vibe Moves usa canais independentes, pressão, CC11, CC74 e pitch bend de ±48 semitons. O botão de expressão estende esse envio ao modo Livre. Evite conectar a saída à mesma entrada.',
          )
        : action('midiConnect', 'cable', 'Conectar MIDI') +
          hint(
            'Requer Web MIDI, permissão do navegador e uma porta disponível.',
          ),
      '<div class="row">' +
        action(
          'timing',
          'audio-waveform',
          p.vibe.fast ? 'Resposta rápida ligada' : 'Ligar resposta rápida',
          p.vibe.fast ? 'active' : '',
        ) +
        action(
          'hands',
          '',
          'Rastrear · ' + (cam.numHands === 2 ? 'duas mãos' : 'uma mão'),
          cam.numHands === 1 ? 'active' : '',
        ) +
        action('measure', '', 'Zerar medições') +
        '</div>' +
        hint(
          'A resposta rápida pede 60 fps, prioriza o quadro mais recente e usa proteção de picos sem antecipação. Se tocar com uma mão, selecione uma mão para reduzir o processamento. Ao mudar de perfil, o transporte é interrompido e a câmera ativa é reiniciada.',
        ) +
        '<p id="perf"></p>' +
        hint(
          'Toque durante alguns compassos. O P95 cobre 95% das últimas 240 medições de cada etapa. O reconhecimento faz parte do tempo do quadro até o resultado. O atraso do bloco mede o relógio de áudio até o disparo, sem a espera pelo ritmo. O atraso acústico exige medição externa.',
        ),
    ][tab]
  )
}
function loops() {
  let html =
    '<div class="row">' +
    action(
      'play',
      c.running ? 'square' : 'play',
      c.running ? 'Parar' : 'Tocar',
    ) +
    action(
      'record',
      'circle',
      c.rec ? 'Encerrar' : 'Gravar',
      c.rec ? 'danger' : '',
    ) +
    btn('undo', 'undo-2', 'Desfazer') +
    btn('redo', 'redo-2', 'Refazer') +
    choose('bars', 'Compassos', { 1: 1, 2: 2, 4: 4, 8: 8 }) +
    action('projects', 'download', 'Exportar') +
    '</div>'
  html += tabs(['Camadas', 'Bateria', 'Cenas'])
  if (tab === 1) {
    html += hint(
      'Programe uma batida de 16 passos na camada selecionada. Cada alteração vale para todos os compassos do loop.',
    )
    for (let j = 0; j < 5; j++) {
      const n = 36 + j
      html +=
        '<div class="line"><span class="trackLabel">' +
        ['Bumbo', 'Caixa', 'Chimbal', 'Tom', 'Aberto'][j] +
        '</span><div class="pad">' +
        Array.from({ length: 16 }, (_, i) =>
          btn(
            'kit-' + j + '-' + i,
            '',
            'Passo ' + (i + 1),
            p.tracks[p.track].events.some(
              (e) =>
                e.notes[0] === n &&
                e.patch.engine === 'Bateria' &&
                e.start % 4 === i / 4,
            )
              ? 'active'
              : '',
          ),
        ).join('') +
        '</div></div>'
    }
    return html + '<br>' + action('pattern', 'drum', 'Inserir ritmo base')
  }
  if (tab === 2)
    return (
      html +
      hint(
        'Cada cena guarda a execução inteira, incluindo mixagem, timbres, relógio e camadas. Carregar uma cena interrompe o transporte.',
      ) +
      scenes
        .map(
          (item, i) =>
            '<div class="line">Cena ' +
            (i + 1) +
            '<div class="row">' +
            action('store-' + i, 'save', item ? 'Substituir' : 'Capturar') +
            (item ? action('recall-' + i, 'play', 'Carregar') : '') +
            '</div></div>',
        )
        .join('')
    )
  html += hint(
    'Selecione uma camada para sobrepor notas. Clique numa nota para editar. M silencia e S isola. Espaço inicia ou para o loop.',
  )
  return (
    html +
    p.tracks
      .map(
        (t, i) =>
          `<div class="track ${p.track === i ? 'selected' : ''}"><div class="row">${action('track-' + i, p.track === i ? 'circle-dot' : 'circle', t.name)}<span class="hint desktop" style="margin:0">${t.events.length} eventos</span>${range('mix' + i, t.vol, 0, 1, 0.01, 'Volume da camada ' + (i + 1), 'data-mix="' + i + '"')}${action('muteT-' + i, '', 'M', t.mute ? 'active' : '')}${action('solo-' + i, '', 'S', t.solo ? 'active' : '')}${btn('clear-' + i, 'trash-2', 'Limpar camada')}</div><div class="roll">${t.events.map((e, j) => '<button title="' + e.notes.map(noteName).join(' ') + '" data-a="edit-' + i + '-' + j + '" style="left:' + (e.start * 25) / p.bars + '%;width:' + (e.dur * 25) / p.bars + '%;top:' + (32 - (e.notes[0] % 24) * 1.3) + 'px;background:' + color((e.notes[0] | 0) % 10) + '"></button>').join('')}<i></i></div></div>`,
      )
      .join('')
  )
}
function eventEditor() {
  const e = p.tracks[p.track].events[eventIndex]
  return (
    hint(
      e.patch.name +
        ' · ' +
        e.notes.map(noteName).join(' + ') +
        ' · ' +
        e.auto.length +
        ' pontos de automação',
    ) +
    grid(
      slider('start', 'Início em tempos', 0, p.bars * 4 - 0.0625, 0.0625, e) +
        slider('dur', 'Duração em tempos', 0.0625, p.bars * 4, 0.0625, e) +
        slider('x', 'Intensidade', 0.01, 1, 0.01, e) +
        slider('m', 'Timbre', 0, 1, 0.01, e),
    ) +
    '<div class="row">' +
    action('transposeDown', 'minus', 'Semitom') +
    action('transposeUp', 'plus', 'Semitom') +
    action('delete', 'trash-2', 'Excluir') +
    action('loops', 'check', 'Concluir') +
    '</div>'
  )
}
async function songAction(id, edit) {
  const token = ++songRequest
  c.stop()
  c.init()
  try {
    const name = id === 'travessia' ? 'Travessia' : 'Horizonte'
    const data =
      id === 'travessia'
        ? { version: 1, project: travessia(), scenes: [null, null, null] }
        : window.spectrumFiles?.example ||
          (await (await fetch('./Horizonte.json')).json())
    if (
      token !== songRequest ||
      !modal.open ||
      page !== 'projects' ||
      document.hidden
    )
      return
    if (!valid(data)) throw Error()
    if (edit) {
      checkpoint()
      modal.close()
      c.layersOn = true
      restore(data.project)
      notify(name + ' aberto para edição. Desfaça na Loop Station para voltar.')
    } else c.listen(name, data.project)
  } catch {
    if (token === songRequest)
      notify('Não foi possível abrir o exemplo. Tente novamente.')
  }
}
function projects() {
  const examples = [
    ['travessia', 'Travessia'],
    ['demo', 'Horizonte'],
  ]
    .map(([id, name]) => {
      const playing = c.song?.name === name
      return (
        '<div class="exampleRow">' +
        btn(
          playing ? 'stopSong' : id,
          playing ? 'square' : 'circle-play',
          (playing ? 'Parar ' : 'Ouvir ') + name,
          'listbtn' + (playing ? ' playing' : ''),
          (playing ? 'Parar ' : 'Ouvir ') + name,
        ) +
        btn(
          'editSong-' + id,
          '',
          'Abrir ' + name + ' para edição',
          'ghost',
          'Editar',
        ) +
        '</div>' +
        (playing
          ? '<progress aria-label="Progresso do exemplo" id="songProgress" max="1" value="0"></progress>'
          : '')
      )
    })
    .join('')
  return (
    examples +
    hint(
      'Ouvir toca uma vez. Fechar esta janela encerra o exemplo. Editar abre as quatro camadas no seu projeto. Você pode desfazer na Loop Station.',
    ) +
    [
      ['save', 'save', 'Baixar projeto', 'JSON'],
      ['open', 'upload', 'Abrir projeto', 'JSON'],
      ['wav', 'audio-waveform', 'Exportar áudio', 'WAV · 44,1 kHz'],
      ['wav24', 'audio-waveform', 'WAV · PCM 24 bits', '44,1 kHz'],
      ['wav32', 'audio-waveform', 'WAV · float 32 bits', '44,1 kHz'],
      ['mid', 'piano', 'Exportar notas', 'MIDI'],
      ['new', 'file-plus-2', 'Novo projeto', ''],
    ]
      .map(([k, ic, name, ext]) =>
        btn(k, ic, name, 'listbtn', name + '<span>' + ext + '</span>'),
      )
      .join('') +
    hint(
      'Sua sessão é restaurada neste navegador. Baixe o JSON para manter uma cópia portátil. WAV e MIDI respeitam M e S da Loop Station e incluem a trajetória em reprodução. Silenciar fundo vale só para tocar ao vivo. Para salvar o som ao vivo, grave na camada. O MIDI leva notas e controles, sem o áudio dos timbres. Para os slides use canais independentes com bend de ±48 semitons.',
    )
  )
}
function guide() {
  return (
    tabs(['Tocar', 'Esculpir', 'Produzir']) +
    [
      '<h3>Vibe Moves</h3>' +
        hint(
          'Escolha a primeira nota em Pitch, a oitava e a escala. Dê play. Segure as teclas ou deslize nas cores. Com a câmera, estenda os dedos. A esquerda é grave, a direita é aguda. Quanto mais alto, mais forte.',
        ) +
        hint(
          'Clique para acender ou apagar um bloco. Arraste por vários para sustentar. Um bloco curto lê o dedo no ataque. Os longos acompanham o deslize e o vibrato. Sem dedos, não há ataque. Use Trajetória para capturar uma volta ou isolar um dedo. Em Por dedo, cada um tem ritmo, oitava e timbre próprios.',
        ) +
        hint(
          'Ouvir exemplo toca uma vez. Para interromper, use Parar exemplo ou Esc. Se houver uma gravação anterior, Silenciar fundo conserva as notas. O metrônomo tem botão próprio.',
        ) +
        '<h3>Livre</h3>' +
        hint(
          'Pressione A S D F G H J K L Ç ou clique na faixa. Deslize para escolher notas e suba para dar intensidade. No teclado internacional, a última tecla é a que fica à direita do L.',
        ) +
        '<h3>Câmera no modo Livre</h3>' +
        hint(
          'Ative a câmera e mostre a palma. Mova o indicador até a nota e junte-o ao polegar. Separe para soltar. A altura da segunda mão muda o timbre. Faça outra pinça para tocar duas notas.',
        ) +
        hint(
          'Em Configurações, calibre a pinça. Esc interrompe o som. Troque de modo no rodapé.',
        ),
      hint(
        'Selecione Sound Sculpting no menu da superfície. Com o mouse, arraste para girar e filtrar. Com a câmera, faça uma pinça e gire o pulso. Afaste as mãos para abrir o som, aproxime para comprimir e feche mais a pinça para dar precisão.',
      ) +
        hint(
          'A segunda pinça acrescenta uma voz. Segure ambas imóveis por cerca de um segundo para congelar. Abra as duas para soltar com evolução. Se as mãos sumirem, o som é interrompido.',
        ) +
        action('sculpt', 'aperture', 'Abrir Sound Sculpting'),
      hint(
        'Clique no círculo vermelho para gravar. Toque e pressione o círculo novamente para ouvir o loop. Selecione outra camada em Loop Station para sobrepor. Clique nos passos da tela principal para alternar a tônica.',
      ) +
        hint(
          'Use Assistência musical para configurar acordes e quantização. O menu de projetos exporta o loop em WAV ou MIDI. O projeto JSON conserva a sessão.',
        ) +
        action('assist', 'wand-sparkles', 'Assistência musical'),
    ][tab]
  )
}
function drawDialog() {
  const titles = {
    moves: 'Trajetória e dedos',
    help: 'Como tocar',
    synth: 'Sintetizador',
    settings: 'Configurações',
    assist: 'Assistência musical',
    projects: 'Projetos',
    loops: 'Loop Station',
    event: 'Editar nota',
    fresh: 'Iniciar novo projeto?',
  }
  modal.classList.toggle('wide', page === 'loops')
  $('dialog').innerHTML =
    '<div class="heading"><h2>' +
    titles[page] +
    '</h2>' +
    btn('close', 'x', 'Fechar') +
    '</div>' +
    {
      moves: moves.settings,
      help: guide,
      synth,
      settings,
      assist,
      projects,
      loops,
      event: eventEditor,
      fresh: () =>
        hint(
          'A sessão atual e as cenas serão substituídas. Guarde uma cópia antes de continuar.',
        ) +
        action('save', 'save', 'Baixar projeto') +
        ' ' +
        action('confirm', 'file-plus-2', 'Começar do zero', 'danger'),
    }[page]()
}
function openPage(name) {
  if (c.song || (c.moves.source === 'demo' && name !== 'moves')) c.stop()
  tab = 0
  page = name
  drawDialog()
  if (!modal.open) modal.showModal()
}
function closePanel() {
  ++songRequest
  if (c.song) c.stop()
  modal.close()
}
modal.onclick = (e) => {
  if (e.target === modal) closePanel()
}
modal.onclose = () => {
  ++songRequest
  if (c.song) c.stop()
  learn = false
  page = ''
  $('dialog').innerHTML = ''
  document.body.append($('toast'))
  saveLocal()
}

function addStep(at, drum = -1) {
  const t = p.tracks[p.track],
    isKit = drum >= 0,
    n = isKit ? 36 + drum : steps(p)[0]
  const k = t.events.findIndex(
    (e) =>
      e.start === at &&
      e.notes[0] === n &&
      (e.patch.engine === 'Bateria') === isKit,
  )
  if (k >= 0) t.events.splice(k, 1)
  else {
    if (t.events.length >= 2048)
      return notify('Limite de 2.048 eventos nesta camada.')
    const patch = { ...(isKit ? presets[10] : p.patch) }
    t.events.push({
      start: at,
      notes: [n],
      patch,
      x: 0.82,
      m: patch.morph,
      b: 0,
      filter: 0,
      dur: 0.23,
      auto: [],
    })
  }
}
async function connect() {
  if (!navigator.requestMIDIAccess)
    return notify('Web MIDI indisponível neste navegador.')
  try {
    midiAccess = await navigator.requestMIDIAccess()
    midiAccess.onstatechange = () => {
      if (c.output?.state === 'disconnected') {
        c.output = undefined
        c.channels = []
      }
      if (inputPort?.state === 'disconnected') {
        inputPort.onmidimessage = null
        inputPort = undefined
        c.offAll('midi')
      }
      if (page === 'settings') drawDialog()
    }
    drawDialog()
  } catch {
    notify('Não foi possível acessar MIDI. Confira a permissão.')
  }
}
function incoming({ data }) {
  if (c.song || c.moves.source === 'demo') return
  const [status, n, v] = data,
    id = 'midi' + (status & 15) + '-' + n
  if ((status & 240) === 144 && v) c.down(id, 0, v / 127, p.patch.morph, [n])
  if ((status & 240) === 128 || ((status & 240) === 144 && !v)) c.up(id)
  if ((status & 240) === 176) {
    if (learn) {
      mapping = n
      learn = false
      notify('Timbre associado ao CC ' + n)
      saveLocal()
      if (page === 'settings') drawDialog()
    }
    if (n === mapping) {
      p.patch.morph = v / 127
      saveLocal()
      for (const k of c.held.keys()) c.mod(k, { m: v / 127 })
    }
  }
}
document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-a]')
  if (!b) return
  if (page === 'projects') ++songRequest
  const [k, i, j] = b.dataset.a.split('-'),
    n = Number(i),
    q = Number(j)
  if (['synth', 'settings', 'assist', 'projects', 'loops', 'help'].includes(k))
    return openPage(k)
  switch (k) {
    case 'guide':
      return openPage('help')
    case 'home':
    case 'close':
      return closePanel()
    case 'tab':
      tab = n
      return drawDialog()
    case 'keys':
      p.showKeys = !p.showKeys
      break
    case 'dismissCam':
      return cam.busy ? cam.stop() : cam.notice()
    case 'copyCam':
      try {
        await navigator.clipboard.writeText(location.href)
        notify('Link copiado. Cole na barra de endereço do navegador local.')
      } catch {
        window.prompt('Copie este link para o navegador local', location.href)
      }
      return
    case 'retryCam':
      cam.stop()
      return cam.start()
    case 'cam':
      if (modal.open) modal.close()
      if (c.moves.source !== 'live') c.stop()
      return cam.on || cam.busy ? cam.stop() : cam.start()
    case 'cal':
      modal.close()
      return setTimeout(() => cam.calibrate(), 40)
    case 'sculpt':
      modal.close()
      moves.mode('free')
      p.space = 6
      break
    case 'full':
      $('stage').classList.toggle('full')
      break
    case 'prev':
    case 'next':
      setPreset(
        (p.preset + (k === 'prev' ? -1 : 1) + presets.length) % presets.length,
      )
      break
    case 'lower':
    case 'higher':
      p.oct = clamp(p.oct + (k === 'lower' ? -1 : 1), 1, 6)
      break
    case 'backing':
      c.layersOn = !c.layersOn
      if (!c.layersOn && !c.rec && c.running && c.moves.source === 'live')
        c.stop()
      c.mix()
      notify(
        c.layersOn
          ? 'Camadas habilitadas.'
          : 'Fundo silenciado. Suas notas continuam salvas.',
      )
      break
    case 'play':
      return toggle()
    case 'metro':
      p.metro = !p.metro
      break
    case 'step':
      checkpoint()
      addStep(
        +$('steps').dataset.base + n / 4,
        p.patch.engine === 'Bateria' ? 0 : -1,
      )
      break
    case 'record':
      if (c.moves.source === 'demo') c.stop()
      if (c.moves.on && c.moves.source !== 'live') return openPage('moves')
      if (c.moves.capture)
        return notify('Termine a captura antes de gravar uma camada.')
      return c.record()
    case 'mute':
      if (p.volume) {
        muted = p.volume
        p.volume = 0
      } else p.volume = muted
      c.mix()
      break
    case 'resetpatch':
      setPreset(p.preset)
      break
    case 'audition':
      c.down('listen', 0)
      return setTimeout(() => c.up('listen'), 560)
    case 'track':
      p.track = n
      break
    case 'muteT':
    case 'solo': {
      let t = p.tracks[n],
        key = k === 'solo' ? 'solo' : 'mute'
      t[key] = !t[key]
      c.mix()
      break
    }
    case 'clear':
      checkpoint()
      p.tracks[n] = emptyTrack(n)
      c.mix()
      break
    case 'edit':
      if (c.rec) c.record()
      checkpoint()
      p.track = n
      eventIndex = q
      return openPage('event')
    case 'transposeDown':
    case 'transposeUp': {
      let e = p.tracks[p.track].events[eventIndex]
      const shift = (v) => clamp(v + (k === 'transposeUp' ? 1 : -1), 0, 127)
      e.notes = e.notes.map(shift)
      if (e.from !== undefined) e.from = shift(e.from)
      break
    }
    case 'delete':
      p.tracks[p.track].events.splice(eventIndex, 1)
      transport()
      saveLocal()
      return openPage('loops')
    case 'kit':
      checkpoint()
      for (let a = 0; a < p.bars; a++) addStep(a * 4 + q / 4, n)
      break
    case 'pattern':
      checkpoint()
      p.tracks[p.track].events = p.tracks[p.track].events.filter(
        (e) => e.patch.engine !== 'Bateria',
      )
      for (let a = 0; a < p.bars; a++)
        [
          [0, 6, 10],
          [4, 12],
          [0, 2, 4, 6, 8, 10, 12, 14],
        ].forEach((r, z) => r.forEach((v) => addStep(a * 4 + v / 4, z)))
      break
    case 'undo':
    case 'redo': {
      let [from, to] = k === 'undo' ? [history, redo] : [redo, history]
      if (!from.length) return notify('Nenhuma alteração disponível.')
      if (c.rec) c.record()
      to.push(structuredClone(p))
      return restore(from.pop())
    }
    case 'store':
      scenes[n] = structuredClone(p)
      break
    case 'recall':
      checkpoint()
      return restore(scenes[n])
    case 'save':
      if (c.rec) c.record()
      return download(
        new Blob([JSON.stringify(project())], { type: 'application/json' }),
        'projeto.json',
      )
    case 'stopSong':
      ++songRequest
      return c.stop()
    case 'travessia':
    case 'demo':
      return songAction(k, false)
    case 'editSong':
      return songAction(i, true)
    case 'open':
      if (c.song) c.stop()
      return $('file').click()
    case 'new':
      return openPage('fresh')
    case 'confirm':
      modal.close()
      history.length = redo.length = 0
      scenes.fill(null)
      c.layersOn = true
      return restore(initial())
    case 'wav':
    case 'wav24':
    case 'wav32':
    case 'mid': {
      if (c.song) c.stop()
      if (c.rec) c.record()
      const data = structuredClone(p)
      data.tracks[data.track].events.push(...freeze(data, c.moves.source))
      if (!loopEvents(data).length)
        return notify('Grave ou insira notas em uma camada audível primeiro.')
      b.disabled = true
      try {
        if (k !== 'mid') notify('Renderizando o loop…')
        download(
          k !== 'mid'
            ? await render(data, Number(k.slice(3)) || 16)
            : midi(data),
          k === 'mid' ? 'loop.mid' : 'loop' + k.slice(3) + '.wav',
        )
        notify('Arquivo gerado.')
      } catch (e) {
        if (e.message === 'polyphony')
          return notify(
            'O MIDI suporta até 14 vozes expressivas simultâneas. Exporte as camadas separadamente.',
          )
        console.error(e)
        notify('Falha ao exportar. Reduza o loop e tente novamente.')
      } finally {
        b.disabled = false
      }
      return
    }
    case 'hands': {
      const camera = cam.on || cam.busy
      if (camera) cam.stop()
      cam.numHands = cam.numHands === 2 ? 1 : 2
      c.timing.reset()
      if (camera) cam.start()
      break
    }
    case 'measure':
      c.timing.reset()
      return
    case 'timing': {
      const camera = cam.on || cam.busy
      c.stop()
      if (camera) cam.stop()
      p.vibe.fast = !p.vibe.fast
      c.timing.reset()
      c.mix()
      if (camera) cam.start()
      break
    }
    case 'midiConnect':
      return connect()
    case 'mpe':
      c.silence()
      c.mpe = !c.mpe
      break
    case 'learn':
      learn = !learn
      break
    default:
      return
  }
  refresh()
})
document.addEventListener('input', (ev) => {
  const a = ev.target
  if (a.type !== 'range') return
  a.style.setProperty('--v', (100 * (+a.value - a.min)) / (a.max - a.min) + '%')
  let v = +a.value,
    k = a.dataset.range
  if (a.id === 'vol') {
    p.volume = v
    c.mix()
    $('volume').querySelector('button').innerHTML = I(
      v ? 'volume-2' : 'volume-x',
    )
  } else if (a.dataset.mix) {
    p.tracks[+a.dataset.mix].vol = v
    c.mix()
  } else if (k) {
    let obj =
      page === 'synth'
        ? p.patch
        : page === 'event'
          ? p.tracks[p.track].events[eventIndex]
          : p
    obj[k] = v
    if (page === 'event') {
      obj.dur = Math.min(obj.dur, p.bars * 4 - obj.start)
      obj.auto = obj.auto.filter((pt) => pt.dt <= obj.dur)
      const duration = $('v-dur')
      duration.value = obj.dur
      duration.previousElementSibling.querySelector('output').textContent =
        obj.dur.toFixed(3)
    }
    a.previousElementSibling.querySelector('output').textContent = obj[k]
  }
  saveLocal()
})
document.addEventListener('change', (ev) => {
  let a = ev.target,
    k = a.dataset.k
  if (a.id === 'camDevice') {
    cam.device = a.value
    if (cam.on || cam.busy) {
      modal.close()
      cam.stop()
      cam.start()
    }
    return
  }
  if (a.id === 'mIn') {
    c.offAll('midi')
    if (inputPort) inputPort.onmidimessage = null
    inputPort = midiAccess.inputs.get(a.value)
    if (inputPort) {
      c.init()
      inputPort.onmidimessage = incoming
    }
    return
  }
  if (a.id === 'mOut') {
    c.silence()
    c.output = midiAccess.outputs.get(a.value)
    return
  }
  if (a.id === 'bpm') {
    let run = c.running && c.moves.source === 'live',
      v = clamp(Math.round(+a.value || 120), 40, 240)
    c.stop()
    p.bpm = v
    c.mix()
    if (run) c.start()
    return refresh()
  }
  if (!k) return
  c.offAll()
  cam.reset()
  let obj = k in p ? p : p.patch,
    v =
      typeof obj[k] === 'number'
        ? +a.value
        : typeof obj[k] === 'boolean'
          ? a.value === 'true'
          : a.value
  if (k === 'bars') {
    c.stop()
    checkpoint()
    for (const t of p.tracks) {
      t.events = t.events.filter((e) => e.start < v * 4)
      for (let e of t.events) e.dur = Math.min(e.dur, v * 4 - e.start)
    }
  }
  if (
    c.moves.on &&
    ((k === 'space' && ![0, 3].includes(v)) ||
      (k === 'mode' && [2, 4].includes(v)))
  ) {
    moves.mode('free')
    notify(
      'Modo Livre ativo para esta superfície. Volte ao Vibe Moves para usar os blocos.',
    )
  }
  obj[k] = v
  if (k === 'preset') setPreset(v)
  if (k === 'mode') setupMode(v)
  if (k === 'sync') c.mix()
  refresh()
})
// Imported projects never provide markup or executable expressions.
function valid(data) {
  for (const v of [data.project, ...data.scenes])
    if (v && v.vibe === undefined) v.vibe = newVibe('free')
    else if (v?.vibe && v.vibe.fast === undefined) v.vibe.fast = true
  const num = (v, l, h) => Number.isFinite(v) && v >= l && v <= h
  function patch(a) {
    return (
      a &&
      presets.some((v) => v.engine === a.engine) &&
      presets.some((v) => v.name === a.name) &&
      [
        'a',
        'd',
        'r',
        's',
        'verb',
        'delay',
        'depth',
        'glide',
        'morph',
        'sync',
      ].every((k) => num(a[k], 0, 4)) &&
      (a.blend === undefined ||
        (Number.isInteger(a.blend) &&
          num(a.blend, -1, presets.length - 1) &&
          a.blend !== 10)) &&
      num(a.unison, 1, 4) &&
      num(a.cut, 30, 20000) &&
      num(a.rate, 0, 20) &&
      num(a.res, 0, 15) &&
      num(a.detune, 0, 40)
    )
  }
  const event = (e) =>
    num(e.start, 0, 32) &&
    (e.from === undefined || num(e.from, 0, 127)) &&
    num(e.dur, 0, 32) &&
    patch(e.patch) &&
    Array.isArray(e.auto) &&
    Array.isArray(e.notes) &&
    e.notes.length > 0 &&
    e.notes.length <= 8 &&
    e.notes.every((v) => num(v, 0, 127)) &&
    [e, ...e.auto].every(
      (pt) =>
        num(pt.m, 0, 1) &&
        num(pt.x, 0, 1) &&
        num(pt.filter, -10, 10) &&
        num(pt.b, -4800, 4800) &&
        (pt === e || num(pt.dt, 0, 32)),
    )
  const verify = (v) =>
    v &&
    Object.keys(v).every((k) => Object.hasOwn(initial(), k)) &&
    Object.keys(initial()).every((k) => typeof initial()[k] === typeof v[k]) &&
    validVibe(v.vibe) &&
    Object.hasOwn(scales, v.scale) &&
    ['Direita', 'Esquerda'].includes(v.hand) &&
    ['Livre', 'Só gravação', 'Estrita'].includes(v.tempo) &&
    ['Desligado', 'Repetir', 'Sobe', 'Desce', 'Pendular'].includes(v.arp) &&
    ['Fixa', 'I · V · vi · IV', 'vi · IV · I · V', 'ii · V · I · I'].includes(
      v.progress,
    ) &&
    num(v.bpm, 40, 240) &&
    num(v.volume, 0, 1) &&
    num(v.groove, 0, 1) &&
    num(v.swing, 0, 0.65) &&
    num(v.human, 0, 1) &&
    num(v.gate, 0.1, 1) &&
    num(v.sensitivity, 0.5, 2) &&
    num(v.pinch, 0.16, 0.7) &&
    num(v.dead, 0, 0.04) &&
    num(v.gravity, 0, 1) &&
    [1, 2, 4, 8].includes(v.bars) &&
    Object.hasOwn(divisions, v.division) &&
    Object.hasOwn(presets, v.preset) &&
    Object.hasOwn(spaces, v.space) &&
    Object.hasOwn(modes, v.mode) &&
    Number.isInteger(v.oct) &&
    num(v.oct, 1, 6) &&
    Number.isInteger(v.root) &&
    names[v.root] &&
    ['Nota única', 'Terça', 'Tríade', 'Sétima', 'Nona', 'Oitavas'].includes(
      v.harmony,
    ) &&
    patch(v.patch) &&
    Array.isArray(v.tracks) &&
    v.tracks.length === 4 &&
    v.tracks[v.track] &&
    v.tracks.every(
      (t, i) =>
        t.name === emptyTrack(i).name &&
        typeof t.mute === 'boolean' &&
        typeof t.solo === 'boolean' &&
        num(t.vol, 0, 1) &&
        Array.isArray(t.events) &&
        t.events.length <= 2200 &&
        t.events.every(event),
    )
  return (
    data.version === 1 &&
    verify(data.project) &&
    Array.isArray(data.scenes) &&
    data.scenes.length === 3 &&
    data.scenes.every((v) => !v || verify(v)) &&
    (data.mapping == null || num(data.mapping, 0, 127))
  )
}
function loadData(data) {
  if (!valid(data)) throw Error('Projeto incompatível')
  history.length = redo.length = 0
  scenes.splice(0, 3, ...data.scenes)
  mapping = data.mapping
  restore(data.project)
}
$('file').onchange = async (e) => {
  let f = e.target.files[0]
  if (!f) return
  try {
    if (f.size > 30000000) throw Error()
    loadData(JSON.parse(await f.text()))
    c.layersOn = true
    refresh()
    try {
      localStorage.setItem(
        'spectrum.v1',
        JSON.stringify({ ...project(), layersOn: c.layersOn }),
      )
    } catch {}
    modal.close()
    notify('Projeto aberto.')
  } catch {
    notify('Arquivo inválido ou incompatível. A sessão atual foi mantida.')
  }
  e.target.value = ''
}
try {
  let data = localStorage.getItem('spectrum.v1')
  if (data) {
    const old = JSON.parse(data)
    if (
      old.project?.vibe === undefined &&
      !old.project.tracks.some((t) => t.events.length) &&
      old.project.space === 0
    )
      old.project.vibe = newVibe()
    loadData(old)
    // In 1.1.0 'Ouvir' copied all four tracks into local storage. Keep every note.
    const layout = p.tracks
      .map((t) =>
        [
          t.events.length,
          t.events[0]?.patch.name,
          t.events[0]?.notes.join('.'),
        ].join(':'),
      )
      .join('|')
    const legacy = [
      '20:Luz de Seda:61|24:Nebula Pad:49.52.57.68|16:Velvet Bass:30|54:Pulse Kit:36',
      '4:Nebula Pad:53.57.60.64|16:Velvet Bass:41|20:Aurora Keys:69|52:Pulse Kit:36',
    ].includes(layout)
    c.layersOn = typeof old.layersOn === 'boolean' ? old.layersOn : !legacy
    if (legacy && old.layersOn === undefined)
      notify(
        'Exemplo antigo silenciado. Use Ouvir fundo para recuperar as camadas.',
      )
  }
} catch {
  notify('Não foi possível restaurar a sessão local.')
}
refresh()
