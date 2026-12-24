export type ImageTransform = { x: number; y: number; scale: number }
export type RGB = [number, number, number]
export const printBoards = [
  { cells: 29, mm: 140, label: '29×29，14cm×14cm' },
  { cells: 29, mm: 145, label: '29×29，14.5cm×14.5cm' },
  { cells: 52, mm: 140, label: '52×52，14cm×14cm' },
  { cells: 52, mm: 145, label: '52×52，14.5cm×14.5cm' },
  { cells: 50, mm: 140, label: '50×50，14cm×14cm' },
]
export function fitImage(width: number, height: number, viewWidth: number, viewHeight: number, cover = false): ImageTransform {
  const scale = (cover ? Math.max : Math.min)(viewWidth / width, viewHeight / height)
  return { scale, x: (viewWidth - width * scale) / 2, y: (viewHeight - height * scale) / 2 }
}
export function zoomImage(view: ImageTransform, factor: number, anchorX: number, anchorY: number): ImageTransform {
  return { scale: view.scale * factor, x: anchorX - (anchorX - view.x) * factor, y: anchorY - (anchorY - view.y) * factor }
}
export function imagePoint(view: ImageTransform, x: number, y: number, width: number, height: number) {
  const ix = (x - view.x) / view.scale, iy = (y - view.y) / view.scale
  if (ix < 0 || iy < 0 || ix >= width || iy >= height) return null
  return { x: Math.floor(ix), y: Math.floor(iy) }
}
export function rgbHex(rgb: RGB) { return '#' + rgb.map(n => n.toString(16).padStart(2, '0')).join('').toUpperCase() }
function oklab(rgb: RGB) {
  const [r, g, b] = rgb.map(value => { const v = value / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 })
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b)
  const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b)
  const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b)
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]
}
export function nearestColor(rgb: RGB, palette: { code: string; hex: string }[]) {
  const target = oklab(rgb)
  return palette.map(color => {
    const lab = oklab([1, 3, 5].map(i => parseInt(color.hex.slice(i, i + 2), 16)) as RGB)
    return { ...color, distance: lab.reduce((sum, n, i) => sum + (n - target[i]) ** 2, 0) }
  }).sort((a, b) => a.distance - b.distance)[0]
}
export type PrintAlignment = 'center' | 'left' | 'right' | 'top' | 'bottom'
export function printPlacement(mm: number, alignment: PrintAlignment) {
  // Keep a 10 mm printer-safe margin; dimensions are always in physical millimetres.
  return { x: alignment === 'left' ? 10 : alignment === 'right' ? 200 - mm : (210 - mm) / 2,
    y: alignment === 'top' ? 10 : alignment === 'bottom' ? 287 - mm : (297 - mm) / 2, size: mm }
}
