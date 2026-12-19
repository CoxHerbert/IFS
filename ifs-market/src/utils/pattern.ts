const swatches = [
  ['白', '#FAFAF5'], ['象牙白', '#F5E7CA'], ['浅灰', '#C8CDCE'], ['灰', '#838990'],
  ['深灰', '#46474D'], ['黑', '#202127'], ['奶油黄', '#FFE69B'], ['黄', '#FFCE35'],
  ['金黄', '#ECA625'], ['浅橙', '#FFB078'], ['橙', '#F3793D'], ['珊瑚红', '#F96864'],
  ['红', '#D93645'], ['酒红', '#922E49'], ['浅粉', '#F9C5D6'], ['玫粉', '#E36CA9'],
  ['浅紫', '#DCC5F0'], ['紫', '#9567C0'], ['深紫', '#5B4288'], ['淡蓝', '#BDDEF3'],
  ['天蓝', '#64B9EB'], ['蓝', '#3E7DD3'], ['藏蓝', '#314779'], ['薄荷绿', '#A8E6D0'],
  ['青', '#48BBB2'], ['浅绿', '#BBDA77'], ['绿', '#6CA854'], ['深绿', '#32775C'],
  ['橄榄绿', '#788247'], ['肤色', '#F0C3A4'], ['沙色', '#D1A57B'], ['棕', '#A76E47'],
  ['深棕', '#694638'],
] as const

const linear = Array.from({ length: 256 }, (_, value) => {
  const channel = value / 255
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
})

function oklab(red: number, green: number, blue: number) {
  const r = linear[red]
  const g = linear[green]
  const b = linear[blue]
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  ]
}

const palette = swatches.map(([name, hex], index) => {
  const rgb = [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16))
  const color = oklab(rgb[0], rgb[1], rgb[2])
  return { code: String(index + 1).padStart(2, '0'), name, hex, color, ink: color[0] < 0.57 ? '#FFFFFF' : '#211A2D' }
})

export function gridSize(width: number, height: number, longest: number) {
  const scale = longest / Math.max(width, height)
  return { columns: Math.max(1, Math.round(width * scale)), rows: Math.max(1, Math.round(height * scale)) }
}

export function convertPixels(pixels: Uint8ClampedArray, options: { colorLimit?: number; mergeThreshold?: number } = {}) {
  const colorLimit = Math.max(1, Math.min(palette.length, Math.round(options.colorLimit ?? palette.length)))
  const mergeThreshold = Math.max(0, options.mergeThreshold ?? 0)
  const candidates: number[] = []
  for (let slot = 0; slot < colorLimit; slot++) {
    const paletteIndex = Math.round(slot * (palette.length - 1) / Math.max(1, colorLimit - 1))
    const color = palette[paletteIndex].color
    const tooSimilar = candidates.some(index => {
      const other = palette[index].color
      const distance = Math.hypot(color[0] - other[0], color[1] - other[1], color[2] - other[2])
      return distance <= mergeThreshold
    })
    if (!tooSimilar) candidates.push(paletteIndex)
  }

  const cells: number[] = []
  const counts = palette.map(() => 0)
  for (let offset = 0; offset < pixels.length; offset += 4) {
    const alpha = pixels[offset + 3] / 255
    if (alpha < 0.5) {
      cells.push(-1)
      continue
    }
    const flatten = (channel: number) => Math.round(channel * alpha + 255 * (1 - alpha))
    const [l, a, b] = oklab(flatten(pixels[offset]), flatten(pixels[offset + 1]), flatten(pixels[offset + 2]))
    let nearest = candidates[0]
    let best = Infinity
    for (const index of candidates) {
      const bead = palette[index]
      const distance = (l - bead.color[0]) ** 2 + (a - bead.color[1]) ** 2 + (b - bead.color[2]) ** 2
      if (distance < best) {
        best = distance
        nearest = index
      }
    }
    cells.push(nearest)
    counts[nearest]++
  }
  const colors = palette.map(({ code, name, hex, ink }, index) => ({ code, name, hex, ink, count: counts[index] }))
  const total = counts.reduce((sum, count) => sum + count, 0)
  return { cells, colors, total }
}
