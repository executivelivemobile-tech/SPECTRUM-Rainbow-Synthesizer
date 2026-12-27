// The portable build supplies in-memory URLs. The hosted app uses local files.
export async function loadDetector(assets, numHands = 2) {
  const { FilesetResolver, HandLandmarker } = await import(
    assets?.bundle || './vendor/vision_bundle.mjs'
  )
  const files = assets || { base: new URL('./vendor/', import.meta.url).href }
  const wasm = assets
    ? { wasmLoaderPath: assets.loader, wasmBinaryPath: assets.binary }
    : await FilesetResolver.forVisionTasks(files.base + 'wasm')
  const model = assets
    ? {
        modelAssetBuffer: new Uint8Array(
          await (await fetch(assets.model)).arrayBuffer(),
        ),
      }
    : { modelAssetPath: files.base + 'hand.task' }
  return HandLandmarker.createFromOptions(wasm, {
    baseOptions: { ...model, delegate: 'CPU' },
    runningMode: 'VIDEO',
    numHands,
    minHandDetectionConfidence: 0.55,
    minHandPresenceConfidence: 0.52,
    minTrackingConfidence: 0.55,
  })
}
export function detect(detector, image, time) {
  const start = performance.now()
  const results = detector.detectForVideo(image, time)
  return {
    hands: results.landmarks.map((pts, i) => ({
      side:
        results.handedness[i][0].categoryName === 'Left'
          ? 'Direita'
          : 'Esquerda',
      pts,
    })),
    ms: performance.now() - start,
  }
}
