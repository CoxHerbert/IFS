type InkBounds = { left: number; right: number; top: number; bottom: number }
const boundsCache = new WeakMap<HTMLImageElement, { src: string; bounds: InkBounds }>()

function inkBounds(image: HTMLImageElement): InkBounds {
  const cached = boundsCache.get(image)
  if (cached?.src === image.src) return cached.bounds
  let bounds: InkBounds = { left: 0, right: 1, top: 0, bottom: 1 }
  // The drawing includes transparent paper margins. Measure the artwork once so
  // wing movement stays attached to the bird, regardless of its paper position.
  try {
    const sample = document.createElement('canvas')
    const scale = 160 / Math.max(image.naturalWidth, image.naturalHeight)
    sample.width = Math.max(1, Math.round(image.naturalWidth * scale))
    sample.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = sample.getContext('2d', { willReadFrequently: true })
    if (context) {
      context.drawImage(image, 0, 0, sample.width, sample.height)
      const pixels = context.getImageData(0, 0, sample.width, sample.height).data
      let left = sample.width, right = -1, top = sample.height, bottom = -1
      for (let y = 0; y < sample.height; y++) for (let x = 0; x < sample.width; x++) {
        if (pixels[(y * sample.width + x) * 4 + 3] < 12) continue
        left = Math.min(left, x); right = Math.max(right, x)
        top = Math.min(top, y); bottom = Math.max(bottom, y)
      }
      if (right >= left) bounds = {
        left: Math.max(0, left - 1) / sample.width, right: Math.min(sample.width, right + 2) / sample.width,
        top: Math.max(0, top - 1) / sample.height, bottom: Math.min(sample.height, bottom + 2) / sample.height,
      }
    }
  } catch { /* Cross-origin images can still animate with the full-image bounds. */ }
  boundsCache.set(image, { src: image.src, bounds })
  return bounds
}

export function drawFlyingBird(context: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, width: number, height: number, time: number, phase: number, reducedMotion: boolean) {
  const left = x - width / 2, top = y - height / 2
  if (reducedMotion) { context.drawImage(image, left, top, width, height); return }
  const ink = inkBounds(image)
  const root = ink.top + (ink.bottom - ink.top) * .65
  const sourceRoot = image.naturalHeight * root
  const destinationRoot = height * root
  const cycle = time * (4.6 + Math.sin(phase) * .55) + phase
  const glide = .35 + .65 * (Math.sin(time * .55 + phase) * .5 + .5) ** 2
  const flap = (Math.sin(cycle) + .18 * Math.sin(cycle * 2)) * .3 * glide
  // Keep the lower body fixed; bend the upper wing region around its root.
  // Fade the deformation toward the tail and head rather than scaling the bird.
  const columns = 24
  for (let column = 0; column < columns; column++) {
    const u = ((column + .5) / columns - ink.left) / Math.max(.01, ink.right - ink.left)
    const wing = Math.sin(Math.PI * Math.max(0, Math.min(1, (u - .08) / .72))) ** 2
    const stretch = 1 + flap * wing
    const wingHeight = destinationRoot * stretch
    context.drawImage(image, image.naturalWidth * column / columns, 0, image.naturalWidth / columns, sourceRoot,
      left + width * column / columns, top + destinationRoot - wingHeight, width / columns, wingHeight)
  }
  context.drawImage(image, 0, sourceRoot, image.naturalWidth, image.naturalHeight - sourceRoot,
    left, top + destinationRoot, width, height - destinationRoot)
}
