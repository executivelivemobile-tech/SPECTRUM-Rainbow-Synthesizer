import {
  cell,
  edit,
  lane,
  enabled,
  preview,
  fingerName,
  freeze,
} from './vibe.js'
import { clamp, rhythms, presets, noteName } from './music.js'
import { color } from './surface.js'
import { icon } from './icons.js'
const $ = (id) => document.getElementById(id)
const select = (id, values, current, title) =>
  '<select aria-label="' +
  title +
  '" data-move="' +
  id +
  '">' +
  Object.entries(values)
    .map(
      ([i, name]) =>
        '<option value="' +
        i +
        '" ' +
        (String(current) === i ? 'selected' : '') +
        '>' +
        name +
        '</option>',
    )
    .join('') +
  '</select>'
const fingers = Array.from({ length: 10 }, (_, i) => fingerName(i))
function button(cmd, text, active = false, ic = '') {
  return (
    '<button data-m="' +
    cmd +
    '" class="' +
    (active ? 'chosen' : '') +
    '" aria-pressed="' +
    active +
    '">' +
    (ic ? icon(ic, 16) : '') +
    text +
    '</button>'
  )
}
export function moveUI(c, refresh, notify, open, modal) {
  const p = c.p,
    m = c.moves,
    v = () => p.vibe
  function bar() {
    const mode = v().mode,
      live = m.source === 'live',
      demo = m.source === 'demo'
    $('movebar').innerHTML =
      '<div class="modes">' +
      button('shared', 'Vibe Moves', mode === 'shared', 'audio-waveform') +
      button('fingers', 'Por dedo', mode === 'fingers') +
      button('free', 'Livre', !m.on) +
      '</div>' +
      (m.on
        ? '<div class="moveactions">' +
          (mode === 'fingers'
            ? select('lane', fingers, v().lane, 'Dedo em edição')
            : '') +
          button(
            'options',
            m.capture
              ? 'Capturando…'
              : live
                ? 'Trajetória'
                : demo
                  ? 'Trajetória'
                  : 'Minha trajetória',
            !!m.capture || m.source === 'take',
            'sliders-horizontal',
          ) +
          button(
            live ? 'demo' : 'live',
            live
              ? 'Ouvir exemplo'
              : demo
                ? 'Parar exemplo'
                : 'Parar trajetória',
            !live,
            live ? 'circle-play' : 'square',
          ) +
          '</div>'
        : '<span class="freehint">Som direto · pinça, toque ou teclado</span>')
    $('tip').textContent = m.on
      ? m.capture
        ? 'Mova os dedos durante uma volta'
        : !live
          ? 'Mude os blocos para ouvir a mesma trajetória com outro ritmo'
          : c.running
            ? 'Deslize pelas cores · suba para tocar mais forte'
            : 'Dê play e deslize nas cores · arraste os blocos para sustentar'
      : ''
    const count = p.tracks.filter((t) => t.events.length).length
    const area = $('playback')
    area.innerHTML = !live
      ? '<span id="sourceName">' +
        (demo ? 'Exemplo' : 'Trajetória') +
        '</span><button data-a="play">' +
        icon('square', 14) +
        'Parar</button>'
      : count
        ? '<span>' +
          count +
          (count === 1 ? ' camada' : ' camadas') +
          '</span><button data-a="backing" aria-pressed="' +
          c.layersOn +
          '">' +
          icon(c.layersOn ? 'volume-2' : 'volume-x', 15) +
          (c.layersOn ? 'Silenciar fundo' : 'Ouvir fundo') +
          '</button>'
        : ''
    area.hidden = !area.innerHTML
    $('tip').hidden = !m.on || !area.hidden
  }
  function pattern() {
    const current =
      Object.keys(rhythms).find((k) => rhythms[k] === lane(p).cells.join('')) ||
      'Manual'
    return (
      '<label class="pattern"><span class="caption">Ritmo</span>' +
      select(
        'pattern',
        Object.fromEntries(
          ['Manual', ...Object.keys(rhythms)].map((k) => [k, k]),
        ),
        current,
        'Ritmo',
      ) +
      '</label>'
    )
  }
  function steps() {
    const el = $('steps')
    el.className = 'vgrid'
    el.innerHTML = lane(p)
      .cells.map(
        (value, i) =>
          '<button aria-label="Bloco ' +
          (i + 1) +
          (value === 2 ? ' ligado ao anterior' : '') +
          '" aria-pressed="' +
          !!value +
          '" data-block="' +
          i +
          '" class="' +
          (value === 1 ? 'attack' : value === 2 ? 'tie' : '') +
          '">' +
          (value === 2 ? '–' : i + 1) +
          '</button>',
      )
      .join('')
  }
  const markers = new Map()
  function draw() {
    const points = m.on ? (c.running ? m.view : m.points(0)) : []
    const keep = new Set()
    for (const [f, x, y] of points) {
      if (!enabled(p, f)) continue
      const info = preview(p, f, x, y)
      let dot = markers.get(f)
      if (!dot) {
        dot = document.createElement('div')
        dot.innerHTML = '<span></span>'
        markers.set(f, dot)
        $('markers').append(dot)
      }
      keep.add(f)
      dot.style.left = 100 * x + '%'
      dot.style.top = 100 * y + '%'
      dot.firstChild.style.left =
        'clamp(calc(49px - ' +
        100 * x +
        'cqw), 50%, calc(' +
        100 * (1 - x) +
        'cqw - 35px))'
      dot.style.setProperty('--hue', color(cell(x)))
      dot.classList.toggle('hit', m.active.has(f))
      dot.classList.toggle('below', y < 0.18)
      const name =
        info.patch.engine === 'Bateria'
          ? ['Kick', 'Snare', 'Hat', 'Tom', 'Open'][cell(x) % 5]
          : noteName(info.note)
      const label = name + ' · ' + Math.round(info.level * 100) + '%'
      if (dot.firstChild.textContent !== label)
        dot.firstChild.textContent = label
    }
    for (const [f, dot] of markers)
      if (!keep.has(f)) {
        dot.remove()
        markers.delete(f)
      }
    if (m.on) {
      const label = $('sourceName')
      if (label && m.source === 'demo') {
        const left = Math.max(
          0,
          Math.ceil(((m.demoBeats - c.beat) * 60) / p.bpm),
        )
        const text = 'Exemplo · ' + left + ' s'
        if (label.textContent !== text) label.textContent = text
      }
      const tip = $('tip')
      tip.classList.toggle('hide', keep.size > 0 && !m.capture)
      if (m.capture)
        tip.textContent =
          'Capturando · ' +
          Math.min(100, Math.floor((100 * m.capture.length) / (128 * p.bars))) +
          '%'
    }
  }
  function settings() {
    const a = v(),
      l = lane(p),
      f = a.lane,
      independent = a.mode === 'fingers'
    const field = (name, control) =>
      '<label class="field">' + name + control + '</label>'
    const assigned = { '-1': 'Timbre principal', ...presets.map((o) => o.name) }
    const shifts = Object.fromEntries(
      [-2, -1, 0, 1, 2].map((i) => [i, i > 0 ? '+' + i : i]),
    )
    return (
      '<div class="movesheet"><div class="moveactions">' +
      button(
        'capture',
        m.capture
          ? 'Cancelar captura'
          : 'Capturar · ' +
              p.bars +
              (p.bars === 1 ? ' compasso' : ' compassos'),
        !!m.capture,
        'radio',
      ) +
      (a.take.length
        ? button('take', 'Ouvir minha trajetória', m.source === 'take', 'play')
        : '') +
      (m.source !== 'live' ? button('live', 'Parar', false, 'square') : '') +
      (m.source !== 'live'
        ? button('print', 'Fixar na camada ' + (p.track + 1), false, 'layers')
        : '') +
      '</div>' +
      '<p>A captura guarda movimentos, inclusive nas pausas. Ao terminar, o gesto se repete com o ritmo e a escala atuais. Fixar transforma a volta em notas editáveis na Loop Station.</p>' +
      '<div class="grid">' +
      field(
        'Velocidade do gesto',
        select(
          'speed',
          { '.5': 'Metade', 1: 'Normal', 2: 'Dobro' },
          a.speed === 0.5 ? '.5' : a.speed,
          'Velocidade',
        ),
      ) +
      field(
        'Direção',
        select(
          'reverse',
          { false: 'Normal', true: 'Inversa' },
          a.reverse,
          'Direção',
        ),
      ) +
      field(
        'Afinação ao repousar',
        select(
          'magnet',
          { 0: 'Livre', 0.4: 'Leve', 0.8: 'Suave', 1: 'Exata' },
          a.magnet,
          'Afinação ao repousar',
        ),
      ) +
      field(
        'Isolar dedo',
        select('solo', { '-1': 'Todos', ...fingers }, a.solo, 'Isolar dedo'),
      ) +
      '</div>' +
      '<h3>Dedos ativos</h3><div class="fbuttons">' +
      fingers
        .map((label, i) => button('toggle' + i, label, a.lanes[i].on))
        .join('') +
      '</div>' +
      (independent
        ? '<h3>Configuração por dedo</h3><div class="grid">' +
          field('Dedo em edição', select('lane', fingers, f, 'Escolher dedo')) +
          field(
            'Timbre',
            select('preset', assigned, l.preset, 'Timbre do dedo'),
          ) +
          field(
            'Oitavas',
            select('shift', shifts, l.shift, 'Oitavas do dedo'),
          ) +
          '</div>'
        : '') +
      '<p>Na câmera, D e E identificam as mãos. Estenda os dedos que deseja tocar. Com mouse ou toque, o primeiro contato usa o dedo em edição. Cada contato adicional usa o próximo da lista.</p></div>'
    )
  }
  function mode(name) {
    c.stop()
    m.source = 'live'
    v().mode = name
    if (m.on && ![0, 3].includes(p.space)) p.space = 0
  }
  function activate(name) {
    if (['free', 'shared', 'fingers'].includes(name)) {
      if (v().mode === name) {
        if (m.source !== 'live') c.stop()
        return
      }
      mode(name)
    } else if (name === 'options') return open('moves')
    else if (name.startsWith('toggle')) {
      c.checkpoint()
      const a = v().lanes[+name.slice(6)]
      a.on = !a.on
    } else if (name === 'capture') {
      modal.close()
      if (m.capture) c.stop()
      else m.startCapture()
    } else if (name === 'print') {
      const events = freeze(p, m.source),
        track = p.tracks[p.track]
      if (!events.length)
        return notify(
          'Nenhum ataque nesta volta. Confira os blocos e os dedos ativos.',
        )
      if (events.length + track.events.length > 2048)
        return notify('Escolha outra camada com espaço para as notas.')
      c.stop()
      c.checkpoint()
      track.events.push(...events)
      c.layersOn = true
      m.source = 'live'
      modal.close()
      notify(
        events.length + ' ataques fixados na camada ' + (p.track + 1) + '.',
      )
      c.start()
    } else {
      c.stop()
      m.source = name
      modal.close()
      if (name !== 'live') c.start()
    }
    refresh()
  }
  document.addEventListener('click', (e) => {
    const cmd = e.target.closest('[data-m]')?.dataset.m
    if (cmd) activate(cmd)
    const block = e.target.closest('[data-block]')
    if (block && e.detail === 0) {
      c.checkpoint()
      edit(lane(p).cells, +block.dataset.block)
      refresh()
    }
  })
  document.addEventListener('change', (e) => {
    const k = e.target.dataset.move,
      value = e.target.value
    if (!k) return
    if (k === 'pattern' && value === 'Manual') return refresh()
    c.checkpoint()
    if (k === 'pattern') lane(p).cells = [...rhythms[value]].map(Number)
    else if (['preset', 'shift'].includes(k)) lane(p)[k] = +value
    else v()[k] = k === 'reverse' ? value === 'true' : +value
    refresh()
  })
  let drag
  $('transport').addEventListener('pointerdown', (e) => {
    const block = e.target.closest('[data-block]')
    if (!block || e.button !== 0 || drag) return
    e.preventDefault()
    $('transport').setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, i: +block.dataset.block, j: +block.dataset.block }
  })
  $('transport').addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return
    const nodes = [...$('steps').children]
    const rect = $('steps').getBoundingClientRect()
    drag.j = clamp(
      Math.floor(((e.clientX - rect.left) * 16) / rect.width),
      0,
      15,
    )
    nodes.forEach((n, i) =>
      n.classList.toggle(
        'extending',
        i >= Math.min(drag.i, drag.j) && i <= Math.max(drag.i, drag.j),
      ),
    )
  })
  $('transport').addEventListener('pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) return
    c.checkpoint()
    edit(lane(p).cells, Math.min(drag.i, drag.j), Math.max(drag.i, drag.j))
    drag = null
    refresh()
  })
  $('transport').addEventListener('lostpointercapture', (e) => {
    if (drag?.id === e.pointerId) {
      drag = null
      steps()
    }
  })
  return { bar, steps, draw, settings, pattern, mode }
}
