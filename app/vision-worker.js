let detector, detect
onmessage = async ({ data }) => {
  try {
    if (data.init) {
      const vision = await import(data.module || './vision.js')
      detector = await vision.loadDetector(data.assets, data.numHands)
      detect = vision.detect
      postMessage({ ready: true })
    } else postMessage(detect(detector, data.img, data.time))
  } catch (e) {
    postMessage({ error: String(e) })
  } finally {
    data.img?.close()
  }
}
