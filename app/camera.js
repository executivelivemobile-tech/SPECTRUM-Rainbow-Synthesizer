import { clamp } from './music.js'
import { loadDetector, detect } from './vision.js'
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const instructions = {
  policy: [
    'A câmera está bloqueada nesta janela',
    'Abra o SPECTRUM fora do ChatGPT, no navegador do dispositivo que tem a câmera. Depois clique em Ativar câmera e permita o acesso.',
  ],
  secure: [
    'Esta página precisa de uma conexão segura',
    'Use o link HTTPS ou abra o instrumento em localhost no computador com câmera.',
  ],
  api: [
    'Este navegador não oferece câmera',
    'Abra o link diretamente no Chrome, Edge ou Safari atualizado, fora da janela do ChatGPT.',
  ],
  NotAllowedError: [
    'Permissão de câmera negada',
    'Na barra de endereço, abra as permissões deste site e permita a câmera. Confira também a permissão do navegador nas configurações do sistema. Dentro do ChatGPT, abra o link no navegador externo.',
  ],
  SecurityError: [
    'Câmera bloqueada pelo navegador',
    'Confira as permissões de câmera do navegador e do sistema. Tente abrir o link fora do ChatGPT.',
  ],
  NotFoundError: [
    'Nenhuma câmera encontrada',
    'Abra o SPECTRUM no próprio dispositivo que tem a câmera. Se estiver no computador remoto do ChatGPT, copie o link para o seu navegador local.',
  ],
  NotReadableError: [
    'Não foi possível acessar a câmera',
    'Feche outros aplicativos que usam a câmera, confira a tampa de privacidade e tente novamente.',
  ],
  OverconstrainedError: [
    'Esta câmera não está disponível',
    'Selecione outro dispositivo em Configurações ou desconecte e reconecte a câmera.',
  ],
  AbortError: [
    'A abertura da câmera foi interrompida',
    'Verifique a conexão do dispositivo e tente novamente.',
  ],
  ended: [
    'A câmera foi desconectada',
    'As notas foram interrompidas. Reconecte o dispositivo e tente novamente.',
  ],
  video: [
    'A câmera não enviou imagem',
    'Feche outros aplicativos de vídeo e confira se a câmera está disponível no navegador local.',
  ],
  model: [
    'A câmera abriu, mas o rastreamento falhou',
    'A captura foi encerrada. Recarregue no Chrome ou Edge atualizado com aceleração gráfica. Se o problema persistir, use a versão portátil.',
  ],
  audio: [
    'O navegador não iniciou o áudio',
    'Abra o instrumento em uma aba do Chrome, Edge ou Safari atualizado.',
  ],
  unknown: [
    'Não foi possível ligar a câmera',
    'Abra o instrumento no navegador do seu dispositivo e confira as permissões de câmera.',
  ],
}
export class Camera {
  constructor(p, clock, surface, notify, refresh) {
    Object.assign(this, { p, clock, surface, notify, refresh })
    this.video = document.createElement('video')
    this.video.muted = true
    this.video.autoplay = true
    this.video.playsInline = true
    this.video.setAttribute('aria-label', 'Prévia local da câmera')
    this.slots = new Map()
    this.token = 0
    this.devices = []
    this.device = ''
    this.numHands = 2
    setInterval(() => {
      if (this.on && performance.now() - this.last > 330) this.reset()
    }, 80)
  }
  reset() {
    this.clock.offAll('hand')
    this.clock.moves?.clear('hand')
    this.slots.clear()
    this.surface.hands = []
    this.frozen = false
    this.evolving = null
    this.gap = null
    this.freezeAt = 0
  }
  notice(title = '', body = '', error = false) {
    const message = document.getElementById('camMessage')
    message.hidden = !title
    document.getElementById('camTitle').textContent = title
    document.getElementById('camHelp').textContent = body
    document.getElementById('camActions').hidden = !error
    document.getElementById('camDismiss').hidden = !error
    document.getElementById('camExternal').hidden =
      location.protocol === 'file:'
    document.getElementById('camExternal').href = location.href
    document.getElementById('camCopy').hidden = location.protocol === 'file:'
  }
  fail(reason, token) {
    if (token !== this.token) return
    this.stop()
    const [title, body] = instructions[reason] || instructions.unknown
    this.notice(title, body, true)
  }
  stop() {
    ++this.token
    clearTimeout(this.timeout)
    clearTimeout(this.frameTimer)
    if (this.cb != null) this.video.cancelVideoFrameCallback?.(this.cb)
    this.cb = null
    this.reset()
    this.reader?.cancel().catch(() => {})
    this.reader = null
    this.stream?.getTracks().forEach((t) => t.stop())
    this.stream = null
    this.surface.light = false
    this.worker?.terminate()
    this.worker = null
    this.detector?.close()
    this.detector = null
    this.samples = null
    this.video.srcObject = null
    this.video.remove()
    document.getElementById('camMonitor').hidden = true
    this.notice()
    this.on = this.busy = false
    this.refresh()
  }
  async start() {
    if (this.on || this.busy) this.stop()
    const token = ++this.token
    const current = () => token === this.token
    const policy = document.permissionsPolicy || document.featurePolicy
    if (policy?.allowsFeature?.('camera') === false)
      return this.fail('policy', token)
    if (!window.isSecureContext) return this.fail('secure', token)
    if (!navigator.mediaDevices?.getUserMedia) return this.fail('api', token)
    this.busy = true
    this.refresh()
    this.notice(
      'Aguardando permissão da câmera',
      'Permita o acesso à câmera no navegador. O vídeo fica no seu dispositivo.',
    )
    let stage = 'audio'
    try {
      this.clock.init()
      stage = 'permission'
      this.timeout = setTimeout(() => {
        if (current())
          this.notice(
            'A permissão ainda não chegou',
            'Se não aparecer um pedido, abra esta página fora do ChatGPT. Você pode cancelar e tentar de novo.',
            true,
          )
      }, 8000)
      let stream
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            ...(this.device
              ? { deviceId: { exact: this.device } }
              : { facingMode: { ideal: 'user' } }),
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: this.p.vibe.fast ? 60 : 30 },
          },
          audio: false,
        })
      } catch (err) {
        if (!current()) return
        if (
          !['OverconstrainedError', 'TypeError'].includes(err.name) &&
          !(this.device && err.name === 'NotFoundError')
        )
          throw err
        this.device = ''
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        })
      }
      if (!current()) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      clearTimeout(this.timeout)
      this.stream = stream
      this.surface.light = this.p.vibe.fast
      const track = stream.getVideoTracks()[0]
      if (!track) return this.fail('NotFoundError', token)
      this.device = track.getSettings?.().deviceId || ''
      this.fps = track.getSettings?.().frameRate
      track.onended = () => this.fail('ended', token)
      track.onmute = () => {
        if (current()) {
          this.reset()
          this.label('Sinal interrompido')
        }
      }
      stage = 'video'
      this.notice()
      const monitor = document.getElementById('camMonitor')
      monitor.prepend(this.video)
      monitor.hidden = false
      this.label('Iniciando vídeo…')
      this.timeout = setTimeout(() => this.fail('video', token), 12000)
      this.video.srcObject = stream
      await this.video.play()
      if (!current()) return
      clearTimeout(this.timeout)
      this.label('Carregando mãos…')
      stage = 'model'
      navigator.mediaDevices
        .enumerateDevices?.()
        .then((list) => {
          if (current())
            this.devices = list.filter(
              (d) => d.kind === 'videoinput' && d.deviceId,
            )
        })
        .catch(() => {})
      this.timeout = setTimeout(() => this.fail('model', token), 35000)
      const portable = window.spectrumFiles
      const assets = await portable?.vision()
      if (!current()) return
      const ready = () => {
        if (!current()) return
        clearTimeout(this.timeout)
        this.last = performance.now()
        this.prev = undefined
        this.capture = null
        if (
          this.p.vibe.fast &&
          this.worker &&
          window.MediaStreamTrackProcessor
        ) {
          try {
            this.reader = new MediaStreamTrackProcessor({
              track,
              maxBufferSize: 1,
            }).readable.getReader()
          } catch {
            this.reader = null
          }
        }
        this.on = true
        this.busy = false
        this.label('Mostre a mão')
        this.refresh()
        this.notify(
          this.clock.moves?.on
            ? 'Dê play e estenda os dedos sobre as cores.'
            : 'Aproxime polegar e indicador para tocar.',
        )
        next()
      }
      const receive = (data) => {
        if (!current()) return
        this.last = performance.now()
        this.ms = data.ms
        this.clock.timing?.add('frame', this.frameTime)
        this.clock.timing?.add('detect', this.ms)
        this.clock.timing?.add('pipeline', this.last - this.prev)
        this.clock.timing?.add('capture', this.capture)
        if (this.last - this.prev > 330) {
          this.reset()
          this.label('Quadro atrasado · aguardando vídeo')
          return next()
        }
        if (!document.hidden && !track.muted)
          this.process(data.hands, this.last)
        const count = data.hands.length
        this.label(
          track.muted
            ? 'Sinal interrompido'
            : count === 0
              ? 'Mostre a mão'
              : count === 1
                ? '1 mão detectada'
                : '2 mãos detectadas',
        )
        next()
      }
      let fallbackStarted = false
      const fallback = async (error) => {
        if (!current() || fallbackStarted) return
        fallbackStarted = true
        this.reader?.cancel().catch(() => {})
        this.reader = null
        this.worker?.terminate()
        this.worker = null
        clearTimeout(this.timeout)
        this.timeout = setTimeout(() => this.fail('model', token), 30000)
        this.label('Iniciando modo compatível…')
        console.warn('Visão em modo compatível', error)
        try {
          const detector = await loadDetector(assets, this.numHands)
          if (!current()) {
            detector.close()
            return
          }
          this.detector = detector
          ready()
        } catch (err) {
          console.warn(err)
          this.fail('model', token)
        }
      }
      const frame = async (now, info, raw, deferred = false) => {
        if (!current()) return
        const c = this.clock
        if (this.detector && c.running && !c.song && c.moves.on) {
          c.moves.tick()
          c.tick()
          const wait = c.moves.nextBlockMs()
          if (
            !deferred &&
            wait > 0 &&
            wait < Math.min(115, (this.ms || 80) + 12)
          ) {
            // Read the live element after the boundary. Do not queue old frames.
            this.frameTimer = setTimeout(
              () => frame(performance.now(), null, null, true),
              Math.ceil(wait) + 2,
            )
            return
          }
        }
        if (this.detector) now = performance.now()
        clearTimeout(this.timeout)
        this.timeout = setTimeout(() => this.fail('video', token), 11000)
        this.capture = info?.captureTime != null ? now - info.captureTime : null
        this.frameTime = now - this.prev
        this.prev = now
        if (track.muted || this.video.readyState < 2) return next()
        try {
          if (this.detector)
            return receive(detect(this.detector, this.video, now))
          const img = await createImageBitmap(raw || this.video)
          if (!current() || !this.worker) {
            img.close()
            return
          }
          this.worker.postMessage({ time: now, img }, [img])
        } catch (e) {
          if (raw) return closeReader()
          if (this.detector) this.fail('model', token)
          else fallback(e)
        }
      }
      const closeReader = () => {
        if (!current()) return
        this.reader?.cancel().catch(() => {})
        this.reader = null
        next()
      }
      const next = () => {
        if (!current()) return
        clearTimeout(this.timeout)
        this.timeout = setTimeout(() => this.fail('video', token), 11000)
        if (this.reader && this.worker) {
          const reader = this.reader
          reader
            .read()
            .then(async ({ value, done }) => {
              try {
                if (!current() || this.reader !== reader) return
                if (done) return closeReader()
                await frame(performance.now(), null, value)
              } finally {
                value?.close()
              }
            })
            .catch(() => {
              if (reader === this.reader) closeReader()
            })
          return
        }
        if (this.video.requestVideoFrameCallback)
          this.cb = this.video.requestVideoFrameCallback(frame)
        else this.frameTimer = setTimeout(() => frame(performance.now()), 40)
      }
      if (
        !window.Worker ||
        !window.createImageBitmap ||
        !window.OffscreenCanvas
      )
        return fallback('API indisponível')
      try {
        const worker = (this.worker = new Worker(
          portable?.cameraWorker || 'vision-worker.js',
        ))
        worker.onerror = (e) => {
          e.preventDefault()
          fallback(e.message)
        }
        worker.onmessage = ({ data }) => {
          if (!current() || this.worker !== worker) return
          if (data.error) return fallback(data.error)
          if (data.ready) return ready()
          receive(data)
        }
        worker.postMessage({
          init: true,
          numHands: this.numHands,
          module: portable?.visionModule,
          assets,
        })
      } catch (err) {
        fallback(err)
      }
    } catch (err) {
      if (!current()) return
      console.warn(stage, err)
      this.fail(stage === 'permission' ? err.name : stage, token)
    }
  }
  label(text) {
    const el = document.getElementById('camState')
    if (el.textContent !== text) el.textContent = text
  }
  calibrate() {
    if (!this.on) return this.notify('Ative a câmera primeiro.')
    this.clock.moves?.clear('hand')
    this.clock.offAll('hand')
    this.samples = []
    this.notify('Mantenha a pinça fechada e parada por 1 segundo.')
  }
  process(hands, time) {
    const { clock: c, p, surface: s } = this,
      used = new Set(),
      slots = []
    for (let h of hands) {
      let pts = h.pts.map((v) => ({ ...v, x: 1 - v.x }))
      let best = 0.26,
        key = h.side
      for (let [k, a] of this.slots) {
        let d = dist(a.pts[0], pts[0])
        if (d < best && !used.has(k)) {
          best = d
          key = k
        }
      }
      if (used.has(key)) key = key === 'Direita' ? 'Esquerda' : 'Direita'
      used.add(key)
      let old = this.slots.get(key),
        dt = old ? Math.max(0.012, (time - old.time) / 1000) : 0.04
      let v = old ? dist(old.pts[8], pts[8]) / dt : 0,
        acc = (v - (old?.v || 0)) / dt
      if (old)
        pts = pts.map((pt, i) => {
          let a = old.pts[i],
            r = dist(pt, a)
          let k =
            r < p.dead
              ? 0.06
              : p.vibe.fast
                ? clamp(0.55 + (r / dt) * 0.72, 0.55, 0.98)
                : clamp((0.24 + v * 0.42) * p.sensitivity, 0.15, 0.95)
          return {
            x: a.x + (pt.x - a.x) * k,
            y: a.y + (pt.y - a.y) * k,
            z: pt.z,
          }
        })
      let palm = Math.max(0.025, dist(pts[0], pts[9])),
        pinch = dist(pts[4], pts[8]) / palm
      let spread = dist(pts[4], pts[20]) / palm,
        angle = Math.atan2(pts[9].y - pts[0].y, pts[9].x - pts[0].x)
      const pos = pts[8],
        x = clamp((pos.x - 0.5) * p.sensitivity + 0.5),
        y = clamp((pos.y - 0.5) * p.sensitivity + 0.5)
      const since = pinch < p.pinch ? old?.since || time : 0
      let active = !!(old?.active
        ? pinch < p.pinch + 0.18
        : since && time - since >= 48)
      let i = s.hit(x, y)
      if (
        old?.active &&
        [0, 3, 6].includes(p.space) &&
        Math.abs(x * 10 - old.i - 0.5) < 0.59
      )
        i = old.i
      let slot = {
        pts,
        side: key,
        id: 'hand' + key,
        time,
        v,
        acc,
        pinch,
        spread,
        angle,
        palm,
        x,
        y,
        i,
        active,
        since,
        trail: [...(old?.trail || []).slice(-10), [pos.x, pos.y]],
      }
      this.slots.set(key, slot)
      slots.push(slot)
    }
    for (let [key, a] of this.slots)
      if (!used.has(key) && time - a.time > 135) {
        c.up(a.id, true)
        this.slots.delete(key)
      }
    s.hands = slots
    if (c.song) return
    if (c.moves?.on && !this.samples) c.moves.hands(slots)
    if (!slots.length) {
      if (!this.slots.size) this.reset()
      return
    }
    slots.sort((a, b) => Number(b.side === p.hand) - Number(a.side === p.hand))
    let [a, b] = slots
    if (this.samples) {
      this.samples.push([a.pinch, a.pts[8].x, a.pts[8].y])
      if (this.samples.length >= 20) {
        let avg = this.samples.reduce((x, v) => x + v[0], 0) / 20
        if (avg > 0.65)
          this.notify('Pinça aberta demais. Tente calibrar de novo.')
        else {
          p.pinch = clamp(avg + 0.14, 0.18, 0.55)
          p.dead = clamp(
            (this.samples
              .slice(1)
              .reduce(
                (tot, v, i) =>
                  tot +
                  Math.hypot(
                    v[1] - this.samples[i][1],
                    v[2] - this.samples[i][2],
                  ),
                0,
              ) /
              19) *
              1.5,
            0.002,
            0.03,
          )
          this.notify('Pinça e zona morta calibradas.')
          this.refresh()
        }
        this.samples = null
      }
      c.offAll('hand')
      return
    }
    if (c.moves?.on) return
    let sculpt = p.space === 6,
      angle = b ? Math.atan2(b.y - a.y, b.x - a.x) : a.angle + Math.PI / 2
    let gap = b ? dist(a, b) : a.spread * 0.42
    this.gap = gap
    if (sculpt) {
      s.sphere = {
        rotation: angle,
        stretch: clamp(gap * 1.45),
        squeeze: clamp(0.74 - gap),
      }
      if (a.active && b?.active && a.v < 0.28 && b.v < 0.28) {
        if (!this.freezeAt) this.freezeAt = time
        if (time - this.freezeAt > 850 && !this.frozen) {
          this.frozen = true
          this.notify('Textura congelada. Abra as duas pinças para soltar.')
        }
      } else this.freezeAt = 0
      if (
        this.frozen &&
        b &&
        (a.active || b.active) &&
        c.held.has(a.id) &&
        c.held.has(b.id)
      )
        return
      if (this.frozen) this.frozen = false
    }
    for (let slot of slots) {
      let { id, active, i, x, y } = slot,
        held = c.held.get(id)
      if (!active) {
        if (held && sculpt && !held.fade) held.fade = time
        if (held?.fade && time - held.fade < 850)
          c.mod(id, {
            m: 0.5 + 0.42 * Math.sin((time - held.fade) / 180),
            x: held.x * 0.93,
          })
        else c.up(id)
        continue
      }
      const other = slot === a ? b : a
      let m = sculpt
        ? clamp(0.48 + 0.28 * Math.sin(angle) + 0.57 * (gap - 0.4))
        : other
          ? clamp(1 - other.y)
          : p.patch.morph
      let level = clamp(1 - y * 0.87 + 0.04 * Math.min(slot.v, 2), 0.12, 1)
      if (!held || held.fade || (!sculpt && p.mode !== 4 && i !== held.i)) {
        c.down(id, p.mode === 4 ? clamp(10 * x - 0.5, 0, 9) : i, level, m)
        held = c.held.get(id)
        held.initial = x
      }
      const bend =
        p.mode === 4
          ? (x - held.initial) * 1550
          : sculpt
            ? clamp((x - held.initial) * 240, -180, 180) *
              (slot.pinch < p.pinch * 0.6 ? 0.3 : 1)
            : 0
      c.mod(id, { m, x: level, filter: sculpt ? (gap - 0.5) * 4 : 0, b: bend })
    }
  }
}
